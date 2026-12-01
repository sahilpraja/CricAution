import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Gavel,
  Shield,
  Zap,
  UtensilsCrossed,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

export const LandingPage = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="space-y-20 pb-16 animate-fade-in">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 md:pt-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center">
        {/* Glow backdrop effects */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[620px] h-[360px] bg-gradient-to-tr from-emerald-600/20 via-amber-500/10 to-cyan-600/15 blur-[120px] rounded-full pointer-events-none -z-10" />

        <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs font-bold uppercase tracking-widest mb-6 shadow-lg shadow-emerald-900/20">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>CricAuction – Cricket League Management System</span>
        </div>

        <h1 className="text-4xl sm:text-6xl md:text-7xl font-black text-white tracking-tight leading-tight max-w-5xl mx-auto">
          Draft Your Squad.{' '}
          <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-white bg-clip-text text-transparent">
            Rule the League.
          </span>
        </h1>

        <p className="mt-6 text-base sm:text-lg md:text-xl text-slate-300 max-w-2xl mx-auto leading-relaxed">
          Welcome to <strong className="text-white">CricAuction</strong> — a full-stack cricket league management platform featuring real-time player auctions, franchise management, squad building, fantasy scoring, and competitive leaderboards.
        </p>

        {/* CTA Buttons */}
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          {isAuthenticated ? (
            <Link
              to="/dashboard"
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-sm shadow-xl shadow-emerald-600/30 transition transform hover:-translate-y-0.5 flex items-center justify-center space-x-2"
            >
              <span>Go to League Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <>
              <Link
                to="/register"
                className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-extrabold text-sm shadow-xl shadow-emerald-600/30 transition transform hover:-translate-y-0.5 flex items-center justify-center space-x-2"
              >
                <span>Create Your Franchise →</span>
              </Link>
              <Link
                to="/login"
                className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-sm transition flex items-center justify-center space-x-2"
              >
                <span>Sign In with Invite Code</span>
              </Link>
            </>
          )}
        </div>

        {/* Feature Highlights Pills */}
        <div className="mt-16 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-4xl mx-auto">
          <div className="bg-[#111b2e]/90 border border-slate-800 rounded-2xl p-4 text-center hover:border-emerald-500/40 transition">
            <Gavel className="w-6 h-6 text-emerald-400 mx-auto mb-2" />
            <h4 className="text-xs font-bold text-white">Live STOMP Auction</h4>
            <p className="text-[11px] text-slate-400 mt-0.5">Configurable Bidding Clock</p>
          </div>

          <div className="bg-[#111b2e]/90 border border-slate-800 rounded-2xl p-4 text-center hover:border-emerald-500/40 transition">
            <Shield className="w-6 h-6 text-cyan-400 mx-auto mb-2" />
            <h4 className="text-xs font-bold text-white">Custom Squad Limits</h4>
            <p className="text-[11px] text-slate-400 mt-0.5">Smart Purse Protection</p>
          </div>

          <div className="bg-[#111b2e]/90 border border-slate-800 rounded-2xl p-4 text-center hover:border-emerald-500/40 transition">
            <Zap className="w-6 h-6 text-amber-400 mx-auto mb-2" />
            <h4 className="text-xs font-bold text-white">Fantasy Scoring Engine</h4>
            <p className="text-[11px] text-slate-400 mt-0.5">2x Cap &amp; 1.5x VC</p>
          </div>

          <div className="bg-[#111b2e]/90 border border-slate-800 rounded-2xl p-4 text-center hover:border-emerald-500/40 transition">
            <UtensilsCrossed className="w-6 h-6 text-rose-400 mx-auto mb-2" />
            <h4 className="text-xs font-bold text-white">Treat Tracker</h4>
            <p className="text-[11px] text-slate-400 mt-0.5">Post-Season Venue Polls</p>
          </div>
        </div>
      </section>

      {/* How CricAuction Works (4 Step Flow) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-1">
            Tournament Blueprint
          </h2>
          <h3 className="text-3xl font-black text-white">How CricAuction Works</h3>
          <p className="text-xs text-slate-400 mt-2">
            Engineered for private cricket leagues, live auction rooms, and season-long fantasy competition.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Step 1 */}
          <div className="bg-[#111b2e] border border-slate-800 rounded-3xl p-6 relative flex flex-col justify-between group hover:border-emerald-500/50 transition">
            <div>
              <span className="w-10 h-10 rounded-2xl bg-emerald-950/70 border border-emerald-600/60 text-emerald-300 font-mono font-bold flex items-center justify-center text-sm mb-4">
                01
              </span>
              <h4 className="text-lg font-bold text-white mb-2">Launch Your League</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Configure team count, maximum member capacity, purse budget, and auction timer. Invite franchise owners with a unique 6-character code.
              </p>
            </div>
          </div>

          {/* Step 2 */}
          <div className="bg-[#111b2e] border border-slate-800 rounded-3xl p-6 relative flex flex-col justify-between group hover:border-amber-500/50 transition">
            <div>
              <span className="w-10 h-10 rounded-2xl bg-amber-950/60 border border-amber-600/60 text-amber-300 font-mono font-bold flex items-center justify-center text-sm mb-4">
                02
              </span>
              <h4 className="text-lg font-bold text-white mb-2">Live Real-Time Auction</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Enter the Live Auction Room. Bid on curated player pools with server-synchronized countdown timers, automatic purse deductions, and live bid feeds.
              </p>
            </div>
          </div>

          {/* Step 3 */}
          <div className="bg-[#111b2e] border border-slate-800 rounded-3xl p-6 relative flex flex-col justify-between group hover:border-cyan-500/50 transition">
            <div>
              <span className="w-10 h-10 rounded-2xl bg-cyan-950/60 border border-cyan-600/60 text-cyan-300 font-mono font-bold flex items-center justify-center text-sm mb-4">
                03
              </span>
              <h4 className="text-lg font-bold text-white mb-2">Fantasy Scoring Engine</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Nominate your Captain (2x) and Vice-Captain (1.5x). Track match scorecards, update daily player points with audit history, and watch rankings update live.
              </p>
            </div>
          </div>

          {/* Step 4 */}
          <div className="bg-[#111b2e] border border-slate-800 rounded-3xl p-6 relative flex flex-col justify-between group hover:border-rose-500/50 transition">
            <div>
              <span className="w-10 h-10 rounded-2xl bg-rose-950/60 border border-rose-600/60 text-rose-300 font-mono font-bold flex items-center justify-center text-sm mb-4">
                04
              </span>
              <h4 className="text-lg font-bold text-white mb-2">Crown &amp; Treat Tracker</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                1st place claims the CricAuction championship title while the lowest-ranked franchise sponsors the league treat—decided via live venue polls.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Signature Rule Callout */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-r from-emerald-950/60 via-[#111b2e] to-slate-900 border border-emerald-500/20 p-8 md:p-12 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="max-w-2xl">
            <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-xs font-black uppercase tracking-wider border border-emerald-500/30 mb-3 inline-block">
              The Stakes
            </span>
            <h3 className="text-2xl sm:text-3xl font-black text-white">
              The CricAuction Treat Guarantee
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
              In CricAuction, every single matchday counts from start to finish. Standings stay fiercely competitive because the bottom-ranked franchise owner hosts the post-season celebratory dinner for the league!
            </p>
          </div>

          <div className="flex items-center space-x-3 shrink-0">
            <Link
              to="/login"
              className="px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs shadow-xl shadow-emerald-500/20 transition transform hover:-translate-y-0.5"
            >
              Start Playing Now →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
