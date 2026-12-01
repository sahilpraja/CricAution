import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  History,
  Shield,
  Calendar,
  Filter,
  User,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { pointsAPI } from '../api/client';

export const PointsHistoryPage = () => {
  const { leagueId } = useParams();

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterText, setFilterText] = useState('');

  const loadHistory = async () => {
    try {
      setLoading(true);
      const res = await pointsAPI.getHistory({ leagueId });
      if (res.success && res.data) {
        setHistory(res.data);
      }
    } catch (err) {
      console.error('Failed to load points history', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [leagueId]);

  const filtered = history.filter((h) => {
    if (!filterText) return true;
    const q = filterText.toLowerCase();
    return (
      h.playerName?.toLowerCase().includes(q) ||
      h.franchiseName?.toLowerCase().includes(q) ||
      h.ownerName?.toLowerCase().includes(q) ||
      h.matchReference?.toLowerCase().includes(q) ||
      h.changedByUsername?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8 animate-fade-in text-slate-100">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs text-slate-400 mb-1">
            <Link to="/dashboard" className="hover:text-purple-400 transition">Dashboard</Link>
            <span>/</span>
            <Link to={`/league/${leagueId}/daily-points`} className="hover:text-purple-400 transition">Daily Points</Link>
            <span>/</span>
            <span className="text-purple-400 font-semibold">Points Audit Log</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
            <History className="w-8 h-8 text-purple-400" />
            <span>Player Points Audit Trail</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Immutable log of all initial point entries, owner edits, and Super Admin corrections.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Link
            to={`/league/${leagueId}/daily-points`}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-purple-600 hover:from-amber-400 hover:to-purple-500 text-black font-black text-xs shadow-lg transition"
          >
            <span>+ Enter Daily Points</span>
          </Link>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#121829] border border-slate-800 rounded-2xl p-4 flex items-center space-x-3">
        <Filter className="w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Filter by player, franchise, owner or match notes..."
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          className="flex-1 bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
        />
        {filterText && (
          <button onClick={() => setFilterText('')} className="text-xs text-slate-500 hover:text-white">
            Clear
          </button>
        )}
      </div>

      {/* Audit Log Table */}
      <div className="bg-[#121829] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h3 className="text-base font-black text-white">Audit Entries</h3>
          <span className="text-xs text-purple-400 font-mono font-bold bg-purple-500/10 px-3 py-1 rounded-full border border-purple-500/30">
            {filtered.length} Total Logs
          </span>
        </div>

        {loading ? (
          <div className="py-12 flex justify-center">
            <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-xs">
            No points history recorded yet. Enter points on the Daily Points page to see audit logs.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="pb-3 pl-2">Scoring Date</th>
                  <th className="pb-3">Player</th>
                  <th className="pb-3">Franchise</th>
                  <th className="pb-3 text-center">Score Change</th>
                  <th className="pb-3">Action Type</th>
                  <th className="pb-3">Changed By</th>
                  <th className="pb-3">Notes</th>
                  <th className="pb-3 text-right pr-4">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filtered.map((log) => {
                  const isCorrection = log.changeType === 'ADMIN_CORRECTION';
                  const isEdit = log.changeType === 'EDIT';

                  return (
                    <tr key={log.id} className="hover:bg-slate-900/40 transition">
                      <td className="py-3 pl-2 font-mono text-slate-300 font-bold">
                        {log.pointsDate}
                      </td>

                      <td className="py-3 font-extrabold text-white">
                        {log.playerName}
                      </td>

                      <td className="py-3">
                        <span className="text-slate-300 font-bold block">{log.franchiseName}</span>
                        <span className="text-[10px] text-slate-500">({log.ownerName})</span>
                      </td>

                      <td className="py-3 text-center font-mono">
                        {log.oldPoints !== null && log.oldPoints !== undefined ? (
                          <span className="flex items-center justify-center space-x-1.5 font-bold">
                            <span className="text-slate-500 line-through">{log.oldPoints}</span>
                            <ArrowRight className="w-3 h-3 text-slate-400" />
                            <span className="text-amber-400">{log.newPoints} pts</span>
                          </span>
                        ) : (
                          <span className="text-emerald-400 font-black">+{log.newPoints} pts</span>
                        )}
                      </td>

                      <td className="py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                            isCorrection
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                              : isEdit
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          }`}
                        >
                          {log.changeType}
                        </span>
                      </td>

                      <td className="py-3 text-slate-300 font-mono">
                        @{log.changedByUsername}
                      </td>

                      <td className="py-3 text-slate-400 text-[11px]">
                        {log.matchReference || '-'}
                      </td>

                      <td className="py-3 text-right pr-4 text-[10px] text-slate-500 font-mono">
                        {new Date(log.createdAt).toLocaleTimeString()}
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
  );
};
