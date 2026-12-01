import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  Trophy,
  Play,
  RotateCcw,
  Sparkles,
  ChevronRight,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Users,
  Search,
  Filter,
  Info,
} from 'lucide-react';
import { matchAPI, leagueAPI } from '../api/client';
import { PlayerDetailModal } from '../components/PlayerDetailModal';

export const MatchCentrePage = () => {
  const { leagueId } = useParams();

  const [matches, setMatches] = useState([]);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [scorecard, setScorecard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingScorecard, setLoadingScorecard] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [scorecardFilter, setScorecardFilter] = useState('ALL'); // 'ALL' | 'BAT' | 'BOWL'
  const [modalPlayer, setModalPlayer] = useState(null);
  const [league, setLeague] = useState(null);

  const loadMatches = async () => {
    try {
      setLoading(true);
      const [matchesRes, leagueRes] = await Promise.all([
        matchAPI.getAllMatches(),
        leagueId ? leagueAPI.getLeagueDetails(leagueId) : Promise.resolve(null),
      ]);

      if (matchesRes?.success) {
        setMatches(matchesRes.data);
        if (matchesRes.data.length > 0) {
          const defaultMatch = matchesRes.data[0];
          setSelectedMatch(defaultMatch);
          loadScorecard(defaultMatch.id);
        }
      }
      if (leagueRes?.success) {
        setLeague(leagueRes.data);
      }
    } catch (err) {
      console.error('Failed to load matches:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadScorecard = async (matchId) => {
    try {
      setLoadingScorecard(true);
      const res = await matchAPI.getScorecard(matchId);
      if (res?.success) {
        setScorecard(res.data);
      }
    } catch (err) {
      console.error('Failed to load scorecard:', err);
    } finally {
      setLoadingScorecard(false);
    }
  };

  useEffect(() => {
    loadMatches();
  }, [leagueId]);

  const handleSelectMatch = (match) => {
    setSelectedMatch(match);
    loadScorecard(match.id);
  };

  const handleSimulateMatch = async (matchId) => {
    try {
      setSimulating(true);
      const res = await matchAPI.simulateMatch(matchId);
      if (res?.success) {
        setFeedbackMsg(`Match #${res.data.matchNumber} simulated! Fantasy points calculated across all franchises.`);
        setTimeout(() => setFeedbackMsg(''), 5000);
        // Refresh matches and scorecard
        const matchesRes = await matchAPI.getAllMatches();
        if (matchesRes?.success) {
          setMatches(matchesRes.data);
          const updated = matchesRes.data.find((m) => m.id === matchId);
          if (updated) setSelectedMatch(updated);
        }
        await loadScorecard(matchId);
      }
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to simulate match');
    } finally {
      setSimulating(false);
    }
  };

  const filteredPerformances = (scorecard?.performances || []).filter((item) => {
    if (scorecardFilter === 'BAT') {
      return item.runsScored > 0 || item.ballsFaced > 0;
    }
    if (scorecardFilter === 'BOWL') {
      return item.oversBowled > 0 || item.wickets > 0;
    }
    return true;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0e1a] flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-400 text-sm font-medium">Loading IPL Match Centre...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs text-slate-400 mb-1">
            <Link to="/dashboard" className="hover:text-purple-400 transition">Dashboard</Link>
            {league && (
              <>
                <span>/</span>
                <span className="text-slate-200">{league.name}</span>
              </>
            )}
            <span>/</span>
            <span className="text-purple-400 font-semibold">IPL Match Centre</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
            <Calendar className="w-8 h-8 text-amber-400" />
            <span>IPL Match Centre & Official Scorecards</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Official IPL fixtures, realistic scorecard simulation, and automatic fantasy points distribution.
          </p>
        </div>

        {leagueId && (
          <Link
            to={`/league/${leagueId}/leaderboard`}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-purple-600 hover:from-amber-400 hover:to-purple-500 text-white font-bold text-xs shadow-lg shadow-purple-600/30 transition flex items-center space-x-2 shrink-0 self-start sm:self-auto"
          >
            <Trophy className="w-4 h-4 text-amber-300" />
            <span>View Live Leaderboard →</span>
          </Link>
        )}
      </div>

      {feedbackMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 flex items-center space-x-3 text-emerald-300 text-xs font-medium animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Match Fixture Carousel / Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">
            IPL 2025 Season Fixtures
          </h3>
          <span className="text-xs text-slate-500">
            {matches.length} Scheduled Matches
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {matches.map((m) => {
            const isSelected = selectedMatch?.id === m.id;
            const isCompleted = m.status === 'COMPLETED';

            return (
              <div
                key={m.id}
                onClick={() => handleSelectMatch(m)}
                className={`rounded-2xl p-4 cursor-pointer transition-all duration-300 border flex flex-col justify-between ${
                  isSelected
                    ? 'bg-purple-950/40 border-purple-500 ring-2 ring-purple-500/30 shadow-xl'
                    : 'bg-[#121829] border-slate-800 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-2">
                    <span className="font-mono font-bold text-purple-400">Match #{m.matchNumber}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                        isCompleted
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>

                  {/* Match Teams */}
                  <div className="flex items-center justify-center space-x-3 my-3">
                    <span className="text-base font-black text-white px-2 py-1 bg-slate-900 rounded-lg border border-slate-800">
                      {m.team1}
                    </span>
                    <span className="text-xs font-bold text-slate-500">VS</span>
                    <span className="text-base font-black text-white px-2 py-1 bg-slate-900 rounded-lg border border-slate-800">
                      {m.team2}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-400 truncate text-center">
                    {m.venue || 'TBD Venue'}
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-[10px]">
                  <span className="text-slate-500">
                    {m.isPointsCalculated ? '✓ Points Settle' : 'Pending'}
                  </span>
                  <span className="text-purple-400 font-bold flex items-center gap-0.5">
                    Details <ChevronRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Match Showcase & Scorecard */}
      {selectedMatch && (
        <div className="space-y-6">
          {/* Match Banner Card */}
          <div className="rounded-3xl bg-gradient-to-r from-[#121829] via-purple-950/40 to-[#121829] border border-slate-800 p-6 md:p-8 shadow-2xl relative overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
              <div>
                <div className="flex items-center space-x-2.5 mb-2">
                  <span className="px-3 py-1 rounded-full bg-purple-900/60 border border-purple-700/60 text-purple-300 text-xs font-bold uppercase tracking-wider">
                    Match #{selectedMatch.matchNumber} • Season {selectedMatch.season}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
                      selectedMatch.status === 'COMPLETED'
                        ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60'
                        : 'bg-amber-950/80 text-amber-300 border-amber-700/60'
                    }`}
                  >
                    {selectedMatch.status}
                  </span>
                </div>

                <div className="flex items-center space-x-4 my-2">
                  <span className="text-3xl font-black text-amber-400 tracking-tight">
                    {selectedMatch.team1}
                  </span>
                  <span className="text-xl font-bold text-slate-500">vs</span>
                  <span className="text-3xl font-black text-purple-400 tracking-tight">
                    {selectedMatch.team2}
                  </span>
                </div>

                <div className="flex items-center space-x-4 text-xs text-slate-400 mt-2">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-slate-500" />
                    {selectedMatch.venue}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-slate-500" />
                    {new Date(selectedMatch.matchDate).toLocaleDateString()}
                  </span>
                </div>

                {selectedMatch.resultSummary && (
                  <div className="mt-4 inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
                    <Trophy className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{selectedMatch.resultSummary}</span>
                  </div>
                )}
              </div>

              {/* Simulation Action Box */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 flex flex-col items-center md:items-end space-y-3 shrink-0">
                <div className="text-right">
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Scoring Engine</p>
                  <p className="text-xs font-semibold text-slate-200 mt-0.5">
                    {selectedMatch.isPointsCalculated ? 'Points Processed & Distributed' : 'Ready for Simulation'}
                  </p>
                </div>

                <button
                  onClick={() => handleSimulateMatch(selectedMatch.id)}
                  disabled={simulating}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-purple-600 to-indigo-600 hover:from-amber-400 hover:to-indigo-500 text-white font-bold text-xs shadow-xl shadow-purple-600/30 transition flex items-center space-x-2 disabled:opacity-50"
                >
                  {simulating ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Simulating Match...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 text-amber-300 fill-amber-300" />
                      <span>{selectedMatch.status === 'COMPLETED' ? 'Re-Simulate & Recalculate' : 'Simulate & Calculate Points'}</span>
                    </>
                  )}
                </button>

                <p className="text-[10px] text-slate-500 text-center md:text-right">
                  Applies official IPL rules & multipliers (2x Cap, 1.5x VC)
                </p>
              </div>
            </div>
          </div>

          {/* Scorecard Table & Performance Breakdown */}
          <div className="bg-[#121829] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-black text-white flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-purple-400" />
                  <span>Match Performance Scorecard & Fantasy Points</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Official ball-by-ball box score with itemized fantasy scoring breakdown.
                </p>
              </div>

              {/* Filter tabs */}
              <div className="flex items-center space-x-1 bg-slate-900 border border-slate-800 p-1 rounded-xl shrink-0">
                <button
                  onClick={() => setScorecardFilter('ALL')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    scorecardFilter === 'ALL' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  All Players ({scorecard?.performances?.length || 0})
                </button>
                <button
                  onClick={() => setScorecardFilter('BAT')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    scorecardFilter === 'BAT' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Batting
                </button>
                <button
                  onClick={() => setScorecardFilter('BOWL')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    scorecardFilter === 'BOWL' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Bowling
                </button>
              </div>
            </div>

            {loadingScorecard ? (
              <div className="py-12 flex justify-center">
                <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : filteredPerformances.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-slate-800 p-8 text-center space-y-2">
                <Info className="w-8 h-8 text-slate-500 mx-auto" />
                <p className="text-sm font-bold text-white">No scorecard recorded yet</p>
                <p className="text-xs text-slate-400">
                  Click "Simulate & Calculate Points" above to record player statistics and compute fantasy scores.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                      <th className="pb-3 pl-3">Player</th>
                      <th className="pb-3 text-center">Team / Role</th>
                      <th className="pb-3 text-center">Batting</th>
                      <th className="pb-3 text-center">SR</th>
                      <th className="pb-3 text-center">Bowling (O-M-R-W)</th>
                      <th className="pb-3 text-center">Econ</th>
                      <th className="pb-3 text-center">Fielding</th>
                      <th className="pb-3 text-right pr-3">Fantasy Pts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredPerformances.map((p) => {
                      const breakdownEntries = Object.entries(p.breakdown || {});

                      return (
                        <tr key={p.performanceId} className="hover:bg-slate-900/50 transition">
                          {/* Player Identity */}
                          <td className="py-3.5 pl-3">
                            <div className="flex items-center space-x-3">
                              <div
                                onClick={() => setModalPlayer(p.player)}
                                className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 overflow-hidden cursor-pointer hover:border-purple-500 shrink-0 flex items-center justify-center"
                              >
                                {p.player.imageUrl ? (
                                  <img src={p.player.imageUrl} alt={p.player.fullName} className="w-full h-full object-cover" />
                                ) : (
                                  <Users className="w-5 h-5 text-slate-600" />
                                )}
                              </div>
                              <div>
                                <span
                                  onClick={() => setModalPlayer(p.player)}
                                  className="font-bold text-white hover:text-purple-300 cursor-pointer block text-xs"
                                >
                                  {p.player.fullName}
                                </span>
                                <span className="text-[10px] text-slate-400">{p.player.country}</span>
                              </div>
                            </div>
                          </td>

                          {/* Team / Role */}
                          <td className="py-3.5 text-center">
                            <span className="font-mono font-bold text-slate-300 block">{p.player.iplTeam}</span>
                            <span className="text-[10px] text-slate-500">{p.player.playerRole}</span>
                          </td>

                          {/* Batting */}
                          <td className="py-3.5 text-center">
                            <span className="font-bold text-slate-200">
                              {p.runsScored} <span className="text-slate-400 font-normal">({p.ballsFaced})</span>
                            </span>
                            <span className="text-[10px] text-slate-500 block">
                              {p.fours}x4, {p.sixes}x6 {p.isOut ? '• b' : '• not out'}
                            </span>
                          </td>

                          {/* Strike Rate */}
                          <td className="py-3.5 text-center font-mono">
                            <span className={p.strikeRate > 150 ? 'text-emerald-400 font-bold' : 'text-slate-300'}>
                              {p.strikeRate}
                            </span>
                          </td>

                          {/* Bowling */}
                          <td className="py-3.5 text-center font-mono">
                            {p.oversBowled > 0 ? (
                              <>
                                <span className="font-bold text-slate-200">
                                  {p.oversBowled}-{p.maidens}-{p.runsConceded}-{p.wickets}
                                </span>
                                {p.lbwBowledCount > 0 && (
                                  <span className="text-[9px] text-purple-400 block font-sans">
                                    {p.lbwBowledCount} LBW/Bowled
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="text-slate-600">-</span>
                            )}
                          </td>

                          {/* Economy */}
                          <td className="py-3.5 text-center font-mono">
                            {p.oversBowled > 0 ? (
                              <span className={p.economyRate < 6.0 ? 'text-emerald-400 font-bold' : 'text-slate-300'}>
                                {p.economyRate}
                              </span>
                            ) : (
                              <span className="text-slate-600">-</span>
                            )}
                          </td>

                          {/* Fielding */}
                          <td className="py-3.5 text-center text-slate-400">
                            {p.catches > 0 || p.stumpings > 0 || p.runOuts > 0 ? (
                              <div className="space-y-0.5">
                                {p.catches > 0 && <span className="block text-[11px] text-slate-300">{p.catches} Catch</span>}
                                {p.stumpings > 0 && <span className="block text-[11px] text-purple-300">{p.stumpings} Stumping</span>}
                                {p.runOuts > 0 && <span className="block text-[11px] text-amber-300">{p.runOuts} Run-out</span>}
                              </div>
                            ) : (
                              <span className="text-slate-600">-</span>
                            )}
                          </td>

                          {/* Total Fantasy Points */}
                          <td className="py-3.5 text-right pr-3">
                            <span className="text-sm font-black font-mono text-amber-400 block">
                              +{p.baseFantasyPoints} pts
                            </span>
                            {/* Breakdown Preview */}
                            <div className="flex flex-wrap gap-1 justify-end mt-1 max-w-xs">
                              {breakdownEntries.slice(0, 3).map(([key, val]) => (
                                <span
                                  key={key}
                                  className="text-[9px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400"
                                >
                                  {key}: {val > 0 ? `+${val}` : val}
                                </span>
                              ))}
                              {breakdownEntries.length > 3 && (
                                <span className="text-[9px] text-purple-400 font-semibold">
                                  +{breakdownEntries.length - 3} more
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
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
