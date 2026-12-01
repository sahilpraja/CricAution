import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Shield,
  Crown,
  Zap,
  Users,
  Coins,
  Search,
  Filter,
  ArrowUpDown,
  AlertTriangle,
  CheckCircle2,
  Trophy,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Info,
} from 'lucide-react';
import { squadAPI, leagueAPI } from '../api/client';
import { PlayerDetailModal } from '../components/PlayerDetailModal';

export const SquadManagementPage = () => {
  const { leagueId } = useParams();

  const [activeTab, setActiveTab] = useState('my-squad'); // 'my-squad' | 'comparison'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [league, setLeague] = useState(null);
  const [mySquad, setMySquad] = useState(null);
  const [allSquads, setAllSquads] = useState([]);

  // Filters & sorting for My Squad
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('PRICE_DESC'); // 'PRICE_DESC' | 'PRICE_ASC' | 'NAME'

  // Captain Selection Modal
  const [showCaptainModal, setShowCaptainModal] = useState(false);
  const [selectedCaptainId, setSelectedCaptainId] = useState('');
  const [selectedVcId, setSelectedVcId] = useState('');
  const [savingCaptain, setSavingCaptain] = useState(false);
  const [captainSuccessMsg, setCaptainSuccessMsg] = useState('');

  // Selected player for detail modal
  const [modalPlayer, setModalPlayer] = useState(null);

  // Comparison tab expanded franchises
  const [expandedFranchises, setExpandedFranchises] = useState({});

  const toggleExpand = (franchiseId) => {
    setExpandedFranchises((prev) => ({
      ...prev,
      [franchiseId]: !prev[franchiseId],
    }));
  };

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [leagueRes, mySquadRes, allSquadsRes] = await Promise.all([
        leagueAPI.getLeagueDetails(leagueId),
        squadAPI.getMySquad(leagueId),
        squadAPI.getAllSquads(leagueId),
      ]);

      if (leagueRes?.success) setLeague(leagueRes.data);
      if (mySquadRes?.success) {
        setMySquad(mySquadRes.data);
        if (mySquadRes.data.captain) setSelectedCaptainId(mySquadRes.data.captain.id);
        if (mySquadRes.data.viceCaptain) setSelectedVcId(mySquadRes.data.viceCaptain.id);
      }
      if (allSquadsRes?.success) {
        setAllSquads(allSquadsRes.data);
        // Default expand all in comparison
        const initialExpand = {};
        allSquadsRes.data.forEach((s) => {
          if (s.franchise) initialExpand[s.franchise.id] = true;
        });
        setExpandedFranchises(initialExpand);
      }
    } catch (err) {
      console.error('Failed to load squad data:', err);
      setError(err?.response?.data?.message || 'Failed to load squad information');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (leagueId) {
      loadData();
    }
  }, [leagueId]);

  const handleSaveCaptainAndVC = async (e) => {
    e?.preventDefault();
    if (!selectedCaptainId || !selectedVcId) {
      alert('Please select both a Captain and a Vice-Captain.');
      return;
    }
    if (selectedCaptainId === selectedVcId) {
      alert('Captain and Vice-Captain cannot be the same player!');
      return;
    }

    setSavingCaptain(true);
    try {
      const res = await squadAPI.setCaptainAndVC(leagueId, {
        captainPlayerId: selectedCaptainId,
        viceCaptainPlayerId: selectedVcId,
      });
      if (res?.success) {
        setMySquad(res.data);
        setShowCaptainModal(false);
        setCaptainSuccessMsg('Captain & Vice-Captain nominations saved successfully!');
        setTimeout(() => setCaptainSuccessMsg(''), 4000);
        // Refresh all squads as well
        const allRes = await squadAPI.getAllSquads(leagueId);
        if (allRes?.success) setAllSquads(allRes.data);
      }
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to update captain selections');
    } finally {
      setSavingCaptain(false);
    }
  };

  const getRoleBadge = (role) => {
    switch (role) {
      case 'BATTER':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/10 text-blue-400 border border-blue-500/30">BATTER</span>;
      case 'BOWLER':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">BOWLER</span>;
      case 'ALL_ROUNDER':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">ALL-ROUNDER</span>;
      case 'WICKET_KEEPER':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/10 text-purple-400 border border-purple-500/30">WICKET-KEEPER</span>;
      default:
        return null;
    }
  };

  // Filter and sort for My Squad
  const filteredPlayers = (mySquad?.players || []).filter((item) => {
    const p = item.player;
    const matchesSearch =
      !searchQuery ||
      p.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.iplTeam && p.iplTeam.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (p.country && p.country.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesRole = roleFilter === 'ALL' || p.playerRole === roleFilter;

    return matchesSearch && matchesRole;
  }).sort((a, b) => {
    if (sortBy === 'PRICE_DESC') return b.purchasePriceCr - a.purchasePriceCr;
    if (sortBy === 'PRICE_ASC') return a.purchasePriceCr - b.purchasePriceCr;
    if (sortBy === 'NAME') return a.player.fullName.localeCompare(b.player.fullName);
    return 0;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0e1a] flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-400 text-sm font-medium">Loading Squad Management...</p>
        </div>
      </div>
    );
  }

  if (error || !mySquad) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <div className="bg-[#121829] border border-red-500/30 rounded-2xl p-8 max-w-md mx-auto">
          <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Squad Error</h2>
          <p className="text-sm text-slate-400 mb-6">{error || 'Franchise squad could not be loaded.'}</p>
          <Link
            to="/dashboard"
            className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const franchise = mySquad.franchise;
  const minSquad = mySquad.minSquadSize || 18;
  const maxSquad = mySquad.maxSquadSize || 25;
  const squadCount = mySquad.totalPlayers || 0;
  const squadProgress = Math.min(100, Math.round((squadCount / minSquad) * 100));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      {/* Top Breadcrumb & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs text-slate-400 mb-1">
            <Link to="/dashboard" className="hover:text-purple-400 transition">Dashboard</Link>
            <span>/</span>
            <span className="text-slate-200">{league?.name || 'League'}</span>
            <span>/</span>
            <span className="text-purple-400 font-semibold">Squad Management</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
            <Shield className="w-8 h-8 text-purple-400" />
            <span>Squad & Franchise Management</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Inspect roster acquisitions, nominate match captain & vice-captain, and compare all 4 franchises.
          </p>
        </div>

        {/* View Toggle Tabs */}
        <div className="flex items-center bg-[#121829] border border-slate-800 rounded-2xl p-1 shrink-0 self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('my-squad')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'my-squad'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-600/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>My Franchise ({franchise.shortCode})</span>
          </button>
          <button
            onClick={() => setActiveTab('comparison')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'comparison'
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-black shadow-lg shadow-amber-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>4-Team Comparison</span>
          </button>
        </div>
      </div>

      {captainSuccessMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 flex items-center space-x-3 text-emerald-300 text-xs font-medium animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{captainSuccessMsg}</span>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 1: MY SQUAD */}
      {/* ======================================================== */}
      {activeTab === 'my-squad' && (
        <div className="space-y-6">
          {/* Top Banner: Franchise Overview & Financials */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#121829] via-purple-950/40 to-[#121829] border border-slate-800 p-6 md:p-8 shadow-2xl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
              {/* Franchise Identity */}
              <div className="flex items-center space-x-4">
                <div className="w-20 h-20 rounded-2xl bg-slate-900 border border-slate-700/60 p-2 shadow-xl flex items-center justify-center shrink-0">
                  <img
                    src={franchise.logoUrl}
                    alt={franchise.name}
                    className="w-full h-full object-contain rounded-xl"
                  />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-lg bg-purple-500/20 border border-purple-500/40 text-purple-300">
                      {franchise.shortCode}
                    </span>
                    <span className="text-xs text-slate-400">
                      Owner: <strong className="text-white">{franchise.ownerName}</strong>
                    </span>
                  </div>
                  <h2 className="text-2xl font-black text-white mt-1">{franchise.name}</h2>
                  <p className="text-xs text-slate-400">
                    CricAuction League • Franchise Roster &amp; Leadership
                  </p>
                </div>
              </div>

              {/* Financial Snapshot */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 shrink-0">
                <div className="bg-black/40 border border-slate-800 rounded-2xl p-3 text-center">
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Remaining Purse</p>
                  <p className="text-xl font-black font-mono text-amber-400 mt-0.5">
                    ₹{franchise.remainingPurseCr} <span className="text-xs font-sans text-slate-400">Cr</span>
                  </p>
                  <p className="text-[10px] text-slate-500">out of ₹{franchise.totalBudgetCr} Cr</p>
                </div>

                <div className="bg-black/40 border border-slate-800 rounded-2xl p-3 text-center">
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Spent</p>
                  <p className="text-xl font-black font-mono text-slate-200 mt-0.5">
                    ₹{mySquad.totalSpentCr} <span className="text-xs font-sans text-slate-400">Cr</span>
                  </p>
                  <p className="text-[10px] text-slate-500">{mySquad.totalPlayers} Acquisitions</p>
                </div>

                <div className="bg-black/40 border border-slate-800 rounded-2xl p-3 text-center col-span-2 sm:col-span-1">
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Squad Status</p>
                  <p className={`text-xl font-black font-mono mt-0.5 ${squadCount >= minSquad ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {squadCount} <span className="text-xs font-sans text-slate-400">/ {minSquad} Min</span>
                  </p>
                  <p className="text-[10px] text-slate-500">Max {maxSquad} Players</p>
                </div>
              </div>
            </div>

            {/* Squad Size Progress Bar */}
            <div className="mt-6 pt-5 border-t border-slate-800/80">
              <div className="flex items-center justify-between text-xs font-semibold mb-2">
                <div className="flex items-center space-x-2">
                  <span className="text-slate-300">Roster Capacity</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    squadCount >= minSquad
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  }`}>
                    {squadCount >= minSquad ? '✓ Minimum Squad Met' : `Need ${minSquad - squadCount} more players`}
                  </span>
                </div>
                <span className="text-slate-400">{squadCount} of {maxSquad} max</span>
              </div>
              <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden p-0.5 border border-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    squadCount >= minSquad
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                      : 'bg-gradient-to-r from-purple-500 to-amber-400'
                  }`}
                  style={{ width: `${Math.min(100, (squadCount / maxSquad) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Captain & Vice-Captain Card */}
          <div className="rounded-3xl bg-[#121829] border border-slate-800 p-6 shadow-xl relative overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
                  <Crown className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <span>Match Leadership: Captain & Vice-Captain</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                      CricAuction Rule
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Captain earns <strong className="text-amber-300">2x points</strong> • Vice-Captain earns <strong className="text-purple-300">1.5x points</strong> during real IPL matches.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowCaptainModal(true)}
                disabled={squadCount < 2}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-purple-600/30 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 shrink-0 self-start sm:self-auto"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>{mySquad.captain ? 'Change Leadership' : 'Assign Captain & VC'}</span>
              </button>
            </div>

            {/* Captain & VC Spotlight Display */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Captain Spotlight */}
              <div className="rounded-2xl bg-gradient-to-br from-amber-500/10 via-black/40 to-black/60 border border-amber-500/30 p-4 relative overflow-hidden flex items-center space-x-4">
                <div className="absolute -right-4 -bottom-4 opacity-10 text-amber-400">
                  <Crown className="w-32 h-32" />
                </div>
                <div className="relative">
                  <div className="w-16 h-16 rounded-2xl bg-slate-900 border-2 border-amber-400/60 overflow-hidden flex items-center justify-center shadow-lg shadow-amber-500/20">
                    {mySquad.captain?.imageUrl ? (
                      <img src={mySquad.captain.imageUrl} alt={mySquad.captain.fullName} className="w-full h-full object-cover" />
                    ) : (
                      <Crown className="w-8 h-8 text-amber-400" />
                    )}
                  </div>
                  <span className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded bg-amber-500 text-black font-black text-[9px] shadow">
                    2X
                  </span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 flex items-center gap-1">
                      <Crown className="w-3 h-3" /> Captain
                    </span>
                    {mySquad.captain && getRoleBadge(mySquad.captain.playerRole)}
                  </div>
                  <h4 className="text-base font-extrabold text-white mt-0.5">
                    {mySquad.captain?.fullName || 'No Captain Nominated'}
                  </h4>
                  <p className="text-xs text-slate-400">
                    {mySquad.captain ? `${mySquad.captain.iplTeam || 'IPL'} • ${mySquad.captain.country}` : 'Nominate from your squad to earn double points'}
                  </p>
                </div>
              </div>

              {/* Vice-Captain Spotlight */}
              <div className="rounded-2xl bg-gradient-to-br from-purple-500/10 via-black/40 to-black/60 border border-purple-500/30 p-4 relative overflow-hidden flex items-center space-x-4">
                <div className="absolute -right-4 -bottom-4 opacity-10 text-purple-400">
                  <Zap className="w-32 h-32" />
                </div>
                <div className="relative">
                  <div className="w-16 h-16 rounded-2xl bg-slate-900 border-2 border-purple-400/60 overflow-hidden flex items-center justify-center shadow-lg shadow-purple-500/20">
                    {mySquad.viceCaptain?.imageUrl ? (
                      <img src={mySquad.viceCaptain.imageUrl} alt={mySquad.viceCaptain.fullName} className="w-full h-full object-cover" />
                    ) : (
                      <Zap className="w-8 h-8 text-purple-400" />
                    )}
                  </div>
                  <span className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded bg-purple-500 text-white font-black text-[9px] shadow">
                    1.5X
                  </span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-purple-400 flex items-center gap-1">
                      <Zap className="w-3 h-3" /> Vice-Captain
                    </span>
                    {mySquad.viceCaptain && getRoleBadge(mySquad.viceCaptain.playerRole)}
                  </div>
                  <h4 className="text-base font-extrabold text-white mt-0.5">
                    {mySquad.viceCaptain?.fullName || 'No Vice-Captain Nominated'}
                  </h4>
                  <p className="text-xs text-slate-400">
                    {mySquad.viceCaptain ? `${mySquad.viceCaptain.iplTeam || 'IPL'} • ${mySquad.viceCaptain.country}` : 'Nominate from your squad to earn 1.5x points'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Role Distribution Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="bg-[#121829] border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Batters</p>
                <p className="text-xl font-black text-blue-400 mt-0.5">{mySquad.battersCount || 0}</p>
              </div>
              <span className="text-xl">🏏</span>
            </div>

            <div className="bg-[#121829] border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Bowlers</p>
                <p className="text-xl font-black text-emerald-400 mt-0.5">{mySquad.bowlersCount || 0}</p>
              </div>
              <span className="text-xl">🎯</span>
            </div>

            <div className="bg-[#121829] border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">All-Rounders</p>
                <p className="text-xl font-black text-amber-400 mt-0.5">{mySquad.allRoundersCount || 0}</p>
              </div>
              <span className="text-xl">⚡</span>
            </div>

            <div className="bg-[#121829] border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Wicket-Keepers</p>
                <p className="text-xl font-black text-purple-400 mt-0.5">{mySquad.wicketKeepersCount || 0}</p>
              </div>
              <span className="text-xl">🧤</span>
            </div>

            <div className="bg-[#121829] border border-slate-800 rounded-2xl p-4 flex items-center justify-between col-span-2 sm:col-span-1">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Overseas</p>
                <p className="text-xl font-black text-cyan-400 mt-0.5">{mySquad.overseasCount || 0}</p>
              </div>
              <span className="text-xl">✈️</span>
            </div>
          </div>

          {/* Roster Controls: Search, Filter, Sort */}
          <div className="bg-[#121829] border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
            {/* Search */}
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search squad players..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-900 border border-slate-700/60 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition"
              />
            </div>

            {/* Role Filter & Sort By */}
            <div className="flex items-center space-x-3 w-full md:w-auto justify-between md:justify-end">
              <div className="flex items-center space-x-2">
                <Filter className="w-4 h-4 text-slate-400" />
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
                >
                  <option value="ALL">All Roles</option>
                  <option value="BATTER">Batters</option>
                  <option value="BOWLER">Bowlers</option>
                  <option value="ALL_ROUNDER">All-Rounders</option>
                  <option value="WICKET_KEEPER">Wicket-Keepers</option>
                </select>
              </div>

              <div className="flex items-center space-x-2">
                <ArrowUpDown className="w-4 h-4 text-slate-400" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-purple-500"
                >
                  <option value="PRICE_DESC">Price: High to Low</option>
                  <option value="PRICE_ASC">Price: Low to High</option>
                  <option value="NAME">Player Name</option>
                </select>
              </div>
            </div>
          </div>

          {/* Squad Players Grid */}
          {filteredPlayers.length === 0 ? (
            <div className="rounded-3xl bg-[#121829]/60 border-2 border-dashed border-slate-800 p-12 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-500 mx-auto">
                <Users className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-white">
                {mySquad.players.length === 0 ? 'No Players in Squad Yet' : 'No Players Matching Filters'}
              </h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                {mySquad.players.length === 0
                  ? 'Head to the Live Auction Room to bid on marquee IPL players and build your championship roster!'
                  : 'Try clearing your search query or changing role filters.'}
              </p>
              {mySquad.players.length === 0 && (
                <Link
                  to={`/league/${leagueId}/auction`}
                  className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-purple-600 hover:from-amber-400 hover:to-purple-500 text-white font-bold text-xs shadow-xl shadow-purple-600/30 transition transform hover:-translate-y-0.5"
                >
                  <Trophy className="w-4 h-4 text-amber-300" />
                  <span>Enter Live Auction Room →</span>
                </Link>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPlayers.map((item) => {
                const p = item.player;
                const isCap = item.isCaptain || item.captain;
                const isVc = item.isViceCaptain || item.viceCaptain;

                return (
                  <div
                    key={item.purchaseId}
                    className={`rounded-2xl bg-[#121829] border transition-all duration-300 p-4 shadow-xl flex flex-col justify-between relative overflow-hidden group hover:border-purple-500/50 ${
                      isCap
                        ? 'border-amber-500/50 bg-gradient-to-br from-amber-500/5 to-transparent'
                        : isVc
                        ? 'border-purple-500/50 bg-gradient-to-br from-purple-500/5 to-transparent'
                        : 'border-slate-800'
                    }`}
                  >
                    {/* Top Row: Headshot + Details */}
                    <div>
                      <div className="flex items-start space-x-3.5">
                        <div className="w-16 h-16 rounded-xl bg-slate-900 border border-slate-700/80 overflow-hidden shrink-0 flex items-center justify-center relative">
                          {p.imageUrl ? (
                            <img src={p.imageUrl} alt={p.fullName} className="w-full h-full object-cover" />
                          ) : (
                            <Users className="w-8 h-8 text-slate-600" />
                          )}
                          {p.isOverseas && (
                            <span className="absolute top-1 right-1 text-[10px]" title="Overseas Player">✈️</span>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-1.5 flex-wrap gap-1">
                            {getRoleBadge(p.playerRole)}
                            {isCap && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-black bg-amber-500 text-black flex items-center gap-1 shadow">
                                <Crown className="w-3 h-3" /> CAP (2x)
                              </span>
                            )}
                            {isVc && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-black bg-purple-500 text-white flex items-center gap-1 shadow">
                                <Zap className="w-3 h-3" /> VC (1.5x)
                              </span>
                            )}
                          </div>

                          <h4 className="text-base font-extrabold text-white mt-1 truncate group-hover:text-purple-300 transition">
                            {p.fullName}
                          </h4>

                          <div className="flex items-center space-x-2 text-xs text-slate-400 mt-0.5">
                            <span className="font-semibold text-slate-300">{p.iplTeam || 'IPL'}</span>
                            <span>•</span>
                            <span>{p.country}</span>
                          </div>
                        </div>
                      </div>

                      {/* Style specs */}
                      <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-slate-400 bg-black/30 rounded-xl p-2 border border-slate-800/80">
                        <div>
                          <span className="text-slate-500 block text-[9px] uppercase">Batting</span>
                          <span className="text-slate-300 truncate block">{p.battingStyle || 'Right Hand Bat'}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[9px] uppercase">Bowling</span>
                          <span className="text-slate-300 truncate block">{p.bowlingStyle || 'Right Arm Medium'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Price & Actions */}
                    <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-500 block">Acquired For</span>
                        <span className="text-base font-black font-mono text-amber-400">
                          ₹{item.purchasePriceCr} Cr
                        </span>
                      </div>

                      <button
                        onClick={() => setModalPlayer(p)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center space-x-1.5 transition"
                      >
                        <Info className="w-3.5 h-3.5 text-purple-400" />
                        <span>Profile</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: 4-FRANCHISE HEAD-TO-HEAD COMPARISON */}
      {/* ======================================================== */}
      {activeTab === 'comparison' && (
        <div className="space-y-6">
          <div className="bg-[#121829] border border-slate-800 rounded-3xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-black text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-purple-400" />
                  <span>The Four Franchises — Head-to-Head Comparison</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Side-by-side squad depth, financial balance, overseas quota, and leadership assignments.
                </p>
              </div>
              <span className="text-xs font-bold text-purple-400 bg-purple-500/10 px-3 py-1 rounded-full border border-purple-500/30">
                4-Member Private League
              </span>
            </div>

            {/* 4 Columns Side-by-Side */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
              {allSquads.map((squad) => {
                const f = squad.franchise;
                const isMe = f.userId === mySquad.franchise.userId;
                const isExpanded = expandedFranchises[f.id];

                // Find top buy
                const topBuy = (squad.players || []).reduce(
                  (max, p) => (p.purchasePriceCr > (max?.purchasePriceCr || 0) ? p : max),
                  null
                );

                return (
                  <div
                    key={f.id}
                    className={`rounded-2xl bg-[#0d1222] border transition-all duration-300 flex flex-col justify-between overflow-hidden shadow-xl ${
                      isMe ? 'border-purple-500/60 ring-1 ring-purple-500/30' : 'border-slate-800'
                    }`}
                  >
                    <div>
                      {/* Franchise Header Banner */}
                      <div className="p-4 bg-gradient-to-b from-slate-900/90 to-transparent border-b border-slate-800/80">
                        <div className="flex items-center justify-between mb-3">
                          <div className="w-12 h-12 rounded-xl bg-slate-950 border border-slate-800 p-1.5 flex items-center justify-center">
                            <img src={f.logoUrl} alt={f.name} className="w-full h-full object-contain rounded-lg" />
                          </div>
                          <div className="flex items-center space-x-1.5">
                            {isMe && (
                              <span className="px-2 py-0.5 rounded text-[9px] font-black uppercase bg-purple-500 text-white shadow">
                                YOU
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 font-mono text-xs font-bold">
                              {f.shortCode}
                            </span>
                          </div>
                        </div>

                        <h4 className="text-base font-black text-white leading-tight truncate">{f.name}</h4>
                        <div className="flex items-center space-x-1.5 mt-1">
                          <img
                            src={f.ownerAvatarUrl}
                            alt={f.ownerName}
                            className="w-4 h-4 rounded-full border border-purple-500/50"
                          />
                          <span className="text-xs text-slate-300 font-medium">{f.ownerName}</span>
                        </div>
                      </div>

                      {/* Financials & Squad Metrics */}
                      <div className="p-4 space-y-3">
                        <div className="bg-black/30 rounded-xl p-3 border border-slate-800/80 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-400">Purse Left:</span>
                            <span className="font-mono font-bold text-amber-400">₹{f.remainingPurseCr} Cr</span>
                          </div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-400">Spent:</span>
                            <span className="font-mono font-bold text-slate-200">₹{squad.totalSpentCr} Cr</span>
                          </div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-400">Squad Count:</span>
                            <span className={`font-mono font-bold ${squad.totalPlayers >= minSquad ? 'text-emerald-400' : 'text-amber-400'}`}>
                              {squad.totalPlayers} / {minSquad} Min
                            </span>
                          </div>
                        </div>

                        {/* Composition Breakdown */}
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                            Roster Balance
                          </span>
                          <div className="grid grid-cols-4 gap-1 text-center text-[10px] font-bold">
                            <div className="bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded py-1">
                              <div>BAT</div>
                              <div className="text-xs">{squad.battersCount || 0}</div>
                            </div>
                            <div className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded py-1">
                              <div>BOWL</div>
                              <div className="text-xs">{squad.bowlersCount || 0}</div>
                            </div>
                            <div className="bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded py-1">
                              <div>AR</div>
                              <div className="text-xs">{squad.allRoundersCount || 0}</div>
                            </div>
                            <div className="bg-purple-500/10 text-purple-400 border border-purple-500/20 rounded py-1">
                              <div>WK</div>
                              <div className="text-xs">{squad.wicketKeepersCount || 0}</div>
                            </div>
                          </div>
                        </div>

                        {/* Captain & VC */}
                        <div className="bg-black/40 rounded-xl p-2.5 border border-slate-800/80 space-y-1.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-amber-400 font-bold flex items-center gap-1 text-[11px]">
                              <Crown className="w-3.5 h-3.5" /> Captain (2x):
                            </span>
                            <span className="text-slate-200 font-medium truncate max-w-[120px] text-right">
                              {squad.captain?.fullName || 'Not Picked'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-purple-400 font-bold flex items-center gap-1 text-[11px]">
                              <Zap className="w-3.5 h-3.5" /> VC (1.5x):
                            </span>
                            <span className="text-slate-200 font-medium truncate max-w-[120px] text-right">
                              {squad.viceCaptain?.fullName || 'Not Picked'}
                            </span>
                          </div>
                        </div>

                        {/* Top Buy */}
                        {topBuy && (
                          <div className="rounded-xl bg-amber-500/5 border border-amber-500/20 p-2.5 flex items-center space-x-2">
                            <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <span className="text-[9px] uppercase tracking-wider text-amber-400 font-bold block">Top Marquee Buy</span>
                              <p className="text-xs font-bold text-white truncate">{topBuy.player.fullName}</p>
                            </div>
                            <span className="text-xs font-mono font-bold text-amber-400 shrink-0">
                              ₹{topBuy.purchasePriceCr} Cr
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Expandable Roster List */}
                      <div className="px-4 pb-4">
                        <button
                          onClick={() => toggleExpand(f.id)}
                          className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold text-xs flex items-center justify-between transition"
                        >
                          <span>Full Squad Roster ({squad.totalPlayers})</span>
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>

                        {isExpanded && (
                          <div className="mt-2 space-y-1.5 max-h-60 overflow-y-auto pr-1">
                            {squad.players.length === 0 ? (
                              <p className="text-[11px] text-slate-500 text-center py-2">No players bought yet</p>
                            ) : (
                              squad.players.map((item) => (
                                <div
                                  key={item.purchaseId}
                                  onClick={() => setModalPlayer(item.player)}
                                  className="flex items-center justify-between p-2 rounded-lg bg-black/40 hover:bg-purple-900/20 cursor-pointer border border-slate-800/60 transition text-xs"
                                >
                                  <div className="flex items-center space-x-2 min-w-0">
                                    <span className="text-slate-400 font-mono text-[10px]">
                                      {item.player.playerRole === 'BATTER' ? 'BAT' :
                                       item.player.playerRole === 'BOWLER' ? 'BWL' :
                                       item.player.playerRole === 'ALL_ROUNDER' ? 'AR' : 'WK'}
                                    </span>
                                    <span className="text-slate-200 font-medium truncate">{item.player.fullName}</span>
                                    {(item.isCaptain || item.captain) && <Crown className="w-3 h-3 text-amber-400 shrink-0" />}
                                    {(item.isViceCaptain || item.viceCaptain) && <Zap className="w-3 h-3 text-purple-400 shrink-0" />}
                                  </div>
                                  <span className="font-mono text-amber-400 text-xs font-bold shrink-0">
                                    ₹{item.purchasePriceCr}
                                  </span>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* CAPTAIN & VICE-CAPTAIN SELECTION MODAL */}
      {/* ======================================================== */}
      {showCaptainModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="bg-[#121829] border border-slate-700/80 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative">
            <div className="flex items-center space-x-3 mb-6">
              <div className="p-2.5 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400">
                <Crown className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-black text-white">Nominate Captain & Vice-Captain</h3>
                <p className="text-xs text-slate-400">
                  Select your leadership duo from your purchased squad.
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveCaptainAndVC} className="space-y-5">
              {/* Captain Dropdown */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Crown className="w-4 h-4" />
                  <span>Captain (2x Points Multiplier)</span>
                </label>
                <select
                  value={selectedCaptainId}
                  onChange={(e) => setSelectedCaptainId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                  required
                >
                  <option value="">-- Choose Captain --</option>
                  {(mySquad.players || []).map((item) => (
                    <option
                      key={`cap-${item.player.id}`}
                      value={item.player.id}
                      disabled={item.player.id === selectedVcId}
                    >
                      {item.player.fullName} ({item.player.playerRole} • {item.player.iplTeam}) - ₹{item.purchasePriceCr} Cr
                    </option>
                  ))}
                </select>
              </div>

              {/* Vice-Captain Dropdown */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-purple-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Zap className="w-4 h-4" />
                  <span>Vice-Captain (1.5x Points Multiplier)</span>
                </label>
                <select
                  value={selectedVcId}
                  onChange={(e) => setSelectedVcId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500"
                  required
                >
                  <option value="">-- Choose Vice-Captain --</option>
                  {(mySquad.players || []).map((item) => (
                    <option
                      key={`vc-${item.player.id}`}
                      value={item.player.id}
                      disabled={item.player.id === selectedCaptainId}
                    >
                      {item.player.fullName} ({item.player.playerRole} • {item.player.iplTeam}) - ₹{item.purchasePriceCr} Cr
                    </option>
                  ))}
                </select>
              </div>

              {selectedCaptainId && selectedCaptainId === selectedVcId && (
                <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-xl p-3 flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Captain and Vice-Captain cannot be the same player!</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCaptainModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCaptain || !selectedCaptainId || !selectedVcId || selectedCaptainId === selectedVcId}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-purple-600 hover:from-amber-400 hover:to-purple-500 text-white font-bold text-xs shadow-lg shadow-purple-600/30 transition disabled:opacity-50"
                >
                  {savingCaptain ? 'Saving...' : 'Confirm Leadership'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Player Detail Modal */}
      {modalPlayer && (
        <PlayerDetailModal
          player={modalPlayer}
          onClose={() => setModalPlayer(null)}
          onNominateSuccess={() => {}}
        />
      )}
    </div>
  );
};
