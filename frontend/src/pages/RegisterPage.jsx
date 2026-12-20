import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { healthAPI } from '../api/client';
import { BrandMark } from '../components/BrandLogo';
import { ArrowRight, AlertCircle, User, Mail, Lock, Sparkles } from 'lucide-react';

export const RegisterPage = () => {
  const [formData, setFormData] = useState({
    username: '',
    fullName: '',
    email: '',
    password: '',
    avatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=Friend1',
  });
  const [loading, setLoading] = useState(false);
  const [wakingServer, setWakingServer] = useState(false);
  const [error, setError] = useState(null);

  const { register } = useAuth();
  const navigate = useNavigate();

  // Proactively wake up backend (Render free tier cold start)
  useEffect(() => {
    healthAPI.check().catch(() => {});
  }, []);

  const avatarSeeds = ['Thunder', 'Strike', 'Warrior', 'Champion', 'Blaster', 'Falcon'];

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    if (error) setError(null);
  };

  const selectAvatar = (seed) => {
    setFormData((prev) => ({
      ...prev,
      avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${seed}`,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setWakingServer(false);
    setError(null);
    const wakeTimer = setTimeout(() => setWakingServer(true), 5000);
    try {
      await register(formData);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const msg =
        err.code === 'ECONNABORTED'
          ? 'Server is still waking up. Please wait a few seconds and try again.'
          : err.response?.data?.message || err.message || 'Registration failed';
      setError(msg);
    } finally {
      clearTimeout(wakeTimer);
      setWakingServer(false);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-73px)] flex items-center justify-center p-6 bg-[#070d19]">
      <div className="w-full max-w-lg">
        {/* Top Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center mb-4 shadow-xl shadow-emerald-600/15">
            <BrandMark className="w-14 h-14" />
          </div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight">Create CricAuction Account</h2>
          <p className="text-sm text-slate-400 mt-1.5">
            Join your private cricket auction &amp; fantasy league
          </p>
        </div>

        {/* Card */}
        <div className="bg-[#111b2e] border border-slate-800 rounded-2xl p-7 shadow-2xl relative overflow-hidden">
          {error && (
            <div className="mb-5 p-3.5 bg-rose-950/40 border border-rose-900/60 rounded-xl text-rose-300 text-xs flex items-center space-x-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Avatar Selector */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Choose Team Owner Avatar
              </label>
              <div className="flex items-center space-x-3 mb-2">
                <img
                  src={formData.avatarUrl}
                  alt="Selected avatar"
                  className="w-12 h-12 rounded-full border-2 border-amber-400 bg-slate-900 p-0.5"
                />
                <div className="flex items-center space-x-2 overflow-x-auto pb-1">
                  {avatarSeeds.map((seed) => (
                    <button
                      key={seed}
                      type="button"
                      onClick={() => selectAvatar(seed)}
                      className="p-1 rounded-full border border-slate-700 hover:border-purple-400 bg-slate-900 transition shrink-0"
                    >
                      <img
                        src={`https://api.dicebear.com/7.x/bottts/svg?seed=${seed}`}
                        alt={seed}
                        className="w-7 h-7 rounded-full"
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    required
                    placeholder="e.g. Sahil Prajapati"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-900/90 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                  Username
                </label>
                <div className="relative">
                  <Sparkles className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    name="username"
                    value={formData.username}
                    onChange={handleChange}
                    required
                    placeholder="e.g. sahil_cric"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-900/90 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  placeholder="name@example.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900/90 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Password (min 6 characters)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  minLength={6}
                  placeholder="Create a strong password"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900/90 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-400 text-white font-semibold rounded-xl text-sm shadow-lg shadow-emerald-600/30 flex items-center justify-center space-x-2 transition disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>Complete Registration</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
            {loading && wakingServer && (
              <p className="text-[11px] text-amber-300 text-center animate-pulse">
                Waking up server (first request can take up to 1–2 minutes)...
              </p>
            )}
          </form>
        </div>

        {/* Footer Link */}
        <p className="text-center text-xs text-slate-400 mt-6">
          Already registered?{' '}
          <Link to="/login" className="text-emerald-400 hover:text-emerald-300 font-semibold underline underline-offset-4">
            Sign In here
          </Link>
        </p>
      </div>
    </div>
  );
};
