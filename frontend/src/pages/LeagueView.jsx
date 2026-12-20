import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { leagueAPI } from '../api/client';
import { Trophy, Copy, Check, Users, Shield, Clock, Coins, Trash2, AlertTriangle } from 'lucide-react';

export const LeagueView = ({ league, onRefresh }) => {
  const { user, isSuperAdmin } = useAuth();
  const [copied, setCopied] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const currentUserId = user?.userId || user?.id;
  const canDeleteLeague =
    isSuperAdmin || (league?.createdById && currentUserId && league.createdById === currentUserId);

  const handleDeleteLeague = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      const res = await leagueAPI.deleteLeague(league.id);
      if (res?.success) {
        setShowDeleteModal(false);
        if (onRefresh) onRefresh();
      }
    } catch (err) {
      setDeleteError(err?.response?.data?.message || 'Failed to delete league');
    } finally {
      setDeleting(false);
    }
  };

  const copyCode = () => {
    if (league?.invitationCode) {
      navigator.clipboard.writeText(league.invitationCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const maxTeams = league.maxTeams || league.plannedParticipants || 4;
  const slots = Array.from({ length: maxTeams }, (_, i) => i);
  const membersCount = league.currentMemberCount || (league.members ? league.members.length : 1);
  const isFull = membersCount >= maxTeams;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* League Top Header with Invitation Code */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-950/60 via-[#111b2e] to-slate-900 border border-emerald-500/20 p-6 md:p-8 shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <span className="px-3 py-1 rounded-full bg-emerald-900/50 border border-emerald-700/60 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                Season {league.season || '2026'}
              </span>
              <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${isFull ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60' : 'bg-amber-950/80 text-amber-300 border-amber-700/60'}`}>
                {isFull ? `League Full (${membersCount}/${maxTeams})` : `${membersCount}/${maxTeams} Owners Joined`}
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
              {league.name}
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Created by <span className="text-emerald-300 font-semibold">{league.createdByUsername}</span> • CricAuction League Hub
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Link
                to={`/league/${league.id}/auction`}
                className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-purple-600 to-indigo-600 hover:from-amber-400 hover:to-indigo-500 text-white font-bold text-xs shadow-xl shadow-purple-600/30 transition transform hover:-translate-y-0.5"
              >
                <Trophy className="w-4 h-4 text-amber-300" />
                <span>Live Auction →</span>
              </Link>
              <Link
                to={`/league/${league.id}/squad`}
                className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 hover:border-purple-500/60 text-slate-200 hover:text-white font-bold text-xs transition shadow-md"
              >
                <Shield className="w-4 h-4 text-purple-400" />
                <span>Squads</span>
              </Link>
              <Link
                to={`/league/${league.id}/leaderboard`}
                className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 hover:border-amber-500/60 text-slate-200 hover:text-white font-bold text-xs transition shadow-md"
              >
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>Leaderboard</span>
              </Link>
              {canDeleteLeague && (
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError('');
                    setShowDeleteModal(true);
                  }}
                  className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-rose-950/70 hover:bg-rose-900 border border-rose-700/60 text-rose-300 hover:text-white font-bold text-xs transition shadow-md"
                  title="Permanently Delete League"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete League</span>
                </button>
              )}
            </div>
          </div>

          {/* Invitation Code Box */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-col items-center md:items-end space-y-2 shrink-0">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">
              Private Invitation Code
            </span>
            <div className="flex items-center space-x-2">
              <span className="text-2xl font-black text-amber-400 font-mono tracking-widest px-3 py-1 bg-black/40 rounded-xl border border-amber-500/30">
                {league.invitationCode}
              </span>
              <button
                onClick={copyCode}
                className="p-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white transition shadow-md shadow-purple-600/30 flex items-center justify-center"
                title="Copy Invite Code"
              >
                {copied ? <Check className="w-5 h-5 text-emerald-300" /> : <Copy className="w-5 h-5" />}
              </button>
            </div>
            <span className="text-[11px] text-slate-400">
              {copied ? 'Code copied to clipboard!' : `Share invite code (${membersCount}/${maxTeams} filled)`}
            </span>
          </div>
        </div>

        {/* League Roster Progress Bar */}
        <div className="mt-6 pt-5 border-t border-slate-800/80">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-2">
            <span>Tournament Roster Status</span>
            <span>{membersCount} of {maxTeams} Franchises Locked</span>
          </div>
          <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden flex gap-1 p-0.5 border border-slate-800">
            {slots.map((slotIdx) => (
              <div
                key={slotIdx}
                className={`flex-1 h-full rounded-full transition-all duration-500 ${slotIdx + 1 <= membersCount ? 'bg-gradient-to-r from-emerald-500 to-teal-400' : 'bg-slate-800/50'}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Franchises Side-by-Side Comparison */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2.5">
            <Shield className="w-5 h-5 text-emerald-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">
              League Franchises
            </h2>
          </div>
          <span className="text-xs text-slate-400">
            Starting Purse: ₹{league.purseAmountCr} Cr each
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {slots.map((idx) => {
            const franchise = league.franchises ? league.franchises[idx] : null;

            if (franchise) {
              return (
                <div
                  key={franchise.id}
                  className="bg-[#121829] border border-slate-800 rounded-2xl p-5 shadow-xl relative overflow-hidden flex flex-col justify-between hover:border-purple-500/50 transition group"
                >
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center p-1.5 shadow-md">
                        <img
                          src={franchise.logoUrl}
                          alt={franchise.name}
                          className="w-full h-full rounded-lg object-contain"
                        />
                      </div>
                      <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400">
                        {franchise.shortCode}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-extrabold text-white text-base leading-tight group-hover:text-purple-300 transition">
                        {franchise.name}
                      </h3>
                      <div className="flex items-center space-x-2 mt-2">
                        <img
                          src={franchise.ownerAvatarUrl}
                          alt={franchise.ownerName}
                          className="w-5 h-5 rounded-full border border-purple-500/50 bg-slate-800"
                        />
                        <span className="text-xs text-slate-300 font-medium">
                          {franchise.ownerName}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Financial & Squad Stats */}
                  <div className="mt-5 pt-4 border-t border-slate-800/80 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Purse Remaining</span>
                      <span className="font-mono font-bold text-amber-400">
                        ₹{franchise.remainingPurseCr} Cr
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Squad Count</span>
                      <span className="font-mono font-bold text-slate-200">
                        {franchise.totalPlayersPurchased} / {league.maxSquadSize || 25}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] pt-1">
                      <span className="text-emerald-400 font-semibold flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Equal Admin
                      </span>
                      <span className="text-purple-400 font-mono">Ready</span>
                    </div>
                  </div>
                </div>
              );
            }

            // Open Slot for Friend
            return (
              <div
                key={`empty-${idx}`}
                className="bg-[#121829]/40 border-2 border-dashed border-slate-800/80 rounded-2xl p-6 flex flex-col items-center justify-center text-center space-y-3 min-h-[220px]"
              >
                <div className="w-12 h-12 rounded-full bg-slate-900/80 border border-slate-800 flex items-center justify-center text-slate-600">
                  <Users className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-bold text-slate-400 text-sm">Slot #{idx + 1} Open</p>
                  <p className="text-xs text-slate-500 mt-1">Waiting for friend to join with code</p>
                </div>
                <button
                  onClick={copyCode}
                  className="text-xs text-purple-400 hover:text-purple-300 font-semibold underline underline-offset-4"
                >
                  Share Code ({league.invitationCode})
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Rules & Next Phase Notice */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#121829] border border-slate-800 rounded-xl p-4 flex items-start space-x-3">
          <Coins className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-white">Equal Budget Guarantee</h4>
            <p className="text-xs text-slate-400 mt-0.5">
              Every team starts with ₹{league.purseAmountCr} Cr to construct a balanced 18–25 player squad.
            </p>
          </div>
        </div>

        <div className="bg-[#111b2e] border border-slate-800 rounded-xl p-4 flex items-start space-x-3">
          <Clock className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-white">{league.auctionTimerSeconds || 20}-Second Live Timer</h4>
            <p className="text-xs text-slate-400 mt-0.5">
              Real-time STOMP WebSocket auction room with automatic timer reset upon every valid bid.
            </p>
          </div>
        </div>

        <div className="bg-[#111b2e] border border-slate-800 rounded-xl p-4 flex items-start space-x-3">
          <Trophy className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-white">Season Stakes</h4>
            <p className="text-xs text-slate-400 mt-0.5">
              1st place claims the CricAuction crown; the lowest-ranked franchise treats the league.
            </p>
          </div>
        </div>
      </div>

      {/* Permanent Delete League Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#121829] border border-rose-500/40 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-3 text-rose-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-black text-white">Permanently Delete League?</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              This will permanently delete <strong className="text-white">{league.name}</strong> along with all franchises, members, auctions, bids, squads, points history, and votes. This action cannot be undone.
            </p>
            {deleteError && (
              <div className="rounded-xl bg-rose-950/60 border border-rose-500/60 p-3 text-xs font-bold text-rose-300">
                {deleteError}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteLeague}
                disabled={deleting}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Permanently Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
