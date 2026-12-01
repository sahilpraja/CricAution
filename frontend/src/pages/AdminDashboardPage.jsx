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
} from 'lucide-react';
import { adminAPI, leagueAPI } from '../api/client';

export const AdminDashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [activeLeague, setActiveLeague] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        setLoading(true);
        const res = await adminAPI.getOverviewStats();
        if (res.success && res.data) {
          setStats(res.data);
          if (res.data.activeLeagueId) {
            try {
              const lRes = await leagueAPI.getLeagueDetails(res.data.activeLeagueId);
              if (lRes.success && lRes.data) {
                setActiveLeague(lRes.data);
              }
            } catch (lErr) {
              console.error('Could not load active league details', lErr);
            }
          }
        }
      } catch (err) {
        console.error('Failed to load admin stats', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAdminData();
  }, []);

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
            <h3 className="text-lg font-black text-white">Auction Player Selection</h3>
            <p className="text-xs text-slate-400">
              Set custom auction pool limits (e.g. 20, 30, 40, 50, all, custom number). Handpick which players enter the bidding room and lock the pool before auction starts.
            </p>
          </div>
          <Link
            to="/admin/auctions"
            className="inline-flex items-center space-x-2 text-xs font-black text-purple-400 hover:text-purple-300 transition"
          >
            <span>Configure Auction &amp; Pool →</span>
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
      </div>
    </div>
  );
};
