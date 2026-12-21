import React, { useState, useEffect } from 'react';
import { leagueAPI, playerAPI } from '../api/client';
import { Trophy, X, Shield, ArrowRight, AlertCircle, Clock, Users, Wallet, Copy, Check, Sparkles, Shuffle } from 'lucide-react';

export const CreateLeagueModal = ({ isOpen, onClose, onLeagueCreated }) => {
  const [formData, setFormData] = useState({
    name: 'CricAuction Champions League 2026',
    season: '2026',
    plannedParticipants: 4,
    maxTeams: 4,
    purseAmountCr: 100.00,
    minSquadSize: 18,
    maxSquadSize: 25,
    auctionTimerSeconds: 20,
    auctionPlayerCount: null, // null = All players
    franchiseName: '',
    franchiseShortCode: '',
  });

  const [customParticipants, setCustomParticipants] = useState(false);
  const [customMaxMembers, setCustomMaxMembers] = useState(false);
  const [customTimer, setCustomTimer] = useState(false);
  const [customPurse, setCustomPurse] = useState(false);
  const [customPlayerCount, setCustomPlayerCount] = useState(false);
  const [totalAvailablePlayers, setTotalAvailablePlayers] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [createdLeague, setCreatedLeague] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    playerAPI.getPlayers({ size: 1 })
      .then((res) => {
        if (active && res?.success && res?.data?.totalElements != null) {
          setTotalAvailablePlayers(res.data.totalElements);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handlePresetParticipants = (val) => {
    setCustomParticipants(false);
    setFormData((prev) => ({
      ...prev,
      plannedParticipants: val,
      maxTeams: Math.max(prev.maxTeams, val),
    }));
  };

  const handlePresetMaxMembers = (val) => {
    setCustomMaxMembers(false);
    setFormData((prev) => ({
      ...prev,
      maxTeams: Math.max(val, prev.plannedParticipants),
    }));
  };

  const handlePresetTimer = (val) => {
    setCustomTimer(false);
    setFormData((prev) => ({ ...prev, auctionTimerSeconds: val }));
  };

  const handlePresetPurse = (val) => {
    setCustomPurse(false);
    setFormData((prev) => ({ ...prev, purseAmountCr: val }));
  };

  const handlePresetPlayerCount = (val) => {
    setCustomPlayerCount(false);
    setFormData((prev) => ({ ...prev, auctionPlayerCount: val }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (formData.maxTeams < formData.plannedParticipants) {
      setError(`Maximum member limit (${formData.maxTeams}) cannot be less than planned participants (${formData.plannedParticipants})!`);
      setLoading(false);
      return;
    }

    if (formData.auctionPlayerCount !== null && formData.auctionPlayerCount !== undefined) {
      const count = Number(formData.auctionPlayerCount);
      if (isNaN(count) || count < 1) {
        setError('Auction player count must be at least 1.');
        setLoading(false);
        return;
      }
      if (totalAvailablePlayers && count > totalAvailablePlayers) {
        setError(`Auction player count (${count}) cannot exceed total available players (${totalAvailablePlayers}).`);
        setLoading(false);
        return;
      }
    }

    try {
      const payload = {
        ...formData,
        auctionPlayerCount: formData.auctionPlayerCount ? Number(formData.auctionPlayerCount) : null,
      };
      const res = await leagueAPI.createLeague(payload);
      if (res.success && res.data) {
        setCreatedLeague(res.data);
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to create league';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCode = () => {
    if (createdLeague?.invitationCode) {
      navigator.clipboard.writeText(createdLeague.invitationCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleFinish = () => {
    if (createdLeague) {
      onLeagueCreated(createdLeague);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-[#121829] border border-slate-800 rounded-3xl w-full max-w-xl overflow-hidden shadow-2xl relative">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-800/80 bg-slate-900/40">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-purple-900/50 border border-purple-700/50 flex items-center justify-center text-amber-400 shadow-lg shadow-purple-500/20">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight">Create Private League</h3>
              <p className="text-xs text-slate-400">Configure participants, team purse &amp; auction clock</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error notification */}
        {error && (
          <div className="mx-6 mt-4 p-3.5 bg-rose-950/40 border border-rose-900/60 rounded-xl text-rose-300 text-xs flex items-center space-x-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Success / Invite Code Screen */}
        {createdLeague ? (
          <div className="p-8 text-center space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 mx-auto shadow-xl shadow-amber-500/10">
              <Sparkles className="w-8 h-8" />
            </div>

            <div>
              <h4 className="text-xl font-extrabold text-white">League Created Successfully!</h4>
              <p className="text-sm text-slate-400 mt-1">
                You are the <span className="text-amber-400 font-bold">Super Admin</span> of <span className="text-white font-semibold">{createdLeague.name}</span>.
              </p>
            </div>

            {/* Invite Code Box */}
            <div className="p-5 bg-slate-900/90 border border-purple-500/40 rounded-2xl max-w-sm mx-auto shadow-lg">
              <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400 block mb-1">
                Private League Invitation Code
              </span>
              <div className="text-3xl font-black font-mono tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-purple-400 my-2">
                {createdLeague.invitationCode}
              </div>
              <p className="text-[11px] text-slate-500">
                Share this unique 6-character code with your friends to join.
              </p>
            </div>

            {/* Copy Button */}
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleCopyCode}
                className="py-2.5 px-6 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition flex items-center gap-2 shadow-lg shadow-purple-600/30"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied to Clipboard!' : 'Copy Invite Code'}</span>
              </button>

              <button
                type="button"
                onClick={handleFinish}
                className="py-2.5 px-6 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition flex items-center gap-2"
              >
                <span>Enter League</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          /* Form Screen */
          <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
            
            {/* A. League Name */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                League Name
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                placeholder="e.g. CricAuction Champions League 2026"
                className="w-full px-4 py-2.5 bg-slate-900/90 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition"
              />
            </div>

            {/* B. Number of Friends / Teams */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-purple-400" />
                  Planned Friends / Teams
                </label>
                <span className="text-xs font-bold font-mono text-purple-300">
                  {formData.plannedParticipants} Franchises
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {[2, 3, 4, 5, 6, 8].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handlePresetParticipants(num)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                      !customParticipants && formData.plannedParticipants === num
                        ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30 border border-purple-500'
                        : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                    }`}
                  >
                    {num} Teams
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setCustomParticipants(true)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    customParticipants
                      ? 'bg-purple-600 text-white border border-purple-500'
                      : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  Custom
                </button>
              </div>
              {customParticipants && (
                <input
                  type="number"
                  min="2"
                  max="20"
                  value={formData.plannedParticipants}
                  onChange={(e) => {
                    const val = parseInt(e.target.value) || 2;
                    setFormData((prev) => ({
                      ...prev,
                      plannedParticipants: val,
                      maxTeams: Math.max(prev.maxTeams, val),
                    }));
                  }}
                  className="mt-2 w-full px-3 py-1.5 bg-slate-900 border border-purple-500/50 rounded-lg text-sm text-white font-mono"
                  placeholder="Enter custom participant count (2-20)"
                />
              )}
            </div>

            {/* C. Maximum Members Limit */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Maximum Member Capacity
                </label>
                <span className="text-xs font-bold font-mono text-amber-400">
                  Cap: {formData.maxTeams} Max
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {[4, 6, 8, 10, 12].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handlePresetMaxMembers(num)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                      !customMaxMembers && formData.maxTeams === num
                        ? 'bg-amber-500 text-black shadow-md shadow-amber-500/30'
                        : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                    }`}
                  >
                    Max {num}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setCustomMaxMembers(true)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    customMaxMembers
                      ? 'bg-amber-500 text-black'
                      : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  Custom
                </button>
              </div>
              {customMaxMembers && (
                <input
                  type="number"
                  min={formData.plannedParticipants}
                  max="30"
                  value={formData.maxTeams}
                  onChange={(e) => setFormData({ ...formData, maxTeams: parseInt(e.target.value) || formData.plannedParticipants })}
                  className="mt-2 w-full px-3 py-1.5 bg-slate-900 border border-amber-500/50 rounded-lg text-sm text-white font-mono"
                  placeholder={`Min ${formData.plannedParticipants} up to 30`}
                />
              )}
            </div>

            {/* D. Purse Per Team & E. Auction Clock */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Purse */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                  Purse Per Team (₹ Cr)
                </label>
                <div className="flex gap-2">
                  {[80, 100, 120].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => handlePresetPurse(amt)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition ${
                        !customPurse && formData.purseAmountCr === amt
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
                      }`}
                    >
                      ₹{amt}Cr
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setCustomPurse(true)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                      customPurse
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-900 text-slate-400 border border-slate-800'
                    }`}
                  >
                    Custom
                  </button>
                </div>
                {customPurse && (
                  <input
                    type="number"
                    min="50"
                    max="250"
                    step="5"
                    value={formData.purseAmountCr}
                    onChange={(e) => setFormData({ ...formData, purseAmountCr: parseFloat(e.target.value) || 100 })}
                    className="mt-2 w-full px-3 py-1.5 bg-slate-900 border border-emerald-500/50 rounded-lg text-sm text-white font-mono"
                  />
                )}
              </div>

              {/* Auction Clock */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  Auction Clock (Seconds)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[10, 15, 20, 30, 45, 60].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => handlePresetTimer(sec)}
                      className={`px-2 py-1 rounded-lg text-xs font-bold transition ${
                        !customTimer && formData.auctionTimerSeconds === sec
                          ? 'bg-amber-500 text-black font-extrabold'
                          : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setCustomTimer(true)}
                    className={`px-2 py-1 rounded-lg text-xs font-bold transition ${
                      customTimer ? 'bg-amber-500 text-black' : 'bg-slate-900 text-slate-400 border border-slate-800'
                    }`}
                  >
                    Custom
                  </button>
                </div>
                {customTimer && (
                  <input
                    type="number"
                    min="5"
                    max="120"
                    value={formData.auctionTimerSeconds}
                    onChange={(e) => setFormData({ ...formData, auctionTimerSeconds: parseInt(e.target.value) || 20 })}
                    className="mt-2 w-full px-3 py-1.5 bg-slate-900 border border-amber-500/50 rounded-lg text-sm text-white font-mono"
                    placeholder="e.g. 25"
                  />
                )}
              </div>
            </div>

            {/* Auction Player Pool Selection */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Shuffle className="w-3.5 h-3.5 text-purple-400" />
                  Auction Player Pool
                </label>
                <span className="text-xs font-bold font-mono text-purple-300">
                  {formData.auctionPlayerCount == null
                    ? `All${totalAvailablePlayers ? ` (${totalAvailablePlayers})` : ''}`
                    : `${formData.auctionPlayerCount} Players`}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handlePresetPlayerCount(null)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    !customPlayerCount && formData.auctionPlayerCount == null
                      ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30 border border-purple-500'
                      : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  All{totalAvailablePlayers ? ` (${totalAvailablePlayers})` : ''}
                </button>
                {[100, 150, 200]
                  .filter((num) => !totalAvailablePlayers || num < totalAvailablePlayers)
                  .map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handlePresetPlayerCount(num)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                        !customPlayerCount && formData.auctionPlayerCount === num
                          ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30 border border-purple-500'
                          : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                      }`}
                    >
                      {num} Players
                    </button>
                  ))}
                <button
                  type="button"
                  onClick={() => {
                    setCustomPlayerCount(true);
                    if (formData.auctionPlayerCount == null) {
                      setFormData((prev) => ({
                        ...prev,
                        auctionPlayerCount: totalAvailablePlayers ? Math.min(100, totalAvailablePlayers) : 100,
                      }));
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    customPlayerCount
                      ? 'bg-purple-600 text-white border border-purple-500'
                      : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  Custom
                </button>
              </div>
              {customPlayerCount && (
                <input
                  type="number"
                  min="1"
                  max={totalAvailablePlayers || 500}
                  value={formData.auctionPlayerCount ?? ''}
                  onChange={(e) => {
                    const val = e.target.value === '' ? null : parseInt(e.target.value, 10);
                    setFormData((prev) => ({
                      ...prev,
                      auctionPlayerCount: isNaN(val) ? null : val,
                    }));
                  }}
                  className="mt-2 w-full px-3 py-1.5 bg-slate-900 border border-purple-500/50 rounded-lg text-sm text-white font-mono"
                  placeholder={`Enter player count (1-${totalAvailablePlayers || 500})`}
                />
              )}
              <p className="mt-1.5 text-[11px] text-slate-500">
                Selected players are randomly shuffled before the auction begins.
              </p>
            </div>

            {/* F. Your Custom Franchise */}
            <div className="pt-4 border-t border-slate-800/80">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-3 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" />
                Your Custom Franchise (Creator)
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
                    onChange={(e) => setFormData({ ...formData, franchiseName: e.target.value })}
                    required
                    placeholder="e.g. Mumbai Masters"
                    className="w-full px-4 py-2 bg-slate-900/90 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-purple-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Code (2-5 Chars)
                  </label>
                  <input
                    type="text"
                    name="franchiseShortCode"
                    value={formData.franchiseShortCode}
                    onChange={(e) => setFormData({ ...formData, franchiseShortCode: e.target.value.toUpperCase() })}
                    required
                    maxLength={5}
                    placeholder="MM"
                    className="w-full px-4 py-2 bg-slate-900/90 border border-slate-800 rounded-xl text-sm text-white uppercase focus:outline-none focus:border-purple-500 transition font-mono"
                  />
                </div>
              </div>
            </div>

            {/* G. Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-purple-600 via-indigo-600 to-amber-500 hover:from-purple-500 hover:to-amber-400 text-white font-extrabold rounded-xl text-sm shadow-xl shadow-purple-600/30 flex items-center justify-center space-x-2 transition disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <span>Generate Invite Code &amp; Create League</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
