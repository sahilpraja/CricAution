import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Shield, Globe, Award, Sparkles, User, Zap, Gavel } from 'lucide-react';
import { leagueAPI, auctionAPI } from '../api/client';

export const PlayerDetailModal = ({ player, onClose }) => {
  const navigate = useNavigate();
  const [activeLeague, setActiveLeague] = useState(null);
  const [nominating, setNominating] = useState(false);

  useEffect(() => {
    const fetchLeague = async () => {
      try {
        const res = await leagueAPI.getMyLeagues();
        if (res.success && res.data && res.data.length > 0) {
          setActiveLeague(res.data[0]);
        }
      } catch (e) {
        // Best effort
      }
    };
    fetchLeague();
  }, []);

  if (!player) return null;

  const handleNominate = async () => {
    if (!activeLeague) return;
    setNominating(true);
    try {
      await auctionAPI.nominate(activeLeague.id, player.id);
      onClose();
      navigate(`/league/${activeLeague.id}/auction`);
    } catch (err) {
      alert(err.response?.data?.message || err.message || 'Failed to nominate player');
    } finally {
      setNominating(false);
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

  const badge = getRoleBadge(player.playerRole);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-[#121829] border border-slate-800 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl relative">
        {/* Background glow */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-purple-600/10 rounded-full blur-3xl -z-10 pointer-events-none"></div>

        {/* Modal Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-800/80">
          <div className="flex items-center space-x-2.5">
            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${badge.bg} ${badge.text} ${badge.border}`}>
              {badge.label}
            </span>
            {player.isOverseas && (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-rose-950/80 text-rose-300 border border-rose-800/60 flex items-center gap-1">
                <Globe className="w-3 h-3" /> Overseas
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Player Profile Body */}
        <div className="p-6 space-y-6">
          <div className="flex items-center space-x-5">
            <div className="w-20 h-20 rounded-2xl bg-slate-900 border-2 border-purple-500/40 p-1 flex items-center justify-center shrink-0 shadow-lg shadow-purple-600/10">
              <img
                src={player.imageUrl || `https://api.dicebear.com/7.x/micah/svg?seed=${player.fullName}`}
                alt={player.fullName}
                className="w-full h-full rounded-xl object-cover bg-slate-800"
              />
            </div>
            <div>
              <h3 className="text-2xl font-black text-white tracking-tight">
                {player.fullName}
              </h3>
              <p className="text-xs text-slate-400 mt-1 flex items-center gap-2">
                <span className="text-slate-300 font-medium">{player.country}</span>
                <span>•</span>
                <span className="text-amber-400 font-semibold font-mono">{player.iplTeam || 'Unassigned'}</span>
              </p>
              <div className="mt-2.5 inline-flex items-center px-2.5 py-1 rounded-lg bg-black/40 border border-amber-500/30">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider mr-1.5 font-semibold">Base Price:</span>
                <span className="text-sm font-black text-amber-400 font-mono">₹{player.basePriceCr} Cr</span>
              </div>
            </div>
          </div>

          {/* Attributes Grid */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                Batting Style
              </span>
              <p className="text-xs font-semibold text-white mt-1">
                {player.battingStyle || 'Right-hand bat'}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                Bowling Style
              </span>
              <p className="text-xs font-semibold text-white mt-1">
                {player.bowlingStyle || 'Right-arm medium'}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                IPL Team
              </span>
              <p className="text-xs font-bold text-purple-400 mt-1 font-mono">
                {player.iplTeam || 'Free Agent'}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                Auction Eligibility
              </span>
              <p className="text-xs font-bold text-emerald-400 mt-1 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Ready for Auction Lot
              </p>
            </div>
          </div>

          {/* CricAuction League Match Info */}
          <div className="p-4 rounded-xl bg-purple-950/20 border border-purple-800/40 text-xs text-slate-300 leading-relaxed">
            <p className="font-semibold text-purple-300 mb-1 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              Fantasy Scoring Rules
            </p>
            When purchased in the live auction, this player will contribute match performance fantasy points to your franchise. Captain earns 2x, Vice-Captain earns 1.5x.
          </div>

          {activeLeague && (
            <div className="pt-2">
              <button
                onClick={handleNominate}
                disabled={nominating}
                className="w-full py-3 bg-gradient-to-r from-purple-600 via-indigo-600 to-amber-500 hover:from-purple-500 hover:to-amber-400 text-white font-bold rounded-xl text-xs shadow-lg shadow-purple-600/30 flex items-center justify-center space-x-2 transition disabled:opacity-50"
              >
                <Gavel className="w-4 h-4 text-amber-300" />
                <span>{nominating ? 'Nominating to Auction...' : 'Nominate to Live Auction Block'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
