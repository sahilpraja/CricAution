import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Crown,
  Users,
  Shield,
  Trophy,
  Gavel,
  Edit3,
  Award,
  Layers,
  Sparkles,
  ArrowRight,
  Settings,
  TrendingUp,
  Clock,
  Wallet,
  AlertCircle,
  ExternalLink,
  UtensilsCrossed,
  CheckCircle2,
  Trash2,
  AlertTriangle,
  ArrowLeftRight,
} from 'lucide-react';
import { adminAPI, leagueAPI } from '../api/client';

export const AdminDashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [activeLeague, setActiveLeague] = useState(null);
  const [allLeagues, setAllLeagues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingLeague, setDeletingLeague] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const [res, leaguesRes] = await Promise.all([
        adminAPI.getOverviewStats(),
        adminAPI.getAllLeagues().catch(() => null),
      ]);
      if (leaguesRes?.success && Array.isArray(leaguesRes.data)) {
        setAllLeagues(leaguesRes.data);
      }
      if (res.success && res.data) {
        setStats(res.data);
        if (res.data.activeLeagueId) {
          try {
            const lRes = await leagueAPI.getLeagueDetails(res.data.activeLeagueId);
            if (lRes.success && lRes.data) {
              setActiveLeague(lRes.data);
            } else {
              setActiveLeague(null);
            }
          } catch (lErr) {
            setActiveLeague(null);
          }
        } else {
          setActiveLeague(null);
        }
      }
    } catch (err) {
      console.error('Failed to load admin stats', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleConfirmDeleteLeague = async () => {
    if (!deletingLeague) return;
    setActionMsg('');
    setErrorMsg('');
    try {
      setDeleteLoading(true);
      const res = await adminAPI.deleteLeague(deletingLeague.id);
      if (res?.success) {
        setActionMsg(`Permanently deleted league "${deletingLeague.name}".`);
        setDeletingLeague(null);
        await fetchAdminData();
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to delete league');
      setDeletingLeague(null);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in text-slate-100">
      
      {/* Super Admin Top Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-950/80 via-[#111b2e] to-slate-900 border-2 border-emerald-500/40 p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center space-x-2 mb-2">
              <span className="px-3 py-1 rounded-full bg-amber-500 text-black font-black text-xs uppercase tracking-wider flex items-center gap-1 shadow">
                <Crown className="w-3.5 h-3.5 fill-black" /> Super Admin Dashboard
              </span>
              <span className="text-xs text-emerald-300 font-bold">
                CricAuction League Authority
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              CricAuction Command &amp; Control Center
            </h1>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl">
              Complete administrative management: member capacity, player catalogue CRUD, customizable auction pools, live bidding controls, manual daily points audit, and final season treat tracking.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/admin/players"
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs shadow-lg shadow-amber-500/20 transition flex items-center space-x-1.5"
            >
              <span>+ Add / Manage Players</span>
            </Link>
            <Link
              to="/admin/auctions"
              className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs shadow-lg shadow-purple-600/30 transition flex items-center space-x-1.5"
            >
              <Gavel className="w-4 h-4" />
              <span>Configure Auction Pool</span>
            </Link>
          </div>
        </div>
      </div>

      {actionMsg && (
        <div className="rounded-2xl bg-emerald-950/60 border border-emerald-500/60 p-4 text-xs font-bold text-emerald-300">
          {actionMsg}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-2xl bg-rose-950/60 border border-rose-500/60 p-4 text-xs font-bold text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* KPI Overview Statistics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {/* Members & Capacity */}
        <div className="rounded-2xl bg-[#121829] border border-slate-800 p-4 text-center">
          <span className="text-[10px] uppercase font-bold text-slate-400">League Members</span>
          <p className="text-2xl font-black font-mono text-purple-400 mt-1">
            {stats?.totalMembers || 0} / {stats?.maxMemberCapacity || 4}
          </p>
          <span className="text-[10px] text-slate-400">
            {stats?.availableMemberSlots || 0} slots open
          </span>
        </div>

        {/* Franchises */}
        <div className="rounded-2xl bg-[#121829] border border-slate-800 p-4 text-center">
          <span className="text-[10px] uppercase font-bold text-slate-400">Franchises</span>
          <p className="text-2xl font-black font-mono text-white mt-1">{stats?.totalFranchises || 0}</p>
          <span className="text-[10px] text-amber-400">1 Per Owner</span>
        </div>

        {/* Registered Players */}
        <div className="rounded-2xl bg-[#121829] border border-slate-800 p-4 text-center">
          <span className="text-[10px] uppercase font-bold text-slate-400">Registered Players</span>
          <p className="text-2xl font-black font-mono text-amber-400 mt-1">{stats?.totalRegisteredPlayers || 0}</p>
          <span className="text-[10px] text-slate-400">Unlimited Pool</span>
        </div>

        {/* Auction Selected Pool */}
        <div className="rounded-2xl bg-[#121829] border border-slate-800 p-4 text-center">
          <span className="text-[10px] uppercase font-bold text-slate-400">Selected in Auction</span>
          <p className="text-2xl font-black font-mono text-blue-400 mt-1">{stats?.totalSelectedAuctionPlayers || 0}</p>
          <span className="text-[10px] text-slate-400">Custom Pool Limit</span>
        </div>

        {/* Sold / Unsold */}
        <div className="rounded-2xl bg-[#121829] border border-slate-800 p-4 text-center">
          <span className="text-[10px] uppercase font-bold text-slate-400">Sold / Unsold</span>
          <p className="text-xl font-black font-mono text-emerald-400 mt-1">
            {stats?.totalSoldPlayers || 0} <span className="text-slate-500 font-normal">/</span> <span className="text-rose-400">{stats?.totalUnsoldPlayers || 0}</span>
          </p>
          <span className="text-[10px] text-slate-400">In Squads / Pool</span>
        </div>

        {/* Fantasy Points */}
        <div className="rounded-2xl bg-[#121829] border border-slate-800 p-4 text-center">
          <span className="text-[10px] uppercase font-bold text-slate-400">Total Fantasy Pts</span>
          <p className="text-2xl font-black font-mono text-emerald-400 mt-1">
            {stats?.totalFantasyPointsAwarded || 0}
          </p>
          <span className="text-[10px] text-purple-400">Calculated</span>
        </div>
      </div>

      {/* Active League Roster & Settings Card */}
      {activeLeague && (
        <div className="rounded-3xl bg-[#121829] border border-slate-800 p-6 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800/80 gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
                Active League Overview
              </span>
              <h2 className="text-xl font-black text-white">{activeLeague.name}</h2>
              <p className="text-xs text-slate-400">
                Invitation Code: <span className="font-mono text-amber-400 font-bold">{activeLeague.invitationCode}</span> • Purse: ₹{activeLeague.purseAmountCr} Cr • Clock: {activeLeague.auctionTimerSeconds}s
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to={`/league/${activeLeague.id}/auction`}
                className="py-2 px-3.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition flex items-center gap-1.5"
              >
                <Gavel className="w-3.5 h-3.5" />
                <span>Live Auction Room</span>
              </Link>
              <Link
                to={`/league/${activeLeague.id}/leaderboard`}
                className="py-2 px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold transition flex items-center gap-1.5"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Leaderboard</span>
              </Link>
            </div>
          </div>

          {/* Member & Franchise Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
            {activeLeague.franchises?.map((f) => (
              <div
                key={f.id}
                className="rounded-2xl bg-slate-900/80 border border-slate-800/90 p-4 space-y-2 hover:border-purple-500/40 transition"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-purple-950 border border-purple-800 text-purple-300">
                    {f.shortCode}
                  </span>
                  <span className="text-[11px] font-mono text-emerald-400 font-bold">
                    ₹{f.remainingPurseCr} Cr left
                  </span>
                </div>
                <h4 className="text-sm font-bold text-white truncate">{f.name}</h4>
                <p className="text-xs text-slate-400 truncate">Owner: @{f.ownerUsername}</p>
                <div className="text-[10px] text-slate-500 pt-1 border-t border-slate-800 flex justify-between">
                  <span>Squad: {f.totalPlayersPurchased} players</span>
                  <Link
                    to={`/league/${activeLeague.id}/squad`}
                    className="text-purple-400 hover:text-purple-300"
                  >
                    View Squad →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* All Leagues Management Table */}
      <div className="rounded-3xl bg-[#121829] border border-slate-800 p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
          <div>
            <h2 className="text-lg font-black text-white">League Management ({allLeagues.length})</h2>
            <p className="text-xs text-slate-400">
              View all registered leagues and permanently delete any league (cascades auctions, squads, bids, and points).
            </p>
          </div>
        </div>

        {allLeagues.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">No leagues created yet.</p>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {allLeagues.map((l) => (
                <div key={l.id} className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-white truncate">{l.name}</h4>
                      <p className="text-[11px] text-slate-400">
                        Creator: @{l.createdByUsername || 'unknown'} • Code:{' '}
                        <span className="font-mono text-amber-400 font-bold">{l.invitationCode}</span>
                      </p>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 font-mono shrink-0">
                      {l.currentMemberCount}/{l.maxTeams}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                    <span className="text-[11px] font-mono text-emerald-400">₹{l.purseAmountCr} Cr • {l.auctionTimerSeconds}s</span>
                    <button
                      type="button"
                      onClick={() => setDeletingLeague(l)}
                      className="px-3 py-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900 border border-rose-700/60 text-rose-300 text-xs font-bold flex items-center gap-1.5 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] uppercase text-slate-400">
                    <th className="py-3 pr-4">League</th>
                    <th className="py-3 pr-4">Creator</th>
                    <th className="py-3 pr-4">Invite Code</th>
                    <th className="py-3 pr-4">Members</th>
                    <th className="py-3 pr-4">Purse / Timer</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {allLeagues.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-900/40">
                      <td className="py-3 pr-4 font-bold text-white">{l.name}</td>
                      <td className="py-3 pr-4 text-slate-300">@{l.createdByUsername || 'unknown'}</td>
                      <td className="py-3 pr-4 font-mono text-amber-400 font-bold">{l.invitationCode}</td>
                      <td className="py-3 pr-4 font-mono text-slate-300">
                        {l.currentMemberCount} / {l.maxTeams}
                      </td>
                      <td className="py-3 pr-4 font-mono text-emerald-400">
                        ₹{l.purseAmountCr} Cr • {l.auctionTimerSeconds}s
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center space-x-2">
                          <Link
                            to={`/league/${l.id}/auction`}
                            className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-emerald-400 hover:bg-slate-800 transition"
                            title="Open Auction Room"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeletingLeague(l)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900 border border-rose-700/60 text-rose-300 text-[11px] font-bold flex items-center gap-1 transition"
                            title="Permanently Delete League"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Admin Operations Hubs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Hub 1: Players & Catalogue */}
        <div className="rounded-3xl bg-[#121829] border border-slate-800 p-6 flex flex-col justify-between shadow-xl space-y-4 hover:border-amber-500/40 transition">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center">
              <Layers className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-black text-white">Player Catalogue &amp; Pools</h3>
            <p className="text-xs text-slate-400">
              Only Super Admin can add unlimited players, edit attributes, toggle active status, and delete. Configure base price, role, bowling/batting style, and overseas status.
            </p>
          </div>
          <Link
            to="/admin/players"
            className="inline-flex items-center space-x-2 text-xs font-black text-amber-400 hover:text-amber-300 transition"
          >
            <span>Manage Players →</span>
          </Link>
        </div>

        {/* Hub 2: Auction Player Selection */}
        <div className="rounded-3xl bg-[#121829] border border-slate-800 p-6 flex flex-col justify-between shadow-xl space-y-4 hover:border-purple-500/40 transition">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-purple-500/20 text-purple-400 border border-purple-500/40 flex items-center justify-center">
              <Gavel className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-black text-white">Auction Management &amp; Pools</h3>
            <p className="text-xs text-slate-400">
              Create, edit, or delete auctions, configure timers and bid increments, handpick custom player pools, and lock selections before bidding starts.
            </p>
          </div>
          <Link
            to="/admin/auctions"
            className="inline-flex items-center space-x-2 text-xs font-black text-purple-400 hover:text-purple-300 transition"
          >
            <span>Manage Auctions &amp; Pool →</span>
          </Link>
        </div>

        {/* Hub 3: Daily Points Oversight & Audit */}
        <div className="rounded-3xl bg-[#121829] border border-slate-800 p-6 flex flex-col justify-between shadow-xl space-y-4 hover:border-emerald-500/40 transition">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center">
              <Edit3 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-black text-white">Points Oversight &amp; Audit Trail</h3>
            <p className="text-xs text-slate-400">
              Audit all daily manual points entered by franchise owners. Super Admin can correct erroneous entries with reason tracking and view historical change logs.
            </p>
          </div>
          <Link
            to="/points-history"
            className="inline-flex items-center space-x-2 text-xs font-black text-emerald-400 hover:text-emerald-300 transition"
          >
            <span>Audit Points History →</span>
          </Link>
        </div>
        {/* Hub 4: Admin-Exclusive Silent Player Replacement */}
        <div className="rounded-3xl bg-[#121829] border border-amber-500/30 p-6 flex flex-col justify-between shadow-xl space-y-4 hover:border-amber-500/60 transition md:col-span-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center shrink-0">
                <ArrowLeftRight className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-black text-white">Add or Replace Franchise Players</h3>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-black uppercase">
                    Admin Only
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Silently add new players (when squad is not full) or swap any existing player belonging to any franchise directly from the Admin Panel without notifying the franchise owner.
                </p>
              </div>
            </div>
            <Link
              to="/admin/squad-swap"
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black transition flex items-center gap-1.5 shrink-0 self-start sm:self-center"
            >
              <span>Manage Squads →</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Delete League Confirmation Modal */}
      {deletingLeague && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#121829] border border-rose-500/40 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-3 text-rose-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-black text-white">Permanently Delete League?</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Are you sure you want to permanently delete <strong className="text-white">{deletingLeague.name}</strong> (code <span className="font-mono text-amber-400">{deletingLeague.invitationCode}</span>)? This deletes all franchises, members, auctions, bids, squads, points history, and votes and cannot be undone.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingLeague(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteLeague}
                disabled={deleteLoading}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black disabled:opacity-50"
              >
                {deleteLoading ? 'Deleting...' : 'Permanently Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
