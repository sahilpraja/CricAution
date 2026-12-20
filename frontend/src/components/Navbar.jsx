import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { leagueAPI } from '../api/client';
import { BrandLogo } from './BrandLogo';
import {
  Trophy,
  LogOut,
  User as UserIcon,
  Users,
  Layers,
  Gavel,
  Shield,
  UtensilsCrossed,
  Settings,
  Crown,
  Edit3,
  Menu,
  X,
} from 'lucide-react';

export const Navbar = () => {
  const { user, isAuthenticated, isSuperAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [activeLeagueId, setActiveLeagueId] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
    if (isAuthenticated) {
      leagueAPI
        .getMyLeagues()
        .then((res) => {
          if (res.success && res.data && res.data.length > 0) {
            setActiveLeagueId(res.data[0].id);
          }
        })
        .catch(() => {});
    }
  }, [isAuthenticated, location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <header className="border-b border-slate-800/80 bg-[#0b1324]/95 backdrop-blur-md sticky top-0 z-50 px-4 sm:px-6 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Brand Logo & Navigation */}
        <div className="flex items-center space-x-6 lg:space-x-8">
          <Link to="/" className="shrink-0">
            <BrandLogo size="md" showSubtitle={true} />
          </Link>

          {isAuthenticated && (
            <nav className="hidden lg:flex items-center space-x-1">
              <Link
                to="/dashboard"
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center space-x-1.5 ${
                  isActive('/dashboard')
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>My League</span>
              </Link>
              <Link
                to="/players"
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center space-x-1.5 ${
                  isActive('/players')
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Players</span>
              </Link>
              {isSuperAdmin && (
                <Link
                  to="/admin"
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition flex items-center space-x-1.5 ${
                    location.pathname.startsWith('/admin')
                      ? 'bg-amber-400 text-black shadow-lg shadow-amber-500/30'
                      : 'bg-gradient-to-r from-amber-500 to-amber-600 text-black hover:from-amber-400 hover:to-amber-500 shadow-md'
                  }`}
                >
                  <Crown className="w-3.5 h-3.5 fill-black" />
                  <span>Admin</span>
                </Link>
              )}
              {activeLeagueId && (
                <>
                  <Link
                    to={`/league/${activeLeagueId}/daily-points`}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center space-x-1.5 ${
                      location.pathname.includes('/daily-points')
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Edit3 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Daily Points</span>
                  </Link>
                  <Link
                    to={`/league/${activeLeagueId}/squad`}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center space-x-1.5 ${
                      location.pathname.includes('/squad')
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>Squads</span>
                  </Link>
                  <Link
                    to={`/league/${activeLeagueId}/leaderboard`}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center space-x-1.5 ${
                      location.pathname.includes('/leaderboard')
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Trophy className="w-3.5 h-3.5 text-amber-400" />
                    <span>Leaderboard</span>
                  </Link>
                  <Link
                    to={`/league/${activeLeagueId}/treat-tracker`}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center space-x-1.5 ${
                      location.pathname.includes('/treat-tracker')
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <UtensilsCrossed className="w-3.5 h-3.5 text-rose-400" />
                    <span>Treat Poll</span>
                  </Link>
                  <Link
                    to={`/league/${activeLeagueId}/auction`}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 ${
                      location.pathname.includes('/auction')
                        ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/30'
                        : 'bg-emerald-950/60 border border-emerald-700/60 text-emerald-300 hover:bg-emerald-900/60'
                    }`}
                  >
                    <Gavel className="w-3.5 h-3.5" />
                    <span>Auction</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                  </Link>
                </>
              )}
            </nav>
          )}
        </div>

        {/* Right Nav */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {isAuthenticated && user ? (
            <div className="flex items-center space-x-2 sm:space-x-3">
              <Link
                to={activeLeagueId ? `/league/${activeLeagueId}/settings` : '/settings'}
                className="flex items-center space-x-2 px-2.5 sm:px-3 py-1.5 rounded-full border border-slate-800 bg-slate-900/80 hover:border-emerald-500/50 transition group"
                title="Account & League Settings"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.username}
                    className="w-6 h-6 rounded-full border border-emerald-500/50 bg-slate-800"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-emerald-900/60 flex items-center justify-center text-emerald-300">
                    <UserIcon className="w-3.5 h-3.5" />
                  </div>
                )}
                <span className="hidden sm:inline text-sm font-semibold text-slate-200 group-hover:text-emerald-300 transition">
                  {user.fullName || user.username}
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-mono font-bold uppercase">
                  {isSuperAdmin ? 'Admin' : 'Owner'}
                </span>
              </Link>

              <Link
                to={activeLeagueId ? `/league/${activeLeagueId}/settings` : '/settings'}
                className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800 transition"
                title="Settings"
              >
                <Settings className="w-4 h-4" />
              </Link>

              <button
                onClick={handleLogout}
                className="flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-900/50 hover:bg-rose-950/20 text-xs font-medium transition"
                title="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>

              <button
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="lg:hidden p-2 rounded-lg border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 transition"
                aria-label="Toggle Navigation Menu"
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          ) : (
            <div className="flex items-center space-x-3">
              <Link
                to="/login"
                className="px-3 sm:px-4 py-1.5 text-xs font-semibold text-slate-300 hover:text-white transition"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md shadow-emerald-600/30 transition"
              >
                Join CricAuction
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {isAuthenticated && mobileMenuOpen && (
        <nav className="lg:hidden mt-3 pt-3 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-3 gap-2">
          <Link
            to="/dashboard"
            className={`px-3 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold border flex items-center space-x-2 transition ${
              isActive('/dashboard')
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-900/80 border-slate-800 text-slate-200'
            }`}
          >
            <Users className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>My League</span>
          </Link>
          <Link
            to="/players"
            className={`px-3 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold border flex items-center space-x-2 transition ${
              isActive('/players')
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-900/80 border-slate-800 text-slate-200'
            }`}
          >
            <Layers className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Players</span>
          </Link>
          {isSuperAdmin && (
            <Link
              to="/admin"
              className="px-3 py-2.5 min-h-[42px] rounded-xl text-xs font-black bg-amber-500 text-black flex items-center space-x-2"
            >
              <Crown className="w-4 h-4 fill-black shrink-0" />
              <span>Admin</span>
            </Link>
          )}
          {activeLeagueId && (
            <>
              <Link
                to={`/league/${activeLeagueId}/auction`}
                className={`px-3 py-2.5 min-h-[42px] rounded-xl text-xs font-bold border flex items-center space-x-2 transition ${
                  location.pathname.includes('/auction')
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                    : 'bg-emerald-950/70 border-emerald-700/60 text-emerald-300'
                }`}
              >
                <Gavel className="w-4 h-4 shrink-0" />
                <span>Live Auction</span>
              </Link>
              <Link
                to={`/league/${activeLeagueId}/daily-points`}
                className={`px-3 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold border flex items-center space-x-2 transition ${
                  location.pathname.includes('/daily-points')
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-slate-900/80 border-slate-800 text-slate-200'
                }`}
              >
                <Edit3 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Daily Points</span>
              </Link>
              <Link
                to={`/league/${activeLeagueId}/squad`}
                className={`px-3 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold border flex items-center space-x-2 transition ${
                  location.pathname.includes('/squad')
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-slate-900/80 border-slate-800 text-slate-200'
                }`}
              >
                <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Squads</span>
              </Link>
              <Link
                to={`/league/${activeLeagueId}/leaderboard`}
                className={`px-3 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold border flex items-center space-x-2 transition ${
                  location.pathname.includes('/leaderboard')
                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                    : 'bg-slate-900/80 border-slate-800 text-slate-200'
                }`}
              >
                <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Leaderboard</span>
              </Link>
              <Link
                to={`/league/${activeLeagueId}/treat-tracker`}
                className={`px-3 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold border flex items-center space-x-2 transition ${
                  location.pathname.includes('/treat-tracker')
                    ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                    : 'bg-slate-900/80 border-slate-800 text-slate-200'
                }`}
              >
                <UtensilsCrossed className="w-4 h-4 text-rose-400 shrink-0" />
                <span>Treat Poll</span>
              </Link>
            </>
          )}
        </nav>
      )}
    </header>
  );
};
