import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { healthAPI } from '../api/client';
import { BrandMark } from '../components/BrandLogo';
import { ArrowRight, AlertCircle, Lock, Mail } from 'lucide-react';

export const LoginPage = () => {
  const [formData, setFormData] = useState({
    usernameOrEmail: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [wakingServer, setWakingServer] = useState(false);
  const [error, setError] = useState(null);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  // Proactively wake up backend (Render free tier cold start)
  useEffect(() => {
    healthAPI.check().catch(() => {});
  }, []);

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    if (error) setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setWakingServer(false);
    setError(null);
    const wakeTimer = setTimeout(() => setWakingServer(true), 5000);
    try {
      await login(formData);
      navigate(from, { replace: true });
    } catch (err) {
      const msg =
        err.code === 'ECONNABORTED'
          ? 'Server is still waking up. Please wait a few seconds and try again.'
          : err.response?.data?.message || err.message || 'Login failed';
      setError(msg);
    } finally {
      clearTimeout(wakeTimer);
      setWakingServer(false);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-73px)] flex items-center justify-center p-6 bg-[#070d19]">
      <div className="w-full max-w-md">
        {/* Top Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center mb-4 shadow-xl shadow-emerald-600/15">
            <BrandMark className="w-14 h-14" />
          </div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight">Sign In to CricAuction</h2>
          <p className="text-sm text-slate-400 mt-1.5">
            Access your franchise, live auction, and fantasy squad
          </p>
        </div>

        {/* Card */}
        <div className="bg-[#111b2e] border border-slate-800 rounded-2xl p-7 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-600/10 rounded-full blur-2xl -z-10 pointer-events-none"></div>

          {error && (
            <div className="mb-5 p-3.5 bg-rose-950/40 border border-rose-900/60 rounded-xl text-rose-300 text-xs flex items-center space-x-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Username or Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  name="usernameOrEmail"
                  value={formData.usernameOrEmail}
                  onChange={handleChange}
                  required
                  placeholder="Enter username or email"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900/90 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900/90 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold rounded-xl text-sm shadow-lg shadow-emerald-600/30 flex items-center justify-center space-x-2 transition disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>Enter League</span>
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
          Don't have an account yet?{' '}
          <Link to="/register" className="text-emerald-400 hover:text-emerald-300 font-semibold underline underline-offset-4">
            Register for CricAuction
          </Link>
        </p>
      </div>
    </div>
  );
};
