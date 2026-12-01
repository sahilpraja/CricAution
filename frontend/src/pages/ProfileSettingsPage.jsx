import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  User as UserIcon,
  Shield,
  KeyRound,
  Settings,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Camera,
  Coins,
  Clock,
  Users,
} from 'lucide-react';
import { authAPI, leagueAPI } from '../api/client';

export const ProfileSettingsPage = () => {
  const { leagueId } = useParams();
  const { user, login } = useAuth();

  const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'security' | 'league'
  const [loadingLeague, setLoadingLeague] = useState(false);
  const [league, setLeague] = useState(null);

  // Profile Form state
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [updatingProfile, setUpdatingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');

  // Password Form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // League Settings Form state
  const [leagueName, setLeagueName] = useState('');
  const [purseAmountCr, setPurseAmountCr] = useState(100);
  const [minSquadSize, setMinSquadSize] = useState(18);
  const [maxSquadSize, setMaxSquadSize] = useState(25);
  const [auctionTimerSeconds, setAuctionTimerSeconds] = useState(20);
  const [updatingLeague, setUpdatingLeague] = useState(false);
  const [leagueSuccess, setLeagueSuccess] = useState('');
  const [leagueError, setLeagueError] = useState('');

  const avatarPresets = [
    { name: 'Micah 1', url: 'https://api.dicebear.com/7.x/micah/svg?seed=CricketStar' },
    { name: 'Micah 2', url: 'https://api.dicebear.com/7.x/micah/svg?seed=CaptainCool' },
    { name: 'Adventurer', url: 'https://api.dicebear.com/7.x/adventurer/svg?seed=BatterKing' },
    { name: 'Bottts', url: 'https://api.dicebear.com/7.x/bottts/svg?seed=BowlerExpress' },
    { name: 'Fun Emoji', url: 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=AllRounder' },
  ];

  const loadLeague = async () => {
    if (!leagueId) return;
    try {
      setLoadingLeague(true);
      const res = await leagueAPI.getLeagueDetails(leagueId);
      if (res?.success) {
        setLeague(res.data);
        setLeagueName(res.data.name);
        setPurseAmountCr(res.data.purseAmountCr);
        setMinSquadSize(res.data.minSquadSize || 18);
        setMaxSquadSize(res.data.maxSquadSize || 25);
        setAuctionTimerSeconds(res.data.auctionTimerSeconds || 20);
      }
    } catch (err) {
      console.error('Failed to load league settings:', err);
    } finally {
      setLoadingLeague(false);
    }
  };

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
      setAvatarUrl(user.avatarUrl || '');
    }
    if (leagueId) {
      loadLeague();
    }
  }, [user, leagueId]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');
    setUpdatingProfile(true);

    try {
      const res = await authAPI.updateProfile({ fullName, avatarUrl });
      if (res?.success) {
        setProfileSuccess('Profile details updated successfully!');
        setTimeout(() => setProfileSuccess(''), 4000);
      }
    } catch (err) {
      setProfileError(err?.response?.data?.message || 'Failed to update profile');
    } finally {
      setUpdatingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match');
      return;
    }

    setUpdatingPassword(true);
    try {
      const res = await authAPI.changePassword({ currentPassword, newPassword });
      if (res?.success) {
        setPasswordSuccess('Password changed successfully!');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => setPasswordSuccess(''), 4000);
      }
    } catch (err) {
      setPasswordError(err?.response?.data?.message || 'Failed to change password');
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleUpdateLeagueSettings = async (e) => {
    e.preventDefault();
    setLeagueError('');
    setLeagueSuccess('');
    setUpdatingLeague(true);

    try {
      const res = await leagueAPI.updateSettings(leagueId, {
        name: leagueName,
        purseAmountCr: Number(purseAmountCr),
        minSquadSize: Number(minSquadSize),
        maxSquadSize: Number(maxSquadSize),
        auctionTimerSeconds: Number(auctionTimerSeconds),
      });

      if (res?.success) {
        setLeague(res.data);
        setLeagueSuccess('League settings updated successfully!');
        setTimeout(() => setLeagueSuccess(''), 4000);
      }
    } catch (err) {
      setLeagueError(err?.response?.data?.message || 'Failed to update league settings');
    } finally {
      setUpdatingLeague(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8 animate-fade-in">
      {/* Top Header */}
      <div>
        <div className="flex items-center space-x-2 text-xs text-slate-400 mb-1">
          <Link to="/dashboard" className="hover:text-purple-400 transition">Dashboard</Link>
          <span>/</span>
          <span className="text-purple-400 font-semibold">User & League Settings</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
          <Settings className="w-8 h-8 text-purple-400" />
          <span>Profile & Settings</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Customize your profile, configure security, and manage your private 4-member league rules.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center bg-[#121829] border border-slate-800 p-1.5 rounded-2xl">
        <button
          onClick={() => setActiveTab('profile')}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 ${
            activeTab === 'profile'
              ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <UserIcon className="w-4 h-4" />
          <span>My Profile</span>
        </button>
        <button
          onClick={() => setActiveTab('security')}
          className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 ${
            activeTab === 'security'
              ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <KeyRound className="w-4 h-4" />
          <span>Security</span>
        </button>
        {leagueId && (
          <button
            onClick={() => setActiveTab('league')}
            className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-2 ${
              activeTab === 'league'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>League Rules</span>
          </button>
        )}
      </div>

      {/* TAB 1: USER PROFILE */}
      {activeTab === 'profile' && (
        <div className="bg-[#121829] border border-slate-800 rounded-3xl p-6 md:p-8 shadow-xl space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div>
              <h3 className="text-lg font-black text-white">Profile Customization</h3>
              <p className="text-xs text-slate-400">Update your public identity seen across all 4 franchises.</p>
            </div>
            <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/30">
              @{user?.username}
            </span>
          </div>

          {profileSuccess && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 flex items-center space-x-3 text-emerald-300 text-xs font-medium">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>{profileSuccess}</span>
            </div>
          )}

          {profileError && (
            <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-4 flex items-center space-x-3 text-rose-300 text-xs font-medium">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
              <span>{profileError}</span>
            </div>
          )}

          <form onSubmit={handleUpdateProfile} className="space-y-6">
            {/* Avatar Preview & Selection */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">
                Franchise Owner Avatar
              </label>

              <div className="flex items-center space-x-4 mb-4">
                <div className="w-16 h-16 rounded-2xl bg-slate-900 border-2 border-purple-500/80 p-1 flex items-center justify-center shrink-0 shadow-lg">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover rounded-xl" />
                  ) : (
                    <UserIcon className="w-8 h-8 text-slate-500" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-bold text-white">Instant Avatar Styles</p>
                  <p className="text-[11px] text-slate-400">Choose a preset or provide a custom image URL below.</p>
                </div>
              </div>

              {/* Presets */}
              <div className="flex flex-wrap gap-2 mb-3">
                {avatarPresets.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => setAvatarUrl(preset.url)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition flex items-center space-x-2 ${
                      avatarUrl === preset.url
                        ? 'bg-purple-600/20 border-purple-500 text-purple-300'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <img src={preset.url} alt={preset.name} className="w-4 h-4 rounded-full" />
                    <span>{preset.name}</span>
                  </button>
                ))}
              </div>

              <input
                type="text"
                placeholder="Or paste custom image URL..."
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
              />
            </div>

            {/* Full Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Full Display Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            {/* Email (Readonly) */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Email Address
              </label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-500 cursor-not-allowed"
              />
            </div>

            <button
              type="submit"
              disabled={updatingProfile}
              className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-lg shadow-purple-600/30 transition disabled:opacity-50"
            >
              {updatingProfile ? 'Saving Changes...' : 'Save Profile Changes'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: SECURITY */}
      {activeTab === 'security' && (
        <div className="bg-[#121829] border border-slate-800 rounded-3xl p-6 md:p-8 shadow-xl space-y-6">
          <div className="pb-4 border-b border-slate-800">
            <h3 className="text-lg font-black text-white">Security & Password</h3>
            <p className="text-xs text-slate-400">Update your account password regularly to keep your franchise secure.</p>
          </div>

          {passwordSuccess && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 flex items-center space-x-3 text-emerald-300 text-xs font-medium">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>{passwordSuccess}</span>
            </div>
          )}

          {passwordError && (
            <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-4 flex items-center space-x-3 text-rose-300 text-xs font-medium">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
              <span>{passwordError}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Current Password
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                New Password (Min 6 Characters)
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={6}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <button
              type="submit"
              disabled={updatingPassword}
              className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-lg shadow-purple-600/30 transition disabled:opacity-50"
            >
              {updatingPassword ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: LEAGUE CONFIGURATION */}
      {activeTab === 'league' && league && (
        <div className="bg-[#121829] border border-slate-800 rounded-3xl p-6 md:p-8 shadow-xl space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-lg font-black text-white">League Rules & Parameters</h3>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">
                  CricAuction Governance
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Configure league rules, auction countdown timer, team purse budget, and squad size thresholds.
              </p>
            </div>
          </div>

          {leagueSuccess && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 flex items-center space-x-3 text-emerald-300 text-xs font-medium">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>{leagueSuccess}</span>
            </div>
          )}

          {leagueError && (
            <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-4 flex items-center space-x-3 text-rose-300 text-xs font-medium">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
              <span>{leagueError}</span>
            </div>
          )}

          <form onSubmit={handleUpdateLeagueSettings} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                League Name
              </label>
              <input
                type="text"
                value={leagueName}
                onChange={(e) => setLeagueName(e.target.value)}
                required
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-amber-400" />
                  <span>Initial Purse (₹ Crore)</span>
                </label>
                <input
                  type="number"
                  value={purseAmountCr}
                  onChange={(e) => setPurseAmountCr(e.target.value)}
                  min={50}
                  max={200}
                  step={5}
                  required
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-purple-400" />
                  <span>Auction Timer Countdown (Seconds)</span>
                </label>
                <input
                  type="number"
                  value={auctionTimerSeconds}
                  onChange={(e) => setAuctionTimerSeconds(e.target.value)}
                  min={10}
                  max={60}
                  required
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Minimum Squad Size (11–20)
                </label>
                <input
                  type="number"
                  value={minSquadSize}
                  onChange={(e) => setMinSquadSize(e.target.value)}
                  min={11}
                  max={20}
                  required
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Maximum Squad Size (20–30)
                </label>
                <input
                  type="number"
                  value={maxSquadSize}
                  onChange={(e) => setMaxSquadSize(e.target.value)}
                  min={20}
                  max={30}
                  required
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={updatingLeague}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-purple-600 hover:from-amber-400 hover:to-purple-500 text-white font-bold text-xs shadow-lg shadow-purple-600/30 transition disabled:opacity-50"
            >
              {updatingLeague ? 'Saving League Settings...' : 'Update League Configuration'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
