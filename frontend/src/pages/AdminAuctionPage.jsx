import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Gavel,
  Shield,
  Search,
  Filter,
  Check,
  CheckSquare,
  Square,
  Lock,
  Unlock,
  Users,
  AlertTriangle,
  Save,
  Clock,
  Sparkles,
} from 'lucide-react';
import { adminAPI, playerAPI, leagueAPI } from '../api/client';

export const AdminAuctionPage = () => {
  const [leagues, setLeagues] = useState([]);
  const [selectedLeagueId, setSelectedLeagueId] = useState('');
  const [auction, setAuction] = useState(null);
  const [allPlayers, setAllPlayers] = useState([]);
  const [selectedPlayerIds, setSelectedPlayerIds] = useState(new Set());
  const [playerLimit, setPlayerLimit] = useState(30);
  const [timerSeconds, setTimerSeconds] = useState(20);
  const [minIncrement, setMinIncrement] = useState('0.20');
  const [auctionName, setAuctionName] = useState('CricAuction Mega Auction 2026');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const [lRes, pRes] = await Promise.all([
        leagueAPI.getMyLeagues(),
        playerAPI.getPlayers({ size: 300 }),
      ]);

      if (lRes?.success && lRes.data?.length > 0) {
        setLeagues(lRes.data);
        const lId = lRes.data[0].id;
        setSelectedLeagueId(lId);
        loadAuctionForLeague(lId);
      }

      if (pRes?.success) {
        setAllPlayers(pRes.data.content || []);
      }
    } catch (err) {
      console.error('Failed to load auction data', err);
    } finally {
      setLoading(false);
    }
  };

  const loadAuctionForLeague = async (lId) => {
    try {
      // Create or get auction
      const aRes = await adminAPI.createAuction({
        leagueId: lId,
        name: auctionName,
        playerLimit: playerLimit,
        timerSeconds: timerSeconds,
        minBidIncrementCr: Number(minIncrement),
      });

      if (aRes?.success) {
        const auc = aRes.data;
        setAuction(auc);
        setPlayerLimit(auc.playerLimit || 30);
        setTimerSeconds(auc.timerSeconds || 20);
        setMinIncrement(String(auc.minBidIncrementCr || '0.20'));
        setAuctionName(auc.name || 'CricAuction Mega Auction 2026');

        // Load existing selected players
        const sRes = await adminAPI.getAuctionSelectedPlayers(auc.id);
        if (sRes?.success && sRes.data) {
          setSelectedPlayerIds(new Set(sRes.data.map((p) => p.id)));
        }
      }
    } catch (err) {
      console.error('Failed to load auction for league', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handlePresetLimit = (limit) => {
    const num = limit === 'ALL' ? allPlayers.length : Number(limit);
    setPlayerLimit(num);

    // If currently selected exceeds new limit, trim
    if (selectedPlayerIds.size > num) {
      const trimmed = Array.from(selectedPlayerIds).slice(0, num);
      setSelectedPlayerIds(new Set(trimmed));
    }
  };

  const togglePlayer = (pId) => {
    if (auction?.isLocked) return;

    setSelectedPlayerIds((prev) => {
      const next = new Set(prev);
      if (next.has(pId)) {
        next.delete(pId);
      } else {
        if (next.size >= playerLimit) {
          setErrorMsg(`Limit reached (${playerLimit} players). Increase the limit to add more.`);
          return prev;
        }
        next.add(pId);
      }
      return next;
    });
  };

  const handleSelectAllFiltered = () => {
    if (auction?.isLocked) return;
    setErrorMsg('');

    const next = new Set(selectedPlayerIds);
    for (const p of filteredPlayers) {
      if (next.size >= playerLimit) {
        setErrorMsg(`Selected up to the limit of ${playerLimit} players.`);
        break;
      }
      next.add(p.id);
    }
    setSelectedPlayerIds(next);
  };

  const handleClearSelection = () => {
    if (auction?.isLocked) return;
    setSelectedPlayerIds(new Set());
  };

  const handleSaveAuctionAndPool = async () => {
    if (!auction) return;
    setErrorMsg('');
    setSuccessMsg('');

    try {
      setSaving(true);
      // 1. Update auction config
      await adminAPI.createAuction({
        leagueId: selectedLeagueId,
        name: auctionName,
        playerLimit: Number(playerLimit),
        timerSeconds: Number(timerSeconds),
        minBidIncrementCr: Number(minIncrement),
      });

      // 2. Save selected players
      await adminAPI.selectAuctionPlayers(auction.id, Array.from(selectedPlayerIds));
      setSuccessMsg(`Successfully saved ${selectedPlayerIds.size} players in the auction pool!`);
      loadAuctionForLeague(selectedLeagueId);
    } catch (err) {
      console.error('Failed to save auction pool', err);
      setErrorMsg(err?.response?.data?.message || 'Failed to save auction configuration');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleLock = async () => {
    if (!auction) return;
    try {
      const newLocked = !auction.isLocked;
      const res = await adminAPI.lockAuctionSelection(auction.id, newLocked);
      if (res?.success) {
        setAuction(res.data);
        setSuccessMsg(`Auction selection pool is now ${newLocked ? 'LOCKED' : 'UNLOCKED'}.`);
      }
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to toggle lock status');
    }
  };

  const filteredPlayers = allPlayers.filter((p) => {
    const matchesSearch = !search || p.fullName.toLowerCase().includes(search.toLowerCase()) || p.iplTeam?.toLowerCase().includes(search.toLowerCase());
    const matchesRole = roleFilter === 'ALL' || p.playerRole === roleFilter;
    return matchesSearch && matchesRole;
  });

  const selectedCount = selectedPlayerIds.size;
  const remainingSlots = Math.max(0, playerLimit - selectedCount);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fade-in text-slate-100">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs text-slate-400 mb-1">
            <Link to="/admin" className="hover:text-amber-400 transition">Admin Console</Link>
            <span>/</span>
            <span className="text-amber-400 font-semibold">Auction Setup & Player Pool</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
            <Gavel className="w-8 h-8 text-amber-400" />
            <span>Auction Player Selection & Rules</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Super Admin feature: designate the exact number and identity of players participating in the live auction.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {auction && (
            <button
              onClick={handleToggleLock}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center space-x-1.5 transition border ${
                auction.isLocked
                  ? 'bg-rose-950/60 border-rose-500/60 text-rose-300 hover:bg-rose-900'
                  : 'bg-emerald-950/60 border-emerald-500/60 text-emerald-300 hover:bg-emerald-900'
              }`}
            >
              {auction.isLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
              <span>{auction.isLocked ? 'Pool Locked' : 'Pool Unlocked'}</span>
            </button>
          )}

          <button
            onClick={handleSaveAuctionAndPool}
            disabled={saving || auction?.isLocked}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-black text-xs shadow-lg shadow-amber-500/20 transition flex items-center space-x-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Auction Pool'}</span>
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="rounded-2xl bg-emerald-950/60 border border-emerald-500/60 p-4 text-xs font-bold text-emerald-300">
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-2xl bg-rose-950/60 border border-rose-500/60 p-4 text-xs font-bold text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* Auction Configuration Form */}
      <div className="bg-[#121829] border border-slate-800 rounded-3xl p-6 shadow-xl grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
        <div>
          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Auction Name</label>
          <input
            type="text"
            value={auctionName}
            disabled={auction?.isLocked}
            onChange={(e) => setAuctionName(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
          />
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Min Bid Increment (₹ Cr)</label>
          <input
            type="number"
            step="0.05"
            value={minIncrement}
            disabled={auction?.isLocked}
            onChange={(e) => setMinIncrement(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500"
          />
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Countdown Timer (Seconds)</label>
          <input
            type="number"
            value={timerSeconds}
            disabled={auction?.isLocked}
            onChange={(e) => setTimerSeconds(Number(e.target.value))}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500"
          />
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Target Player Limit</label>
          <input
            type="number"
            value={playerLimit}
            disabled={auction?.isLocked}
            onChange={(e) => setPlayerLimit(Math.max(1, Number(e.target.value)))}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* Preset Player Limit Bar */}
      <div className="bg-[#121829] border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Quick Presets:</span>
          {[20, 30, 40, 50, 'ALL'].map((limit) => (
            <button
              key={limit}
              disabled={auction?.isLocked}
              onClick={() => handlePresetLimit(limit)}
              className={`px-3 py-1 rounded-xl text-xs font-mono font-black transition ${
                (limit === 'ALL' && playerLimit === allPlayers.length) || playerLimit === limit
                  ? 'bg-amber-500 text-black shadow'
                  : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-700'
              }`}
            >
              {limit} Players
            </button>
          ))}
        </div>

        {/* Counter Badge */}
        <div className="flex items-center space-x-4">
          <div className="text-right">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Selected / Limit</span>
            <span className="text-base font-black font-mono text-amber-400">
              {selectedCount} / {playerLimit}
            </span>
          </div>
          <div className="h-8 w-px bg-slate-800"></div>
          <div className="text-right">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Remaining Slots</span>
            <span className={`text-base font-black font-mono ${remainingSlots === 0 ? 'text-emerald-400' : 'text-slate-300'}`}>
              {remainingSlots}
            </span>
          </div>
        </div>
      </div>

      {/* Filter and Bulk Action Toolbar */}
      <div className="bg-[#121829] border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1 flex items-center space-x-3 bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-2 max-w-md">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search players by name, IPL franchise..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none flex-1"
          />
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleSelectAllFiltered}
            disabled={auction?.isLocked || remainingSlots === 0}
            className="px-3 py-1.5 rounded-xl bg-purple-950/70 border border-purple-700/60 text-purple-300 text-xs font-bold hover:bg-purple-900 transition disabled:opacity-50"
          >
            Select All Filtered
          </button>
          <button
            onClick={handleClearSelection}
            disabled={auction?.isLocked}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-400 hover:text-white text-xs font-bold transition disabled:opacity-50"
          >
            Clear Selection
          </button>
        </div>
      </div>

      {/* Player Selection Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filteredPlayers.map((p) => {
          const isSelected = selectedPlayerIds.has(p.id);

          return (
            <div
              key={p.id}
              onClick={() => togglePlayer(p.id)}
              className={`rounded-2xl p-4 border transition cursor-pointer flex items-center space-x-3 select-none ${
                isSelected
                  ? 'bg-amber-950/40 border-amber-500 ring-2 ring-amber-500/20 shadow-lg'
                  : 'bg-[#121829] border-slate-800 hover:border-slate-700'
              } ${auction?.isLocked ? 'cursor-not-allowed opacity-80' : ''}`}
            >
              <div className="shrink-0">
                {isSelected ? (
                  <CheckSquare className="w-5 h-5 text-amber-400" />
                ) : (
                  <Square className="w-5 h-5 text-slate-600" />
                )}
              </div>

              <img
                src={p.imageUrl}
                alt={p.fullName}
                className="w-12 h-12 rounded-xl object-cover bg-slate-900 border border-slate-800 shrink-0"
              />

              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-black text-white truncate">{p.fullName}</h4>
                <div className="flex items-center space-x-1.5 mt-0.5">
                  <span className="text-[10px] text-amber-400 font-mono font-bold">₹{p.basePriceCr} Cr</span>
                  <span className="text-[10px] text-slate-500">•</span>
                  <span className="text-[10px] text-purple-300 font-bold">{p.iplTeam}</span>
                </div>
                <span className="text-[9px] text-slate-400 uppercase font-mono block mt-0.5">{p.playerRole}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
