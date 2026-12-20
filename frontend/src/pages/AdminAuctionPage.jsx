import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Gavel,
  Search,
  CheckSquare,
  Square,
  Lock,
  Unlock,
  Save,
  Pencil,
  Trash2,
  PlusCircle,
  ExternalLink,
  X,
  AlertTriangle,
} from 'lucide-react';
import { adminAPI, playerAPI, leagueAPI } from '../api/client';

export const AdminAuctionPage = () => {
  const [leagues, setLeagues] = useState([]);
  const [auctions, setAuctions] = useState([]);
  const [selectedLeagueId, setSelectedLeagueId] = useState('');
  const [auction, setAuction] = useState(null);
  const [allPlayers, setAllPlayers] = useState([]);
  const [selectedPlayerIds, setSelectedPlayerIds] = useState(new Set());
  const [playerLimit, setPlayerLimit] = useState(30);
  const [timerSeconds, setTimerSeconds] = useState(20);
  const [minIncrement, setMinIncrement] = useState('0.20');
  const [auctionName, setAuctionName] = useState('CricAuction Mega Auction 2026');
  const [auctionDescription, setAuctionDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Edit Auction Modal state
  const [editingAuction, setEditingAuction] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    description: '',
    playerLimit: 30,
    timerSeconds: 20,
    minBidIncrementCr: '0.20',
  });
  const [editSaving, setEditSaving] = useState(false);

  // Delete Auction Modal state
  const [deletingAuction, setDeletingAuction] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const selectAuctionIntoEditor = async (auc) => {
    setAuction(auc);
    setSelectedLeagueId(auc.leagueId);
    setPlayerLimit(auc.playerLimit || 30);
    setTimerSeconds(auc.timerSeconds || 20);
    setMinIncrement(String(auc.minBidIncrementCr || '0.20'));
    setAuctionName(auc.name || 'CricAuction Mega Auction 2026');
    setAuctionDescription(auc.description || '');

    try {
      const sRes = await adminAPI.getAuctionSelectedPlayers(auc.id);
      if (sRes?.success && sRes.data) {
        setSelectedPlayerIds(new Set(sRes.data.map((p) => p.id)));
      }
    } catch (err) {
      console.error('Failed to load selected players', err);
      setSelectedPlayerIds(new Set());
    }
  };

  const loadData = async (preferredLeagueId = null) => {
    try {
      setLoading(true);
      const [lRes, aRes, pRes] = await Promise.all([
        leagueAPI.getMyLeagues(),
        adminAPI.getAllAuctions(),
        playerAPI.getPlayers({ size: 300 }),
      ]);

      const fetchedLeagues = lRes?.success && lRes.data ? lRes.data : [];
      const fetchedAuctions = aRes?.success && aRes.data ? aRes.data : [];

      setLeagues(fetchedLeagues);
      setAuctions(fetchedAuctions);

      if (pRes?.success) {
        setAllPlayers(pRes.data.content || []);
      }

      const targetLeagueId = preferredLeagueId || selectedLeagueId || fetchedLeagues[0]?.id || '';
      if (targetLeagueId) {
        setSelectedLeagueId(targetLeagueId);
        const matchingAuction = fetchedAuctions.find((a) => a.leagueId === targetLeagueId);
        if (matchingAuction) {
          await selectAuctionIntoEditor(matchingAuction);
        } else {
          setAuction(null);
          setSelectedPlayerIds(new Set());
        }
      }
    } catch (err) {
      console.error('Failed to load auction data', err);
      setErrorMsg(err?.response?.data?.message || 'Failed to load auctions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleLeagueChange = async (newLeagueId) => {
    setSelectedLeagueId(newLeagueId);
    setErrorMsg('');
    setSuccessMsg('');
    const matchingAuction = auctions.find((a) => a.leagueId === newLeagueId);
    if (matchingAuction) {
      await selectAuctionIntoEditor(matchingAuction);
    } else {
      setAuction(null);
      setSelectedPlayerIds(new Set());
      setAuctionName('CricAuction Mega Auction 2026');
      setAuctionDescription('');
      setPlayerLimit(30);
      setTimerSeconds(20);
      setMinIncrement('0.20');
    }
  };

  const handleCreateAuction = async () => {
    if (!selectedLeagueId) {
      setErrorMsg('Please create or select a league first.');
      return;
    }
    setErrorMsg('');
    setSuccessMsg('');
    try {
      setSaving(true);
      const res = await adminAPI.createAuction({
        leagueId: selectedLeagueId,
        name: auctionName,
        description: auctionDescription,
        playerLimit: Number(playerLimit),
        timerSeconds: Number(timerSeconds),
        minBidIncrementCr: Number(minIncrement),
      });
      if (res?.success && res.data) {
        setSuccessMsg(`Created auction "${res.data.name}"!`);
        await loadData(selectedLeagueId);
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to create auction');
    } finally {
      setSaving(false);
    }
  };

  const handlePresetLimit = (limit) => {
    const num = limit === 'ALL' ? allPlayers.length : Number(limit);
    setPlayerLimit(num);

    if (selectedPlayerIds.size > num) {
      const trimmed = Array.from(selectedPlayerIds).slice(0, num);
      setSelectedPlayerIds(new Set(trimmed));
    }
  };

  const togglePlayer = (pId) => {
    if (!auction || auction.isLocked) return;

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
    if (!auction || auction.isLocked) return;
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
    if (!auction || auction.isLocked) return;
    setSelectedPlayerIds(new Set());
  };

  const handleSaveAuctionAndPool = async () => {
    if (!auction) return;
    setErrorMsg('');
    setSuccessMsg('');

    try {
      setSaving(true);
      await adminAPI.updateAuction(auction.id, {
        name: auctionName,
        description: auctionDescription,
        playerLimit: Number(playerLimit),
        timerSeconds: Number(timerSeconds),
        minBidIncrementCr: Number(minIncrement),
      });

      await adminAPI.selectAuctionPlayers(auction.id, Array.from(selectedPlayerIds));
      setSuccessMsg(`Successfully saved "${auctionName}" and ${selectedPlayerIds.size} players in the auction pool!`);
      await loadData(selectedLeagueId);
    } catch (err) {
      console.error('Failed to save auction pool', err);
      setErrorMsg(err?.response?.data?.message || 'Failed to save auction configuration');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleLock = async () => {
    if (!auction) return;
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const newLocked = !auction.isLocked;
      const res = await adminAPI.lockAuctionSelection(auction.id, newLocked);
      if (res?.success) {
        setAuction(res.data);
        setAuctions((prev) => prev.map((a) => (a.id === res.data.id ? res.data : a)));
        setSuccessMsg(`Auction selection pool is now ${newLocked ? 'LOCKED' : 'UNLOCKED'}.`);
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to toggle lock status');
    }
  };

  const openEditModal = (auc) => {
    setErrorMsg('');
    setSuccessMsg('');
    setEditingAuction(auc);
    setEditForm({
      name: auc.name || '',
      description: auc.description || '',
      playerLimit: auc.playerLimit || 30,
      timerSeconds: auc.timerSeconds || 20,
      minBidIncrementCr: String(auc.minBidIncrementCr || '0.20'),
    });
  };

  const handleSaveEditModal = async (e) => {
    e.preventDefault();
    if (!editingAuction) return;
    setErrorMsg('');
    setSuccessMsg('');

    try {
      setEditSaving(true);
      const res = await adminAPI.updateAuction(editingAuction.id, {
        name: editForm.name,
        description: editForm.description,
        playerLimit: Number(editForm.playerLimit),
        timerSeconds: Number(editForm.timerSeconds),
        minBidIncrementCr: Number(editForm.minBidIncrementCr),
      });
      if (res?.success && res.data) {
        setSuccessMsg(`Auction "${res.data.name}" updated successfully!`);
        setEditingAuction(null);
        await loadData(res.data.leagueId);
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to update auction');
    } finally {
      setEditSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingAuction) return;
    setErrorMsg('');
    setSuccessMsg('');

    try {
      setDeleteLoading(true);
      const res = await adminAPI.deleteAuction(deletingAuction.id);
      if (res?.success) {
        setSuccessMsg(`Deleted auction "${deletingAuction.name}".`);
        const deletedId = deletingAuction.id;
        setDeletingAuction(null);
        if (auction?.id === deletedId) {
          setAuction(null);
          setSelectedPlayerIds(new Set());
        }
        await loadData(selectedLeagueId);
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to delete auction');
      setDeletingAuction(null);
    } finally {
      setDeleteLoading(false);
    }
  };

  const filteredPlayers = allPlayers.filter((p) => {
    const matchesSearch =
      !search ||
      p.fullName.toLowerCase().includes(search.toLowerCase()) ||
      p.iplTeam?.toLowerCase().includes(search.toLowerCase());
    const matchesRole = roleFilter === 'ALL' || p.playerRole === roleFilter;
    return matchesSearch && matchesRole;
  });

  const selectedCount = selectedPlayerIds.size;
  const remainingSlots = Math.max(0, playerLimit - selectedCount);

  const statusBadgeClass = (status) => {
    switch (status) {
      case 'IN_PROGRESS':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
      case 'PAUSED':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
      case 'COMPLETED':
        return 'bg-purple-500/20 text-purple-300 border-purple-500/40';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-fade-in text-slate-100">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs text-slate-400 mb-1">
            <Link to="/admin" className="hover:text-amber-400 transition">
              Admin Console
            </Link>
            <span>/</span>
            <span className="text-amber-400 font-semibold">Auction Management &amp; Player Pool</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
            <Gavel className="w-8 h-8 text-amber-400" />
            <span>Auction Management &amp; Player Pool</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Super Admin controls: create, edit, delete auctions, lock pools, and select participating players.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {leagues.length > 0 && (
            <select
              value={selectedLeagueId}
              onChange={(e) => handleLeagueChange(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
            >
              {leagues.map((l) => (
                <option key={l.id} value={l.id}>
                  League: {l.name}
                </option>
              ))}
            </select>
          )}

          {auction ? (
            <>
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

              <button
                onClick={handleSaveAuctionAndPool}
                disabled={saving || auction.isLocked || auction.status === 'IN_PROGRESS'}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-black text-xs shadow-lg shadow-amber-500/20 transition flex items-center space-x-2 disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save Auction & Pool'}</span>
              </button>
            </>
          ) : (
            <button
              onClick={handleCreateAuction}
              disabled={saving || !selectedLeagueId}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-xs shadow-lg transition flex items-center space-x-2 disabled:opacity-50"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{saving ? 'Creating...' : 'Create Auction for League'}</span>
            </button>
          )}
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

      {/* Existing Auctions Management Table */}
      <div className="bg-[#121829] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-black text-white">Configured Auctions ({auctions.length})</h2>
            <p className="text-[11px] text-slate-400">
              Edit auction settings, manage player pools, or delete non-active auctions.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="text-xs text-slate-400 py-6">Loading auctions...</div>
        ) : auctions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-700 p-6 text-center text-xs text-slate-400">
            No auctions configured yet. Configure the details below and click{' '}
            <strong className="text-emerald-400">Create Auction for League</strong>.
          </div>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {auctions.map((a) => {
                const isCurrent = auction?.id === a.id;
                const isInProgress = a.status === 'IN_PROGRESS';
                return (
                  <div
                    key={a.id}
                    className={`rounded-2xl p-4 border space-y-3 ${
                      isCurrent ? 'bg-amber-500/5 border-amber-500/50' : 'bg-slate-900/60 border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-white text-sm truncate">{a.name}</div>
                        <div className="text-[11px] text-slate-400 truncate">{a.leagueName}</div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${statusBadgeClass(a.status)}`}>
                        {a.status}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-300 font-mono">
                      <span className="text-amber-400 font-bold">
                        Pool: {a.selectedPlayersCount}/{a.playerLimit}
                      </span>
                      <span>
                        {a.timerSeconds}s • ₹{a.minBidIncrementCr} Cr
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                      <button
                        onClick={() => selectAuctionIntoEditor(a)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition border ${
                          isCurrent
                            ? 'bg-amber-500 text-black border-amber-500'
                            : 'bg-slate-900 text-slate-200 border-slate-700'
                        }`}
                      >
                        {isCurrent ? 'Managing' : 'Manage Pool'}
                      </button>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => openEditModal(a)}
                          disabled={isInProgress}
                          className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-amber-400 disabled:opacity-40"
                          title="Edit auction"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeletingAuction(a)}
                          className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-rose-400"
                          title="Permanently delete auction"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <Link
                          to={`/league/${a.leagueId}/auction`}
                          className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-emerald-400"
                          title="Open Live Auction Room"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] uppercase text-slate-400">
                  <th className="py-3 pr-4">Auction</th>
                  <th className="py-3 pr-4">League</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 pr-4">Pool</th>
                  <th className="py-3 pr-4">Timer / Incr</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {auctions.map((a) => {
                  const isCurrent = auction?.id === a.id;
                  const isInProgress = a.status === 'IN_PROGRESS';
                  return (
                    <tr
                      key={a.id}
                      className={isCurrent ? 'bg-amber-500/5' : 'hover:bg-slate-900/40'}
                    >
                      <td className="py-3 pr-4">
                        <div className="font-bold text-white">{a.name}</div>
                        {a.description && (
                          <div className="text-[10px] text-slate-400 truncate max-w-xs">{a.description}</div>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-slate-300">{a.leagueName}</td>
                      <td className="py-3 pr-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeClass(a.status)}`}>
                          {a.status}
                        </span>
                        {a.isLocked && (
                          <span className="ml-1.5 text-[10px] text-rose-400 font-bold">Locked</span>
                        )}
                      </td>
                      <td className="py-3 pr-4 font-mono text-amber-400 font-bold">
                        {a.selectedPlayersCount} / {a.playerLimit}
                      </td>
                      <td className="py-3 pr-4 font-mono text-slate-300">
                        {a.timerSeconds}s • ₹{a.minBidIncrementCr} Cr
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center space-x-2">
                          <button
                            onClick={() => selectAuctionIntoEditor(a)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition border ${
                              isCurrent
                                ? 'bg-amber-500 text-black border-amber-500'
                                : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-amber-500/50'
                            }`}
                          >
                            {isCurrent ? 'Managing' : 'Manage Pool'}
                          </button>

                          <button
                            onClick={() => openEditModal(a)}
                            disabled={isInProgress}
                            title={isInProgress ? 'Pause auction before editing' : 'Edit auction'}
                            className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-amber-400 hover:bg-slate-800 transition disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => setDeletingAuction(a)}
                            title="Permanently delete auction"
                            className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-rose-400 hover:bg-rose-950/60 hover:border-rose-500/50 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>

                          <Link
                            to={`/league/${a.leagueId}/auction`}
                            title="Open Live Auction Room"
                            className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-emerald-400 hover:bg-slate-800 transition"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {/* Auction Configuration Form */}
      <div className="bg-[#121829] border border-slate-800 rounded-3xl p-6 shadow-xl grid grid-cols-1 md:grid-cols-5 gap-4 text-xs">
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
          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Description</label>
          <input
            type="text"
            placeholder="Optional notes"
            value={auctionDescription}
            disabled={auction?.isLocked}
            onChange={(e) => setAuctionDescription(e.target.value)}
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

      {/* Player Selection Pool (shown when an auction exists for the selected league) */}
      {auction && (
        <>
          {/* Preset Player Limit Bar */}
          <div className="bg-[#121829] border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Quick Presets:</span>
              {[20, 30, 40, 50, 'ALL'].map((limit) => (
                <button
                  key={limit}
                  disabled={auction.isLocked}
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

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none"
              >
                <option value="ALL">All Roles</option>
                <option value="BATTER">Batter</option>
                <option value="BOWLER">Bowler</option>
                <option value="ALL_ROUNDER">All-Rounder</option>
                <option value="WICKET_KEEPER">Wicketkeeper</option>
              </select>
              <button
                onClick={handleSelectAllFiltered}
                disabled={auction.isLocked || remainingSlots === 0}
                className="px-3 py-1.5 rounded-xl bg-purple-950/70 border border-purple-700/60 text-purple-300 text-xs font-bold hover:bg-purple-900 transition disabled:opacity-50"
              >
                Select All Filtered
              </button>
              <button
                onClick={handleClearSelection}
                disabled={auction.isLocked}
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
                  } ${auction.isLocked ? 'cursor-not-allowed opacity-80' : ''}`}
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
        </>
      )}

      {/* Edit Auction Modal */}
      {editingAuction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#121829] border border-slate-800 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <Pencil className="w-4 h-4 text-amber-400" />
                <span>Edit Auction</span>
              </h3>
              <button
                onClick={() => setEditingAuction(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditModal} className="space-y-4 text-xs">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Auction Name</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Player Limit</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={editForm.playerLimit}
                    onChange={(e) => setEditForm({ ...editForm, playerLimit: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Timer (sec)</label>
                  <input
                    type="number"
                    min={5}
                    required
                    value={editForm.timerSeconds}
                    onChange={(e) => setEditForm({ ...editForm, timerSeconds: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Min Incr (Cr)</label>
                  <input
                    type="number"
                    step="0.05"
                    min="0.05"
                    required
                    value={editForm.minBidIncrementCr}
                    onChange={(e) => setEditForm({ ...editForm, minBidIncrementCr: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingAuction(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black disabled:opacity-50"
                >
                  {editSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Auction Confirmation Modal */}
      {deletingAuction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#121829] border border-rose-500/40 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-3 text-rose-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-black text-white">Delete Auction?</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Are you sure you want to permanently delete <strong className="text-white">{deletingAuction.name}</strong> ({deletingAuction.leagueName})? This permanently removes the auction configuration, selected player pool, lots, and bid history and cannot be undone.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingAuction(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleteLoading}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black disabled:opacity-50"
              >
                {deleteLoading ? 'Deleting...' : 'Delete Auction'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
