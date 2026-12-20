import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Edit3,
  Calendar,
  Save,
  Clock,
  Shield,
  CheckCircle,
  AlertTriangle,
  History,
  Crown,
  Zap,
  TrendingUp,
} from 'lucide-react';
import { pointsAPI, leagueAPI } from '../api/client';

export const DailyPointsPage = () => {
  const { leagueId } = useParams();

  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pointsDate, setPointsDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [matchReference, setMatchReference] = useState('');
  const [pointsInputs, setPointsInputs] = useState({});
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const loadSquad = async () => {
    try {
      setLoading(true);
      setErrorMessage('');
      const res = await pointsAPI.getMyPlayers(leagueId);
      if (res.success && res.data) {
        setPlayers(res.data);
        const initial = {};
        res.data.forEach((p) => {
          initial[p.player.id] = p.latestDailyPoints || '';
        });
        setPointsInputs(initial);
      }
    } catch (err) {
      console.error('Failed to load squad for points update', err);
      setErrorMessage(err?.response?.data?.message || 'Failed to load your franchise squad');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (leagueId) {
      loadSquad();
    }
  }, [leagueId]);

  const handlePointChange = (playerId, val) => {
    setPointsInputs((prev) => ({
      ...prev,
      [playerId]: val,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const entries = [];
    for (const p of players) {
      const val = pointsInputs[p.player.id];
      if (val !== undefined && val !== '' && !isNaN(Number(val))) {
        entries.push({
          playerId: p.player.id,
          points: Number(val),
          matchReference: matchReference.trim() || undefined,
        });
      }
    }

    if (entries.length === 0) {
      setErrorMessage('Please enter points for at least one player in your squad.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await pointsAPI.submitDailyPoints({
        leagueId,
        pointsDate,
        entries,
      });

      if (res.success) {
        setSuccessMessage('Daily points successfully saved! Franchise scores and leaderboard updated.');
        loadSquad(); // reload totals
      }
    } catch (err) {
      console.error('Failed to submit points', err);
      setErrorMessage(err?.response?.data?.message || 'Failed to save points');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8 animate-fade-in text-slate-100">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs text-slate-400 mb-1">
            <Link to="/dashboard" className="hover:text-purple-400 transition">Dashboard</Link>
            <span>/</span>
            <Link to={`/league/${leagueId}/leaderboard`} className="hover:text-purple-400 transition">League</Link>
            <span>/</span>
            <span className="text-amber-400 font-semibold">Daily Points Update</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
            <Edit3 className="w-8 h-8 text-amber-400" />
            <span>Daily Squad Points Entry</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Manually update match performance points for players owned by your franchise.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <Link
            to={`/league/${leagueId}/points-history`}
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs flex items-center space-x-2 transition"
          >
            <History className="w-4 h-4 text-purple-400" />
            <span>Audit History</span>
          </Link>
          <Link
            to={`/league/${leagueId}/leaderboard`}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-purple-600 hover:from-amber-400 hover:to-purple-500 text-black font-black text-xs shadow-lg transition"
          >
            <span>View Standings →</span>
          </Link>
        </div>
      </div>

      {/* Success / Error Banners */}
      {successMessage && (
        <div className="rounded-2xl bg-emerald-950/60 border border-emerald-500/60 p-4 flex items-center space-x-3 text-emerald-300 animate-fade-in">
          <CheckCircle className="w-5 h-5 shrink-0" />
          <span className="text-xs font-bold">{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="rounded-2xl bg-rose-950/60 border border-rose-500/60 p-4 flex items-center space-x-3 text-rose-300 animate-fade-in">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span className="text-xs font-bold">{errorMessage}</span>
        </div>
      )}

      {/* Entry Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Date and Match Reference controls */}
        <div className="bg-[#121829] border border-slate-800 rounded-3xl p-6 shadow-xl grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-[11px] uppercase tracking-wider font-bold text-slate-400 block mb-1.5 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-amber-400" /> Scoring Date
            </label>
            <input
              type="date"
              value={pointsDate}
              onChange={(e) => setPointsDate(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500 font-mono"
              required
            />
          </div>

          <div>
            <label className="text-[11px] uppercase tracking-wider font-bold text-slate-400 block mb-1.5 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-purple-400" /> Match Reference / Notes
            </label>
            <input
              type="text"
              placeholder="e.g. Match #3: MI vs CSK or Gameweek 1"
              value={matchReference}
              onChange={(e) => setMatchReference(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
            />
          </div>
        </div>

        {/* Players List Table */}
        <div className="bg-[#121829] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-black text-white">Your Purchased Squad</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Ownership verified: you can only update points for your own players.
              </p>
            </div>
            <span className="text-xs text-amber-400 font-mono font-bold bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/30">
              {players.length} Players Owned
            </span>
          </div>

          {loading ? (
            <div className="py-12 flex justify-center">
              <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : players.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-xs">
              No players purchased yet. Participate in the Live Auction to acquire players!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                    <th className="pb-3 pl-2">Player</th>
                    <th className="pb-3">Role</th>
                    <th className="pb-3 text-center">Acquired Price</th>
                    <th className="pb-3 text-center">Total Points</th>
                    <th className="pb-3 text-right pr-4">Today's Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {players.map((item) => (
                    <tr key={item.player.id} className="hover:bg-slate-900/40 transition">
                      {/* Player Info */}
                      <td className="py-3 pl-2">
                        <div className="flex items-center space-x-3">
                          <img
                            src={item.player.imageUrl}
                            alt={item.player.fullName}
                            className="w-10 h-10 rounded-xl object-cover bg-slate-900 border border-slate-800"
                          />
                          <div>
                            <div className="flex items-center space-x-1.5">
                              <span className="font-extrabold text-white text-sm">{item.player.fullName}</span>
                              {item.isCaptain && (
                                <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-400 border border-amber-500/40 text-[9px] font-black flex items-center gap-0.5">
                                  <Crown className="w-2.5 h-2.5" /> 2x C
                                </span>
                              )}
                              {item.isViceCaptain && (
                                <span className="px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-400 border border-purple-500/40 text-[9px] font-black flex items-center gap-0.5">
                                  <Zap className="w-2.5 h-2.5" /> 1.5x VC
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-400">{item.player.iplTeam} • {item.player.country}</span>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td className="py-3">
                        <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 font-mono text-[10px] uppercase font-bold">
                          {item.player.playerRole}
                        </span>
                      </td>

                      {/* Price */}
                      <td className="py-3 text-center font-mono text-slate-300 font-bold">
                        ₹{item.purchasePriceCr} Cr
                      </td>

                      {/* Cumulative Points */}
                      <td className="py-3 text-center font-mono font-black text-amber-400">
                        {item.totalPoints || 0} pts
                      </td>

                      {/* Input Field */}
                      <td className="py-3 text-right pr-4">
                        <input
                          type="number"
                          step="0.5"
                          placeholder="Points"
                          value={pointsInputs[item.player.id] !== undefined ? pointsInputs[item.player.id] : ''}
                          onChange={(e) => handlePointChange(item.player.id, e.target.value)}
                          className="w-24 text-right bg-black/60 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white font-mono font-black focus:outline-none focus:border-amber-500"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Action Footer */}
          {players.length > 0 && (
            <div className="pt-4 border-t border-slate-800 flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-black text-xs shadow-xl shadow-amber-500/20 transition transform hover:-translate-y-0.5 flex items-center space-x-2 disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{submitting ? 'Saving Points...' : 'Save & Update Leaderboard'}</span>
              </button>
            </div>
          )}
        </div>
      </form>
    </div>
  );
};
