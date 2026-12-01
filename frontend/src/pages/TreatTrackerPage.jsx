import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  UtensilsCrossed,
  Flame,
  Vote,
  Trophy,
  AlertTriangle,
  CheckCircle2,
  Users,
  Sparkles,
  ArrowRight,
  TrendingDown,
  Beer,
  Pizza,
} from 'lucide-react';
import { leaderboardAPI, treatPollAPI, leagueAPI } from '../api/client';

export const TreatTrackerPage = () => {
  const { leagueId } = useParams();

  const [treatTracker, setTreatTracker] = useState(null);
  const [poll, setPoll] = useState(null);
  const [league, setLeague] = useState(null);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const [ttRes, pollRes, leagueRes] = await Promise.all([
        leaderboardAPI.getTreatTracker(leagueId),
        treatPollAPI.getTreatPoll(leagueId),
        leagueAPI.getLeagueDetails(leagueId),
      ]);

      if (ttRes?.success) setTreatTracker(ttRes.data);
      if (pollRes?.success) setPoll(pollRes.data);
      if (leagueRes?.success) setLeague(leagueRes.data);
    } catch (err) {
      console.error('Failed to load treat tracker:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (leagueId) {
      loadData();
    }
  }, [leagueId]);

  const handleCastVote = async (venueId) => {
    try {
      setVoting(true);
      const res = await treatPollAPI.castVote(leagueId, venueId);
      if (res?.success) {
        setPoll(res.data);
        setFeedbackMsg('Your vote has been counted!');
        setTimeout(() => setFeedbackMsg(''), 4000);
      }
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to register vote');
    } finally {
      setVoting(false);
    }
  };

  const getVenueIcon = (icon) => {
    switch (icon) {
      case 'Flame':
        return <Flame className="w-6 h-6 text-amber-400" />;
      case 'UtensilsCrossed':
        return <UtensilsCrossed className="w-6 h-6 text-purple-400" />;
      case 'Beer':
        return <Beer className="w-6 h-6 text-emerald-400" />;
      case 'Pizza':
        return <Pizza className="w-6 h-6 text-rose-400" />;
      default:
        return <UtensilsCrossed className="w-6 h-6 text-amber-400" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0e1a] flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-rose-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-400 text-sm font-medium">Checking Treat Tracker & Voting Poll...</p>
        </div>
      </div>
    );
  }

  const totalVotes = poll?.totalVotes || 0;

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
            <span className="text-rose-400 font-semibold">Treat Tracker</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
            <UtensilsCrossed className="w-8 h-8 text-rose-400" />
            <span>CricAuction Treat Tracker &amp; Venue Poll</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            The stakes that keep everyone invested. The lowest-ranked franchise owner treats the league to a post-season victory feast.
          </p>
        </div>

        <Link
          to={`/league/${leagueId}/leaderboard`}
          className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs flex items-center space-x-2 transition shrink-0 self-start sm:self-auto"
        >
          <Trophy className="w-4 h-4 text-amber-400" />
          <span>View Full Standings</span>
        </Link>
      </div>

      {feedbackMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 flex items-center space-x-3 text-emerald-300 text-xs font-medium animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Main Spotlight Banner: 4th-place on the hook */}
      {treatTracker && (
        <div className="rounded-3xl bg-gradient-to-r from-rose-950/90 via-[#1a1224] to-amber-950/40 border-2 border-rose-500/60 p-6 md:p-8 shadow-2xl relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <div className="w-20 h-20 rounded-2xl bg-slate-900 border-2 border-rose-500 p-2 overflow-hidden flex items-center justify-center shadow-xl shadow-rose-600/30">
                  {treatTracker.ownerAvatarUrl ? (
                    <img src={treatTracker.ownerAvatarUrl} alt={treatTracker.ownerName} className="w-full h-full object-cover" />
                  ) : (
                    <Flame className="w-10 h-10 text-rose-400" />
                  )}
                </div>
                <span className="absolute -bottom-1 -right-1 px-2 py-0.5 rounded bg-rose-500 text-white font-black text-[9px] uppercase tracking-wider shadow">
                  Rank #4
                </span>
              </div>

              <div>
                <span className="px-3 py-1 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 mb-1.5">
                  <Flame className="w-3.5 h-3.5 fill-rose-400" /> Currently On The Hook!
                </span>
                <h2 className="text-2xl font-black text-white">
                  {treatTracker.ownerName} ({treatTracker.franchiseName})
                </h2>
                <p className="text-xs text-slate-300 max-w-lg mt-1">
                  {treatTracker.penaltyDescription}
                </p>
              </div>
            </div>

            {/* Points Deficit */}
            <div className="bg-black/50 border border-rose-500/30 rounded-2xl p-5 flex flex-col items-center md:items-end space-y-1 shrink-0">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Gap to 3rd Place</span>
              <p className="text-3xl font-black font-mono text-rose-400">
                {treatTracker.pointsDeficitToThird} <span className="text-xs font-sans text-slate-400">pts</span>
              </p>
              <span className="text-[11px] text-slate-300 font-medium">
                {treatTracker.pointsDeficitToThird > 0
                  ? `Needs ${treatTracker.pointsDeficitToThird} pts to escape last place!`
                  : 'Tied for 3rd place! One big match can save you!'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TREAT DESTINATION POLL */}
      <div className="bg-[#121829] border border-slate-800 rounded-3xl p-6 md:p-8 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-2 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/40">
                <Vote className="w-5 h-5" />
              </span>
              <h3 className="text-xl font-black text-white">Treat Destination Poll</h3>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              All 4 friends vote on where the 4th-ranked friend will host the post-season feast!
            </p>
          </div>

          <div className="flex items-center space-x-2 text-xs font-mono font-bold text-slate-300 bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl shrink-0 self-start sm:self-auto">
            <span>{totalVotes} of 4 Friends Voted</span>
          </div>
        </div>

        {/* Venues Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(poll?.venues || []).map((venue) => {
            const hasVoted = venue.userVotedForThis;
            const votePercent = totalVotes > 0 ? Math.round((venue.votesCount / totalVotes) * 100) : 0;

            return (
              <div
                key={venue.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between transition-all duration-300 ${
                  hasVoted
                    ? 'bg-purple-950/30 border-purple-500 ring-2 ring-purple-500/30'
                    : 'bg-black/30 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center p-2 shrink-0">
                        {getVenueIcon(venue.icon)}
                      </div>
                      <div>
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-400 uppercase">
                          {venue.category}
                        </span>
                        <h4 className="text-base font-extrabold text-white mt-0.5 leading-tight">
                          {venue.name}
                        </h4>
                      </div>
                    </div>

                    <span className="text-xs font-mono font-black text-amber-400 shrink-0">
                      {venue.votesCount} {venue.votesCount === 1 ? 'vote' : 'votes'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">
                    {venue.description}
                  </p>

                  {/* Voters List */}
                  {venue.voterNames?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5 items-center">
                      <span className="text-[10px] text-slate-500 font-bold uppercase mr-1">Voters:</span>
                      {venue.voterNames.map((name, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-[10px] font-semibold"
                        >
                          {name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Progress bar and Vote button */}
                <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-3">
                  <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                    <div
                      className="h-full bg-gradient-to-r from-purple-500 to-amber-400 transition-all duration-500"
                      style={{ width: `${votePercent}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono text-slate-400 font-semibold">
                      {votePercent}% of votes
                    </span>

                    <button
                      onClick={() => handleCastVote(venue.id)}
                      disabled={voting || hasVoted}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 ${
                        hasVoted
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                          : 'bg-gradient-to-r from-amber-500 to-purple-600 hover:from-amber-400 hover:to-purple-500 text-white shadow-md'
                      }`}
                    >
                      {hasVoted ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Your Pick</span>
                        </>
                      ) : (
                        <span>Vote For This Venue</span>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
