import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Trophy,
  Crown,
  Medal,
  AlertTriangle,
  Flame,
  UtensilsCrossed,
  Sparkles,
  TrendingUp,
  Info,
  Calendar,
  Shield,
  Zap,
  Users,
  BookOpen,
  X,
  Target,
  Activity,
  Award,
  Radio,
  Swords,
  ChevronRight,
  Vote,
  BarChart3,
} from 'lucide-react';
import { leaderboardAPI, scoringAPI } from '../api/client';
import { useLeaderboardSocket } from '../hooks/useLeaderboardSocket';

export const LeaderboardPage = () => {
  const { leagueId } = useParams();

  const [leaderboard, setLeaderboard] = useState(null);
  const [seasonStats, setSeasonStats] = useState(null);
  const [scoringRules, setScoringRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [activeTab, setActiveTab] = useState('standings'); // 'standings' | 'awards' | 'analytics' | 'headtohead'
  const [error, setError] = useState('');
  const [lastSyncTime, setLastSyncTime] = useState(new Date());

  const handleSocketUpdate = useCallback((newLeaderboard) => {
    if (newLeaderboard && newLeaderboard.standings) {
      setLeaderboard(newLeaderboard);
      setLastSyncTime(new Date());
      // Refresh season stats as well
      loadSeasonStats();
    }
  }, [leagueId]);

  const { connected: isSocketConnected } = useLeaderboardSocket(leagueId, handleSocketUpdate);

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const [lbRes, rulesRes, statsRes] = await Promise.all([
        leaderboardAPI.getLeaderboard(leagueId),
        scoringAPI.getRules(),
        leaderboardAPI.getSeasonStats(leagueId).catch(() => null),
      ]);

      if (lbRes?.success) setLeaderboard(lbRes.data);
      if (rulesRes?.success) setScoringRules(rulesRes.data || []);
      if (statsRes?.success) setSeasonStats(statsRes.data);
      setLastSyncTime(new Date());
    } catch (err) {
      console.error('Failed to load leaderboard:', err);
      setError(err?.response?.data?.message || 'Failed to load leaderboard data');
    } finally {
      setLoading(false);
    }
  };

  const loadSeasonStats = async () => {
    try {
      const statsRes = await leaderboardAPI.getSeasonStats(leagueId);
      if (statsRes?.success) {
        setSeasonStats(statsRes.data);
      }
    } catch (err) {
      console.error('Failed to refresh season stats:', err);
    }
  };

  useEffect(() => {
    if (leagueId) {
      loadData();
    }
  }, [leagueId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0e1a] flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-400 text-sm font-medium">Calculating League Standings & Treat Tracker...</p>
        </div>
      </div>
    );
  }

  if (error || !leaderboard) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <div className="bg-[#121829] border border-red-500/30 rounded-2xl p-8 max-w-md mx-auto">
          <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Leaderboard Error</h2>
          <p className="text-sm text-slate-400 mb-6">{error || 'Could not load standings.'}</p>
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

  const standings = leaderboard.standings || [];
  const treatTracker = leaderboard.treatTracker;
  const leader = standings.length > 0 ? standings[0] : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      {/* Top Header & Navigation Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs text-slate-400 mb-1">
            <Link to="/dashboard" className="hover:text-purple-400 transition">Dashboard</Link>
            <span>/</span>
            <span className="text-slate-200">{leaderboard.leagueName}</span>
            <span>/</span>
            <span className="text-amber-400 font-semibold">Championship Standings</span>
          </div>
          <div className="flex items-center space-x-3">
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
              <Trophy className="w-8 h-8 text-amber-400" />
              <span>CricAuction Championship Leaderboard</span>
            </h1>

            {/* Real-time sync badge */}
            <span className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide uppercase border ${
              isSocketConnected 
                ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-400' 
                : 'bg-amber-950/70 border-amber-500/40 text-amber-400'
            }`}>
              <span className={`w-2 h-2 rounded-full ${isSocketConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`}></span>
              <span>{isSocketConnected ? 'Live STOMP Sync' : 'Polled Sync'}</span>
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Season {leaderboard.season} • CricAuction League • Real-Time Scoring &amp; Treat Tracker
          </p>
        </div>

        <div className="flex items-center space-x-3 shrink-0 self-start sm:self-auto">
          <button
            onClick={() => setShowRulesModal(true)}
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs flex items-center space-x-2 transition"
          >
            <BookOpen className="w-4 h-4 text-purple-400" />
            <span>Rulebook</span>
          </button>
          <Link
            to={`/league/${leagueId}/treat-tracker`}
            className="px-4 py-2.5 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-700/60 text-rose-300 font-bold text-xs transition flex items-center space-x-2"
          >
            <Vote className="w-4 h-4 text-rose-400" />
            <span>Treat Poll</span>
          </Link>
          <Link
            to={`/league/${leagueId}/matches`}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-purple-600/30 transition flex items-center space-x-2"
          >
            <Calendar className="w-4 h-4 text-purple-300" />
            <span>Match Centre →</span>
          </Link>
        </div>
      </div>

      {/* TREAT TRACKER BANNER (4th Place Friend Warning) */}
      {treatTracker && (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-rose-950/80 via-[#181124] to-amber-950/40 border-2 border-rose-500/50 p-6 shadow-2xl animate-fade-in">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 rounded-2xl bg-rose-900/60 border border-rose-500/80 flex items-center justify-center text-rose-300 shrink-0 shadow-lg shadow-rose-600/30">
                <UtensilsCrossed className="w-8 h-8" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-500 text-white font-black text-[10px] uppercase tracking-wider flex items-center gap-1 shadow">
                    <Flame className="w-3 h-3 fill-white" /> Treat Tracker Alert
                  </span>
                  <span className="text-xs text-rose-300 font-bold">
                    Rank #4 Penalty
                  </span>
                </div>
                <h3 className="text-xl font-black text-white mt-1">
                  {treatTracker.ownerName} ({treatTracker.franchiseName}) is on the hook!
                </h3>
                <p className="text-xs text-slate-300 mt-0.5 max-w-xl">
                  {treatTracker.penaltyDescription}
                </p>
              </div>
            </div>

            {/* Deficit Metric & Action */}
            <div className="flex items-center space-x-4">
              <div className="bg-black/50 border border-rose-500/30 rounded-2xl p-4 flex flex-col items-center md:items-end space-y-0.5 shrink-0">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Deficit to 3rd Place</span>
                <p className="text-2xl font-black font-mono text-rose-400">
                  {treatTracker.pointsDeficitToThird} <span className="text-xs font-sans text-slate-400">pts</span>
                </p>
                <span className="text-[10px] text-slate-400">Gap to escape last rank</span>
              </div>
              <Link
                to={`/league/${leagueId}/treat-tracker`}
                className="px-4 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs transition shadow-lg shadow-rose-600/30 flex items-center space-x-2 shrink-0"
              >
                <UtensilsCrossed className="w-4 h-4" />
                <span>Vote Venue →</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* PHASE 9 TAB NAVIGATION */}
      <div className="flex items-center space-x-2 border-b border-slate-800 pb-3 overflow-x-auto">
        <button
          onClick={() => setActiveTab('standings')}
          className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl text-xs font-black transition uppercase tracking-wider shrink-0 ${
            activeTab === 'standings'
              ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Trophy className="w-4 h-4" />
          <span>Standings & Podium</span>
        </button>

        <button
          onClick={() => setActiveTab('awards')}
          className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl text-xs font-black transition uppercase tracking-wider shrink-0 ${
            activeTab === 'awards'
              ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Season Awards & Caps</span>
        </button>

        <button
          onClick={() => setActiveTab('analytics')}
          className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl text-xs font-black transition uppercase tracking-wider shrink-0 ${
            activeTab === 'analytics'
              ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Franchise Analytics & Form</span>
        </button>

        <button
          onClick={() => setActiveTab('headtohead')}
          className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl text-xs font-black transition uppercase tracking-wider shrink-0 ${
            activeTab === 'headtohead'
              ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Swords className="w-4 h-4" />
          <span>Head-to-Head & Threat Gauge</span>
        </button>
      </div>

      {/* TAB 1: STANDINGS & PODIUM */}
      {activeTab === 'standings' && (
        <div className="space-y-8 animate-fade-in">
          {/* PODIUM CARDS (Top 3 Franchises) */}
          {standings.length >= 2 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              {/* 2nd Place */}
              {standings[1] && (
                <div className="rounded-3xl bg-[#121829] border border-slate-700/60 p-6 flex flex-col justify-between shadow-xl relative order-2 md:order-1 hover:border-slate-500 transition">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="w-10 h-10 rounded-2xl bg-slate-800 border border-slate-600 flex items-center justify-center text-slate-300 font-black text-sm shadow">
                        #2
                      </span>
                      <span className="px-2.5 py-0.5 rounded-lg bg-slate-700/60 text-slate-300 text-xs font-bold font-mono">
                        {standings[1].franchise.shortCode}
                      </span>
                    </div>

                    <div className="text-center my-3">
                      <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-700 p-2 mx-auto mb-2 flex items-center justify-center">
                        <img src={standings[1].franchise.logoUrl} alt={standings[1].franchise.name} className="w-full h-full object-contain" />
                      </div>
                      <h4 className="text-lg font-black text-white">{standings[1].franchise.name}</h4>
                      <p className="text-xs text-slate-400">{standings[1].franchise.ownerName}</p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-800 text-center">
                    <span className="text-2xl font-black font-mono text-slate-200">
                      {standings[1].totalPoints} <span className="text-xs font-normal text-slate-400">pts</span>
                    </span>
                    <span className="text-[10px] text-slate-500 block mt-0.5">
                      Avg {standings[1].averagePointsPerMatch} pts/match
                    </span>
                  </div>
                </div>
              )}

              {/* 1st Place - LEADER PODIUM */}
              {standings[0] && (
                <div className="rounded-3xl bg-gradient-to-b from-amber-500/20 via-[#121829] to-[#121829] border-2 border-amber-500 p-6 flex flex-col justify-between shadow-2xl relative order-1 md:order-2 md:-translate-y-3 ring-4 ring-amber-500/20">
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-amber-400 to-amber-600 text-black font-black text-xs uppercase tracking-wider flex items-center gap-1 shadow-lg">
                    <Crown className="w-3.5 h-3.5 fill-black" /> Tournament Leader
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-4 mt-2">
                      <span className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500 flex items-center justify-center text-amber-400 font-black text-base shadow">
                        #1
                      </span>
                      <span className="px-3 py-1 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold font-mono">
                        {standings[0].franchise.shortCode}
                      </span>
                    </div>

                    <div className="text-center my-3">
                      <div className="w-20 h-20 rounded-2xl bg-slate-900 border-2 border-amber-400 p-2 mx-auto mb-2 flex items-center justify-center shadow-lg shadow-amber-500/20">
                        <img src={standings[0].franchise.logoUrl} alt={standings[0].franchise.name} className="w-full h-full object-contain" />
                      </div>
                      <h4 className="text-xl font-black text-white">{standings[0].franchise.name}</h4>
                      <p className="text-xs text-amber-300 font-semibold">{standings[0].franchise.ownerName}</p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-amber-500/30 text-center">
                    <span className="text-3xl font-black font-mono text-amber-400">
                      {standings[0].totalPoints} <span className="text-sm font-normal text-slate-400">pts</span>
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5 font-semibold">
                      {standings[0].matchesPlayed} Matches • Avg {standings[0].averagePointsPerMatch} pts/match
                    </span>
                  </div>
                </div>
              )}

              {/* 3rd Place */}
              {standings[2] && (
                <div className="rounded-3xl bg-[#121829] border border-slate-800 p-6 flex flex-col justify-between shadow-xl relative order-3 hover:border-amber-700/50 transition">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="w-10 h-10 rounded-2xl bg-amber-950/60 border border-amber-700/60 flex items-center justify-center text-amber-400 font-black text-sm shadow">
                        #3
                      </span>
                      <span className="px-2.5 py-0.5 rounded-lg bg-amber-900/40 text-amber-300 text-xs font-bold font-mono">
                        {standings[2].franchise.shortCode}
                      </span>
                    </div>

                    <div className="text-center my-3">
                      <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-700 p-2 mx-auto mb-2 flex items-center justify-center">
                        <img src={standings[2].franchise.logoUrl} alt={standings[2].franchise.name} className="w-full h-full object-contain" />
                      </div>
                      <h4 className="text-lg font-black text-white">{standings[2].franchise.name}</h4>
                      <p className="text-xs text-slate-400">{standings[2].franchise.ownerName}</p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-800 text-center">
                    <span className="text-2xl font-black font-mono text-amber-200">
                      {standings[2].totalPoints} <span className="text-xs font-normal text-slate-400">pts</span>
                    </span>
                    <span className="text-[10px] text-slate-500 block mt-0.5">
                      Avg {standings[2].averagePointsPerMatch} pts/match
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* FULL LEADERBOARD TABLE */}
          <div className="bg-[#121829] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h3 className="text-lg font-black text-white">Full League Standings</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Ranked strictly by cumulative fantasy performance points.
                </p>
              </div>
              <span className="text-xs text-purple-400 font-mono font-bold bg-purple-500/10 px-3 py-1 rounded-full border border-purple-500/30">
                4 Franchises Active
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                    <th className="pb-3 pl-3">Rank</th>
                    <th className="pb-3">Franchise & Owner</th>
                    <th className="pb-3 text-center">Matches</th>
                    <th className="pb-3 text-center">Avg Pts / Match</th>
                    <th className="pb-3 text-center">Last Match</th>
                    <th className="pb-3 text-center">Top Scorer</th>
                    <th className="pb-3 text-right pr-4">Total Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {standings.map((entry) => {
                    const isFirst = entry.rank === 1;
                    const isLast = entry.isLastPlace;

                    return (
                      <tr
                        key={entry.franchise.id}
                        className={`hover:bg-slate-900/50 transition ${
                          isFirst ? 'bg-amber-500/5' : isLast ? 'bg-rose-500/5' : ''
                        }`}
                      >
                        {/* Rank */}
                        <td className="py-4 pl-3 font-mono font-black text-sm">
                          {isFirst ? (
                            <span className="w-8 h-8 rounded-xl bg-amber-500 text-black flex items-center justify-center shadow">
                              1
                            </span>
                          ) : isLast ? (
                            <span className="w-8 h-8 rounded-xl bg-rose-500 text-white flex items-center justify-center shadow" title="4th Place / Must Treat">
                              {entry.rank}
                            </span>
                          ) : (
                            <span className="w-8 h-8 rounded-xl bg-slate-800 text-slate-300 flex items-center justify-center">
                              {entry.rank}
                            </span>
                          )}
                        </td>

                        {/* Franchise & Owner */}
                        <td className="py-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 p-1.5 flex items-center justify-center shrink-0">
                              <img
                                src={entry.franchise.logoUrl}
                                alt={entry.franchise.name}
                                className="w-full h-full object-contain rounded-lg"
                              />
                            </div>
                            <div>
                              <div className="flex items-center space-x-2">
                                <span className="font-extrabold text-white text-sm">
                                  {entry.franchise.name}
                                </span>
                                <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
                                  {entry.franchise.shortCode}
                                </span>
                                {isLast && (
                                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40">
                                    Treat Warning
                                  </span>
                                )}
                              </div>
                              <span className="text-xs text-slate-400 block mt-0.5">
                                {entry.franchise.ownerName}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Matches */}
                        <td className="py-4 text-center font-mono text-slate-300 font-bold">
                          {entry.matchesPlayed}
                        </td>

                        {/* Avg Points */}
                        <td className="py-4 text-center font-mono text-slate-200">
                          {entry.averagePointsPerMatch}
                        </td>

                        {/* Last Match */}
                        <td className="py-4 text-center font-mono">
                          {entry.lastMatchPoints > 0 ? (
                            <span className="text-emerald-400 font-bold">+{entry.lastMatchPoints}</span>
                          ) : (
                            <span className="text-slate-500">-</span>
                          )}
                        </td>

                        {/* Top Scorer */}
                        <td className="py-4 text-center">
                          {entry.topScorer ? (
                            <div>
                              <span className="font-bold text-slate-200 block text-xs">
                                {entry.topScorer.fullName}
                              </span>
                              <span className="text-[10px] text-amber-400 font-mono">
                                {entry.topScorerPoints} pts
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-600">-</span>
                          )}
                        </td>

                        {/* Total Points */}
                        <td className="py-4 text-right pr-4">
                          <span className={`text-base font-black font-mono ${isFirst ? 'text-amber-400' : 'text-white'}`}>
                            {entry.totalPoints} <span className="text-xs font-normal text-slate-400">pts</span>
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SEASON AWARDS & CAPS */}
      {activeTab === 'awards' && seasonStats && (
        <div className="space-y-6 animate-fade-in">
          {/* Top Awards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* MVP Golden Trophy */}
            <div className="rounded-3xl bg-gradient-to-b from-amber-950/40 to-[#121829] border-2 border-amber-500/60 p-6 flex flex-col justify-between shadow-xl relative overflow-hidden">
              <div className="absolute -top-6 -right-6 w-24 h-24 bg-amber-500/10 rounded-full blur-xl pointer-events-none"></div>
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/40">
                    <Crown className="w-6 h-6" />
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-black font-black text-[10px] uppercase tracking-wider">
                    MVP Award
                  </span>
                </div>

                <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider block">Most Valuable Star</span>
                {seasonStats.mvpPlayer ? (
                  <div className="mt-2">
                    <h4 className="text-xl font-black text-white">{seasonStats.mvpPlayer.player.fullName}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {seasonStats.mvpPlayer.franchiseName} ({seasonStats.mvpPlayer.franchiseShortCode})
                    </p>
                    <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
                      <span className="text-xs text-slate-400">Fantasy Points</span>
                      <span className="text-2xl font-black font-mono text-amber-400">
                        {seasonStats.mvpPlayer.totalPoints}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 mt-4">Simulate matches to crown the MVP</p>
                )}
              </div>
            </div>

            {/* Orange Cap */}
            <div className="rounded-3xl bg-gradient-to-b from-orange-950/40 to-[#121829] border-2 border-orange-500/60 p-6 flex flex-col justify-between shadow-xl relative overflow-hidden">
              <div className="absolute -top-6 -right-6 w-24 h-24 bg-orange-500/10 rounded-full blur-xl pointer-events-none"></div>
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2.5 rounded-xl bg-orange-500/20 text-orange-400 border border-orange-500/40">
                    <Award className="w-6 h-6" />
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-orange-500 text-black font-black text-[10px] uppercase tracking-wider">
                    Orange Cap
                  </span>
                </div>

                <span className="text-[11px] font-bold text-orange-400 uppercase tracking-wider block">Leading Run Scorer</span>
                {seasonStats.orangeCap ? (
                  <div className="mt-2">
                    <h4 className="text-xl font-black text-white">{seasonStats.orangeCap.player.fullName}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {seasonStats.orangeCap.franchiseName} ({seasonStats.orangeCap.franchiseShortCode})
                    </p>
                    <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
                      <span className="text-xs text-slate-400">Total Runs (SR: {seasonStats.orangeCap.strikeRate})</span>
                      <span className="text-2xl font-black font-mono text-orange-400">
                        {seasonStats.orangeCap.totalRuns}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 mt-4">No runs scored yet</p>
                )}
              </div>
            </div>

            {/* Purple Cap */}
            <div className="rounded-3xl bg-gradient-to-b from-purple-950/40 to-[#121829] border-2 border-purple-500/60 p-6 flex flex-col justify-between shadow-xl relative overflow-hidden">
              <div className="absolute -top-6 -right-6 w-24 h-24 bg-purple-500/10 rounded-full blur-xl pointer-events-none"></div>
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/40">
                    <Target className="w-6 h-6" />
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-purple-500 text-white font-black text-[10px] uppercase tracking-wider">
                    Purple Cap
                  </span>
                </div>

                <span className="text-[11px] font-bold text-purple-400 uppercase tracking-wider block">Leading Wicket Taker</span>
                {seasonStats.purpleCap ? (
                  <div className="mt-2">
                    <h4 className="text-xl font-black text-white">{seasonStats.purpleCap.player.fullName}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {seasonStats.purpleCap.franchiseName} ({seasonStats.purpleCap.franchiseShortCode})
                    </p>
                    <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
                      <span className="text-xs text-slate-400">Total Wickets (Econ: {seasonStats.purpleCap.economyRate})</span>
                      <span className="text-2xl font-black font-mono text-purple-400">
                        {seasonStats.purpleCap.totalWickets}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 mt-4">No wickets taken yet</p>
                )}
              </div>
            </div>

            {/* Maximum Sixes Award */}
            <div className="rounded-3xl bg-gradient-to-b from-indigo-950/40 to-[#121829] border-2 border-indigo-500/60 p-6 flex flex-col justify-between shadow-xl relative overflow-hidden">
              <div className="absolute -top-6 -right-6 w-24 h-24 bg-indigo-500/10 rounded-full blur-xl pointer-events-none"></div>
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2.5 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/40">
                    <Flame className="w-6 h-6" />
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-500 text-white font-black text-[10px] uppercase tracking-wider">
                    Super Striker
                  </span>
                </div>

                <span className="text-[11px] font-bold text-indigo-400 uppercase tracking-wider block">Maximum Sixes Award</span>
                {seasonStats.maxSixes ? (
                  <div className="mt-2">
                    <h4 className="text-xl font-black text-white">{seasonStats.maxSixes.player.fullName}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {seasonStats.maxSixes.franchiseName} ({seasonStats.maxSixes.franchiseShortCode})
                    </p>
                    <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
                      <span className="text-xs text-slate-400">Huge Sixes Hit</span>
                      <span className="text-2xl font-black font-mono text-indigo-400">
                        {seasonStats.maxSixes.totalSixes} <span className="text-xs text-slate-400">sixes</span>
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 mt-4">No sixes logged yet</p>
                )}
              </div>
            </div>
          </div>

          {/* Notable Single Match Hauls */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {seasonStats.bestFranchiseMatch && (
              <div className="rounded-3xl bg-[#121829] border border-slate-800 p-6">
                <div className="flex items-center space-x-3 mb-3">
                  <Trophy className="w-5 h-5 text-amber-400" />
                  <h4 className="text-sm font-bold uppercase tracking-wider text-slate-200">
                    Highest Team Match Total
                  </h4>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-black text-white">{seasonStats.bestFranchiseMatch.franchiseName}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Match #{seasonStats.bestFranchiseMatch.matchNumber} ({seasonStats.bestFranchiseMatch.vsTeams})
                    </p>
                  </div>
                  <span className="text-3xl font-black font-mono text-amber-400">
                    {seasonStats.bestFranchiseMatch.points} <span className="text-xs text-slate-400">pts</span>
                  </span>
                </div>
              </div>
            )}

            {seasonStats.bestPlayerMatch && (
              <div className="rounded-3xl bg-[#121829] border border-slate-800 p-6">
                <div className="flex items-center space-x-3 mb-3">
                  <Sparkles className="w-5 h-5 text-purple-400" />
                  <h4 className="text-sm font-bold uppercase tracking-wider text-slate-200">
                    Highest Player Single Match Haul
                  </h4>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-black text-white">{seasonStats.bestPlayerMatch.playerName}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {seasonStats.bestPlayerMatch.franchiseName} • Match #{seasonStats.bestPlayerMatch.matchNumber} ({seasonStats.bestPlayerMatch.details})
                    </p>
                  </div>
                  <span className="text-3xl font-black font-mono text-purple-400">
                    {seasonStats.bestPlayerMatch.points} <span className="text-xs text-slate-400">pts</span>
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: FRANCHISE ANALYTICS & FORM */}
      {activeTab === 'analytics' && seasonStats && (
        <div className="space-y-6 animate-fade-in">
          {/* League Milestone Counters */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-[#121829] border border-slate-800 p-4 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-400">Total League Runs</span>
              <p className="text-2xl font-black font-mono text-white mt-1">{seasonStats.totalLeagueRuns || 0}</p>
            </div>
            <div className="rounded-2xl bg-[#121829] border border-slate-800 p-4 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-400">Total League Wickets</span>
              <p className="text-2xl font-black font-mono text-purple-400 mt-1">{seasonStats.totalLeagueWickets || 0}</p>
            </div>
            <div className="rounded-2xl bg-[#121829] border border-slate-800 p-4 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-400">Total League Sixes</span>
              <p className="text-2xl font-black font-mono text-amber-400 mt-1">{seasonStats.totalLeagueSixes || 0}</p>
            </div>
            <div className="rounded-2xl bg-[#121829] border border-slate-800 p-4 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-400">Total Fantasy Points</span>
              <p className="text-2xl font-black font-mono text-emerald-400 mt-1">{seasonStats.totalLeagueFantasyPoints || 0}</p>
            </div>
          </div>

          {/* Franchise Detailed Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {seasonStats.franchiseStats?.map((f) => (
              <div key={f.franchiseId} className="rounded-3xl bg-[#121829] border border-slate-800 p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div className="flex items-center space-x-3">
                    <span className="w-8 h-8 rounded-xl bg-slate-800 text-slate-200 font-mono font-black text-xs flex items-center justify-center">
                      #{f.rank}
                    </span>
                    <div>
                      <h4 className="text-base font-black text-white">{f.franchiseName}</h4>
                      <p className="text-xs text-slate-400">{f.ownerName} ({f.shortCode})</p>
                    </div>
                  </div>
                  <span className="text-xl font-black font-mono text-amber-400">
                    {f.totalPoints} <span className="text-xs text-slate-400">pts</span>
                  </span>
                </div>

                {/* Sub stats */}
                <div className="grid grid-cols-4 gap-2 text-center text-xs">
                  <div className="bg-slate-900/60 rounded-xl p-2.5 border border-slate-800">
                    <span className="text-[10px] text-slate-500 uppercase block">Runs</span>
                    <span className="font-mono font-bold text-slate-200">{f.totalRuns}</span>
                  </div>
                  <div className="bg-slate-900/60 rounded-xl p-2.5 border border-slate-800">
                    <span className="text-[10px] text-slate-500 uppercase block">Wickets</span>
                    <span className="font-mono font-bold text-purple-300">{f.totalWickets}</span>
                  </div>
                  <div className="bg-slate-900/60 rounded-xl p-2.5 border border-slate-800">
                    <span className="text-[10px] text-slate-500 uppercase block">Boundaries</span>
                    <span className="font-mono font-bold text-amber-300">{f.totalFours} 4s / {f.totalSixes} 6s</span>
                  </div>
                  <div className="bg-slate-900/60 rounded-xl p-2.5 border border-slate-800">
                    <span className="text-[10px] text-slate-500 uppercase block">Cap Pts</span>
                    <span className="font-mono font-bold text-emerald-400">{f.captainPointsContribution}</span>
                  </div>
                </div>

                {/* Form Trajectory Sparkline */}
                {f.recentMatchScores && f.recentMatchScores.length > 0 && (
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
                      Match Points Trajectory
                    </span>
                    <div className="flex items-end space-x-2 h-12 pt-2 bg-slate-950/60 rounded-xl px-3 border border-slate-900">
                      {f.recentMatchScores.map((score, idx) => (
                        <div key={idx} className="flex-1 flex flex-col items-center">
                          <div
                            style={{ height: `${Math.min(100, Math.max(15, (Number(score) / 300) * 100))}%` }}
                            className="w-full bg-gradient-to-t from-purple-600 to-amber-500 rounded-t-sm"
                            title={`Match ${idx + 1}: ${score} pts`}
                          ></div>
                          <span className="text-[8px] text-slate-500 font-mono mt-0.5">M{idx + 1}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: HEAD-TO-HEAD & THREAT GAUGE */}
      {activeTab === 'headtohead' && seasonStats && (
        <div className="space-y-6 animate-fade-in">
          {/* Treat Threat Meter */}
          <div className="rounded-3xl bg-[#121829] border border-slate-800 p-6 space-y-4">
            <div className="flex items-center space-x-3">
              <Flame className="w-5 h-5 text-rose-500" />
              <div>
                <h3 className="text-base font-black text-white">Post-Season Treat Threat Assessment</h3>
                <p className="text-xs text-slate-400">Risk classification for the last-ranked owner who must fund the party.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {seasonStats.franchiseStats?.map((f) => {
                const isCrit = f.treatThreatLevel === 'CRITICAL';
                const isHigh = f.treatThreatLevel === 'HIGH';
                const isMed = f.treatThreatLevel === 'MEDIUM';

                return (
                  <div
                    key={f.franchiseId}
                    className={`rounded-2xl p-4 border ${
                      isCrit
                        ? 'bg-rose-950/40 border-rose-500/80'
                        : isHigh
                        ? 'bg-amber-950/30 border-amber-500/60'
                        : isMed
                        ? 'bg-yellow-950/20 border-yellow-500/40'
                        : 'bg-emerald-950/20 border-emerald-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono font-bold text-xs text-slate-300">{f.shortCode}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                          isCrit
                            ? 'bg-rose-500 text-white'
                            : isHigh
                            ? 'bg-amber-500 text-black'
                            : isMed
                            ? 'bg-yellow-500 text-black'
                            : 'bg-emerald-500 text-black'
                        }`}
                      >
                        {f.treatThreatLevel}
                      </span>
                    </div>
                    <h4 className="text-sm font-black text-white">{f.franchiseName}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">{f.ownerName}</p>
                    <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                      <span className="text-slate-400">Points</span>
                      <span className="font-mono font-black text-white">{f.totalPoints}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Head-to-Head Pairings */}
          <div className="rounded-3xl bg-[#121829] border border-slate-800 p-6 space-y-4">
            <div className="flex items-center space-x-3">
              <Swords className="w-5 h-5 text-purple-400" />
              <div>
                <h3 className="text-base font-black text-white">Friend vs Friend Head-to-Head</h3>
                <p className="text-xs text-slate-400">All 6 pairings between the 4 league members.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {seasonStats.headToHead?.map((h2h, idx) => (
                <div key={idx} className="rounded-2xl bg-black/40 border border-slate-800 p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-white">{h2h.team1Name}</span>
                    <span className="text-[10px] text-slate-500 uppercase font-mono">VS</span>
                    <span className="font-extrabold text-white">{h2h.team2Name}</span>
                  </div>

                  <div className="flex items-center justify-between font-mono font-black text-sm">
                    <span className="text-amber-400">{h2h.team1Points} pts</span>
                    <span className="text-purple-400">{h2h.team2Points} pts</span>
                  </div>

                  <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Lead Advantage:</span>
                    <span className="font-bold text-emerald-400">
                      {h2h.leaderShortCode} leads by +{h2h.leadPoints} pts
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SCORING RULEBOOK MODAL */}
      {showRulesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="bg-[#121829] border border-slate-700/80 rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl relative max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/40">
                  <BookOpen className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-white">Official Fantasy Scoring Rulebook</h3>
                  <p className="text-xs text-slate-400">Applicable for CricAuction Fantasy League Season</p>
                </div>
              </div>

              <button
                onClick={() => setShowRulesModal(false)}
                className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Leadership Multipliers Highlight */}
            <div className="grid grid-cols-2 gap-3 my-4">
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 flex items-center space-x-2.5">
                <Crown className="w-5 h-5 text-amber-400 shrink-0" />
                <div>
                  <span className="text-[10px] font-bold uppercase text-amber-400 block">Captain</span>
                  <span className="text-xs font-bold text-white">2.0x Fantasy Multiplier</span>
                </div>
              </div>

              <div className="rounded-xl bg-purple-500/10 border border-purple-500/30 p-3 flex items-center space-x-2.5">
                <Zap className="w-5 h-5 text-purple-400 shrink-0" />
                <div>
                  <span className="text-[10px] font-bold uppercase text-purple-400 block">Vice-Captain</span>
                  <span className="text-xs font-bold text-white">1.5x Fantasy Multiplier</span>
                </div>
              </div>
            </div>

            {/* Rules list */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 text-xs">
              {scoringRules.map((r) => (
                <div
                  key={r.ruleCode}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-black/40 border border-slate-800/80"
                >
                  <div>
                    <span className="font-bold text-white block">{r.description}</span>
                    <span className="text-[10px] text-slate-400 uppercase font-mono">{r.category}</span>
                  </div>
                  <span className={`font-mono font-black text-xs ${r.points > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {r.points > 0 ? `+${r.points}` : r.points} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
