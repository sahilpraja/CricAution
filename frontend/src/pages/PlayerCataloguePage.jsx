import React, { useState, useEffect } from 'react';
import { playerAPI } from '../api/client';
import { PlayerDetailModal } from '../components/PlayerDetailModal';
import { Search, Filter, Globe, Sparkles, RefreshCw, ChevronLeft, ChevronRight, Upload, Shield } from 'lucide-react';

export const PlayerCataloguePage = () => {
  const [players, setPlayers] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState('ALL');
  const [selectedTeam, setSelectedTeam] = useState('ALL');
  const [selectedCountry, setSelectedCountry] = useState('ALL');
  const [isOverseas, setIsOverseas] = useState(null);
  const [sortBy, setSortBy] = useState('basePriceCr');
  const [sortDir, setSortDir] = useState('desc');

  // Filter options from backend
  const [options, setOptions] = useState({ roles: [], iplTeams: [], countries: [] });

  // Selected player for detail modal
  const [selectedPlayer, setSelectedPlayer] = useState(null);

  const roles = [
    { key: 'ALL', label: 'All Roles' },
    { key: 'BATTER', label: 'Batters' },
    { key: 'ALL_ROUNDER', label: 'All-Rounders' },
    { key: 'BOWLER', label: 'Bowlers' },
    { key: 'WICKET_KEEPER', label: 'Wicket-Keepers' },
  ];

  const fetchOptions = async () => {
    try {
      const res = await playerAPI.getFilterOptions();
      if (res.success && res.data) {
        setOptions(res.data);
      }
    } catch (err) {
      console.error('Failed to load filter options', err);
    }
  };

  const fetchPlayers = async () => {
    setLoading(true);
    try {
      const params = {
        page,
        size: 16,
        sortBy,
        sortDir,
      };
      if (searchQuery.trim()) params.query = searchQuery.trim();
      if (selectedRole !== 'ALL') params.role = selectedRole;
      if (selectedTeam !== 'ALL') params.iplTeam = selectedTeam;
      if (selectedCountry !== 'ALL') params.country = selectedCountry;
      if (isOverseas !== null) params.isOverseas = isOverseas;

      const res = await playerAPI.getPlayers(params);
      if (res.success && res.data) {
        setPlayers(res.data.content || []);
        setTotalPages(res.data.totalPages || 1);
        setTotalElements(res.data.totalElements || 0);
      }
    } catch (err) {
      console.error('Failed to load players', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOptions();
  }, []);

  useEffect(() => {
    fetchPlayers();
  }, [page, selectedRole, selectedTeam, selectedCountry, isOverseas, sortBy, sortDir]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(0);
    fetchPlayers();
  };

  const handleSeed = async () => {
    setLoading(true);
    try {
      await playerAPI.seedPlayers();
      await fetchOptions();
      setPage(0);
      await fetchPlayers();
    } catch (err) {
      console.error('Failed to seed players', err);
    } finally {
      setLoading(false);
    }
  };

  const getRoleBadge = (role) => {
    switch (role) {
      case 'BATTER':
        return { label: 'Batter', bg: 'bg-blue-950/80', text: 'text-blue-300', border: 'border-blue-700/60' };
      case 'BOWLER':
        return { label: 'Bowler', bg: 'bg-emerald-950/80', text: 'text-emerald-300', border: 'border-emerald-700/60' };
      case 'ALL_ROUNDER':
        return { label: 'All-Rounder', bg: 'bg-purple-950/80', text: 'text-purple-300', border: 'border-purple-700/60' };
      case 'WICKET_KEEPER':
        return { label: 'Wicket-Keeper', bg: 'bg-amber-950/80', text: 'text-amber-300', border: 'border-amber-700/60' };
      default:
        return { label: role, bg: 'bg-slate-900', text: 'text-slate-300', border: 'border-slate-800' };
    }
  };

  return (
    <div className="min-h-[calc(100vh-73px)] bg-[#0a0e1a] text-slate-100 p-6 md:p-10">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header with Title and Action Buttons */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
                IPL Player Catalogue
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-purple-950 border border-purple-800/60 text-purple-300 text-xs font-mono font-bold">
                {totalElements} Players
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Official player database for the upcoming live auction and fantasy point scoring
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={handleSeed}
              disabled={loading}
              className="flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs shadow-md shadow-purple-600/30 transition disabled:opacity-50"
              title="Ensure all 43 IPL players are populated"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Seed IPL Stars</span>
            </button>
            <button
              onClick={() => {
                setPage(0);
                fetchPlayers();
              }}
              disabled={loading}
              className="p-2 text-slate-400 hover:text-white bg-slate-900 border border-slate-800 rounded-xl transition"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-purple-400' : ''}`} />
            </button>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="bg-[#121829] border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
          {/* Top Bar: Search and Dropdowns */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            {/* Search Input */}
            <form onSubmit={handleSearchSubmit} className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search player name or country..."
                className="w-full pl-10 pr-20 py-2 bg-slate-900/90 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1.5 px-3 py-1 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-semibold transition"
              >
                Search
              </button>
            </form>

            {/* IPL Franchise Filter */}
            <div className="md:col-span-2">
              <select
                value={selectedTeam}
                onChange={(e) => {
                  setSelectedTeam(e.target.value);
                  setPage(0);
                }}
                className="w-full px-3 py-2 bg-slate-900/90 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-purple-500 transition font-mono"
              >
                <option value="ALL">All IPL Teams</option>
                {options.iplTeams.map((team) => (
                  <option key={team} value={team}>
                    {team}
                  </option>
                ))}
              </select>
            </div>

            {/* Country Filter */}
            <div className="md:col-span-2">
              <select
                value={selectedCountry}
                onChange={(e) => {
                  setSelectedCountry(e.target.value);
                  setPage(0);
                }}
                className="w-full px-3 py-2 bg-slate-900/90 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-purple-500 transition"
              >
                <option value="ALL">All Countries</option>
                {options.countries.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort Dropdown */}
            <div className="md:col-span-3">
              <select
                value={`${sortBy}-${sortDir}`}
                onChange={(e) => {
                  const [by, dir] = e.target.value.split('-');
                  setSortBy(by);
                  setSortDir(dir);
                  setPage(0);
                }}
                className="w-full px-3 py-2 bg-slate-900/90 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-purple-500 transition font-medium"
              >
                <option value="basePriceCr-desc">Base Price: High to Low</option>
                <option value="basePriceCr-asc">Base Price: Low to High</option>
                <option value="fullName-asc">Player Name: A to Z</option>
              </select>
            </div>
          </div>

          {/* Role Filter Chips */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-1 pt-1 border-t border-slate-800/80">
            {roles.map((r) => (
              <button
                key={r.key}
                onClick={() => {
                  setSelectedRole(r.key);
                  setPage(0);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${selectedRole === r.key ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30' : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'}`}
              >
                {r.label}
              </button>
            ))}

            <div className="h-5 w-[1px] bg-slate-800 mx-2 shrink-0"></div>

            <button
              onClick={() => {
                setIsOverseas(isOverseas === true ? null : true);
                setPage(0);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${isOverseas === true ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30' : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'}`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Overseas Only</span>
            </button>
          </div>
        </div>

        {/* Players Grid */}
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center space-y-3">
            <div className="w-10 h-10 border-3 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-sm text-slate-400">Loading IPL player catalogue...</p>
          </div>
        ) : players.length === 0 ? (
          <div className="py-16 text-center bg-[#121829] border border-slate-800 rounded-2xl p-8 space-y-4">
            <p className="text-slate-400 text-sm">No players match the chosen filters.</p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedRole('ALL');
                setSelectedTeam('ALL');
                setSelectedCountry('ALL');
                setIsOverseas(null);
                setPage(0);
              }}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold transition"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {players.map((player) => {
              const badge = getRoleBadge(player.playerRole);
              return (
                <div
                  key={player.id}
                  onClick={() => setSelectedPlayer(player)}
                  className="bg-[#121829] border border-slate-800 hover:border-purple-500/60 rounded-2xl p-4 shadow-lg hover:shadow-2xl transition cursor-pointer group flex flex-col justify-between"
                >
                  <div>
                    {/* Top Badges */}
                    <div className="flex items-center justify-between mb-3">
                      <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${badge.bg} ${badge.text} ${badge.border}`}>
                        {badge.label}
                      </span>
                      <div className="flex items-center space-x-1.5">
                        {player.isOverseas && (
                          <span className="p-1 rounded bg-rose-950/80 border border-rose-800/60 text-rose-300" title="Overseas Player">
                            <Globe className="w-3 h-3" />
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[11px] font-mono font-bold text-amber-400">
                          {player.iplTeam || 'Free'}
                        </span>
                      </div>
                    </div>

                    {/* Photo & Name */}
                    <div className="flex items-center space-x-3 mb-3">
                      <div className="w-12 h-12 rounded-xl bg-slate-900 border border-purple-500/30 p-1 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <img
                          src={player.imageUrl}
                          alt={player.fullName}
                          className="w-full h-full rounded-lg object-cover"
                        />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-white text-sm leading-snug group-hover:text-purple-300 transition">
                          {player.fullName}
                        </h3>
                        <p className="text-[11px] text-slate-400 mt-0.5">{player.country}</p>
                      </div>
                    </div>

                    {/* Skill Tags */}
                    <div className="text-[11px] text-slate-400 space-y-1 mb-4 bg-slate-900/60 p-2.5 rounded-xl border border-slate-800/80">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Bat:</span>
                        <span className="font-medium text-slate-300 truncate max-w-[120px]">{player.battingStyle || 'Right-hand'}</span>
                      </div>
                      {player.bowlingStyle && (
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">Bowl:</span>
                          <span className="font-medium text-slate-300 truncate max-w-[120px]">{player.bowlingStyle}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Footer: Base Price & Action */}
                  <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-semibold text-slate-500 block">Base Price</span>
                      <span className="text-sm font-black text-amber-400 font-mono">₹{player.basePriceCr} Cr</span>
                    </div>
                    <span className="text-xs text-purple-400 font-semibold group-hover:underline">
                      View Profile →
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-4 border-t border-slate-800/80 text-xs text-slate-400">
            <span>
              Showing Page <strong className="text-white">{page + 1}</strong> of <strong className="text-white">{totalPages}</strong>
            </span>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0 || loading}
                className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-40 transition"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1 || loading}
                className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-40 transition"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Player Detail Modal */}
        {selectedPlayer && (
          <PlayerDetailModal
            player={selectedPlayer}
            onClose={() => setSelectedPlayer(null)}
          />
        )}
      </div>
    </div>
  );
};
