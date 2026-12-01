import React, { useState } from 'react';
import { leagueAPI } from '../api/client';
import { KeyRound, X, ArrowRight, AlertCircle, Shield } from 'lucide-react';

export const JoinLeagueModal = ({ isOpen, onClose, onLeagueJoined }) => {
  const [formData, setFormData] = useState({
    invitationCode: '',
    franchiseName: '',
    franchiseShortCode: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'invitationCode' || name === 'franchiseShortCode' ? value.toUpperCase() : value,
    }));
    if (error) setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await leagueAPI.joinLeague(formData);
      if (res.success && res.data) {
        onLeagueJoined(res.data);
        onClose();
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to join league';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-[#121829] border border-slate-800 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl relative">
        <div className="flex items-center justify-between p-6 border-b border-slate-800/80 bg-slate-900/40">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-amber-950/50 border border-amber-700/50 flex items-center justify-center text-amber-400">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Join Private League</h3>
              <p className="text-xs text-slate-400">Enter code shared by your friend</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 bg-rose-950/40 border border-rose-900/60 rounded-xl text-rose-300 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
              6-Character Invitation Code
            </label>
            <input
              type="text"
              name="invitationCode"
              value={formData.invitationCode}
              onChange={handleChange}
              required
              maxLength={10}
              placeholder="e.g. XMQHAL"
              className="w-full px-4 py-2.5 bg-slate-900/90 border border-slate-800 rounded-xl text-base text-amber-400 font-mono tracking-widest uppercase focus:outline-none focus:border-amber-500 transition"
            />
          </div>

          <div className="pt-2 border-t border-slate-800/80">
            <h4 className="text-xs font-bold uppercase tracking-wider text-purple-400 mb-3 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              Name Your Custom Franchise
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Franchise Name
                </label>
                <input
                  type="text"
                  name="franchiseName"
                  value={formData.franchiseName}
                  onChange={handleChange}
                  required
                  placeholder="e.g. Royal Challengers"
                  className="w-full px-4 py-2 bg-slate-900/90 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-purple-500 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Code
                </label>
                <input
                  type="text"
                  name="franchiseShortCode"
                  value={formData.franchiseShortCode}
                  onChange={handleChange}
                  required
                  maxLength={5}
                  placeholder="RC"
                  className="w-full px-4 py-2 bg-slate-900/90 border border-slate-800 rounded-xl text-sm text-white uppercase focus:outline-none focus:border-purple-500 transition font-mono"
                />
              </div>
            </div>
          </div>

          <div className="pt-3">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold rounded-xl text-sm shadow-lg shadow-emerald-600/30 flex items-center justify-center space-x-2 transition disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>Join League &amp; Claim Franchise</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
