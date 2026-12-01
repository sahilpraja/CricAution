import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { leagueAPI } from '../api/client';
import { CreateLeagueModal } from './CreateLeagueModal';
import { JoinLeagueModal } from './JoinLeagueModal';
import { LeagueView } from './LeagueView';
import { Trophy, PlusCircle, KeyRound, Users, Shield, Sparkles, RefreshCw } from 'lucide-react';

export const DashboardPage = () => {
  const { user } = useAuth();
  const [leagues, setLeagues] = useState([]);
  const [activeLeague, setActiveLeague] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isJoinOpen, setIsJoinOpen] = useState(false);

  const fetchLeagues = async () => {
    setLoading(true);
    try {
      const res = await leagueAPI.getMyLeagues();
      if (res.success && res.data && res.data.length > 0) {
        setLeagues(res.data);
        setActiveLeague(res.data[0]);
      } else {
        setLeagues([]);
        setActiveLeague(null);
      }
    } catch (err) {
      console.error('Failed to load leagues', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeagues();
  }, []);

  const handleLeagueCreated = (newLeague) => {
    setLeagues([newLeague, ...leagues]);
    setActiveLeague(newLeague);
  };

  const handleLeagueJoined = (joinedLeague) => {
    setLeagues([joinedLeague, ...leagues]);
    setActiveLeague(joinedLeague);
  };

  return (
    <div className="min-h-[calc(100vh-73px)] bg-[#070d19] text-slate-100 p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Navigation & Action Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
          <div className="flex items-center space-x-3">
            <img
              src={user?.avatarUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${user?.username}`}
              alt="Avatar"
              className="w-10 h-10 rounded-xl border border-emerald-500/50 bg-slate-900"
            />
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">
                {user?.fullName || user?.username}'s Command Center
              </h1>
              <p className="text-xs text-slate-400">
                CRICAUCTION • Cricket League Management System
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => setIsCreateOpen(true)}
              className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-lg shadow-emerald-600/30 transition"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Create League</span>
            </button>
            <button
              onClick={() => setIsJoinOpen(true)}
              className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-xs transition"
            >
              <KeyRound className="w-4 h-4 text-amber-400" />
              <span>Join with Code</span>
            </button>
            <button
              onClick={fetchLeagues}
              disabled={loading}
              className="p-2 text-slate-400 hover:text-white bg-slate-900 border border-slate-800 rounded-xl transition"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-purple-400' : ''}`} />
            </button>
          </div>
        </div>

        {/* Content Area */}
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center space-y-4">
            <div className="w-10 h-10 border-3 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-sm text-slate-400">Loading your private league...</p>
          </div>
        ) : activeLeague ? (
          <LeagueView league={activeLeague} onRefresh={fetchLeagues} />
        ) : (
          /* Empty State: Prompt User to Create or Join */
          <div className="py-16 text-center max-w-2xl mx-auto space-y-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-purple-950/60 border border-purple-800/50 shadow-2xl">
              <Trophy className="w-8 h-8 text-amber-400" />
            </div>
            <div>
              <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                No Active Private League
              </h2>
              <p className="text-slate-400 text-sm mt-2 leading-relaxed">
                CricAuction lets you organize private cricket leagues with configurable team capacities, purses, and timers. Create a new league to generate a 6-character invitation code, or enter a code sent by your league admin.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 text-left">
              <div
                onClick={() => setIsCreateOpen(true)}
                className="bg-[#111b2e] border border-slate-800 hover:border-emerald-500/60 p-6 rounded-2xl cursor-pointer transition shadow-xl group"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-900/40 text-emerald-400 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <PlusCircle className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-white text-base">Create League</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Start your league, customize your franchise name, and generate an invite code for participating owners.
                </p>
              </div>

              <div
                onClick={() => setIsJoinOpen(true)}
                className="bg-[#111b2e] border border-slate-800 hover:border-amber-500/60 p-6 rounded-2xl cursor-pointer transition shadow-xl group"
              >
                <div className="w-10 h-10 rounded-xl bg-amber-900/40 text-amber-400 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <KeyRound className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-white text-base">Join with Code</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Got an invite code? Enter it here to claim your franchise and enter the auction room.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Modals */}
        <CreateLeagueModal
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
          onLeagueCreated={handleLeagueCreated}
        />
        <JoinLeagueModal
          isOpen={isJoinOpen}
          onClose={() => setIsJoinOpen(false)}
          onLeagueJoined={handleLeagueJoined}
        />
      </div>
    </div>
  );
};
