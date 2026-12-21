import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  Crown,
  Search,
  Shield,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
} from 'lucide-react';
import { adminAPI, leagueAPI, playerAPI } from '../api/client';

export const AdminSquadSwapPage = () => {
  const [leagues, setLeagues] = useState([]);
  const [selectedLeagueId, setSelectedLeagueId] = useState('');
  const [franchises, setFranchises] = useState([]);
  const [selectedFranchiseId, setSelectedFranchiseId] = useState('');
  const [squadPlayers, setSquadPlayers] = useState([]);
  const [loadingLeagues, setLoadingLeagues] = useState(true);
  const [loadingSquad, setLoadingSquad] = useState(false);

  // Replace modal state
  const [replacingItem, setReplacingItem] = useState(null);
  const [cataloguePlayers, setCataloguePlayers] = useState([]);
  const [catalogueSearch, setCatalogueSearch] = useState('');
  const [catalogueLoading, setCatalogueLoading] = useState(false);
  const [selectedNewPlayerId, setSelectedNewPlayerId] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [ownedPlayerIds, setOwnedPlayerIds] = useState(new Set());

  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const loadLeagues = async () => {
      try {
        setLoadingLeagues(true);
        const res = await adminAPI.getAllLeagues();
        if (res?.success && Array.isArray(res.data)) {
          setLeagues(res.data);
          if (res.data.length > 0) {
            setSelectedLeagueId(res.data[0].id);
          }
        }
      } catch (err) {
        setErrorMsg(err?.response?.data?.message || 'Failed to load leagues');
      } finally {
        setLoadingLeagues(false);
      }
    };
    loadLeagues();
  }, []);

  useEffect(() => {
    if (!selectedLeagueId) {
      setFranchises([]);
      setSelectedFranchiseId('');
      setOwnedPlayerIds(new Set());
      return;
    }

    const loadLeagueFranchises = async () => {
      try {
        const res = await leagueAPI.getLeagueDetails(selectedLeagueId);
        if (res?.success && res.data?.franchises) {
          setFranchises(res.data.franchises);
          if (res.data.franchises.length > 0) {
            setSelectedFranchiseId(res.data.franchises[0].id);
          } else {
            setSelectedFranchiseId('');
          }

          // Gather owned player IDs across all franchises in this league
          const owned = new Set();
          await Promise.all(
            res.data.franchises.map(async (f) => {
              try {
                const pRes = await adminAPI.getFranchisePlayers(f.id);
                if (pRes?.success && Array.isArray(pRes.data)) {
                  pRes.data.forEach((p) => owned.add(p.playerId));
                }
              } catch {
                // ignore
              }
            })
          );
          setOwnedPlayerIds(owned);
        }
      } catch (err) {
        setErrorMsg(err?.response?.data?.message || 'Failed to load league franchises');
      }
    };
    loadLeagueFranchises();
  }, [selectedLeagueId]);

  const loadFranchiseSquad = async (franchiseId) => {
    if (!franchiseId) {
      setSquadPlayers([]);
      return;
    }
    try {
      setLoadingSquad(true);
      const res = await adminAPI.getFranchisePlayers(franchiseId);
      if (res?.success && Array.isArray(res.data)) {
        setSquadPlayers(res.data);
      } else {
        setSquadPlayers([]);
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to load franchise squad');
    } finally {
      setLoadingSquad(false);
    }
  };

  useEffect(() => {
    loadFranchiseSquad(selectedFranchiseId);
  }, [selectedFranchiseId]);

  const searchCatalogue = async (searchText) => {
    try {
      setCatalogueLoading(true);
      const res = await playerAPI.getPlayers({
        search: searchText || undefined,
        size: 60,
        sortBy: 'fullName',
        sortDir: 'asc',
      });
      if (res?.success && res.data?.content) {
        setCataloguePlayers(res.data.content);
      }
    } catch (err) {
      console.error('Failed to search players', err);
    } finally {
      setCatalogueLoading(false);
    }
  };

  const openReplaceModal = (item) => {
    setReplacingItem(item);
    setSelectedNewPlayerId('');
    setCustomPrice('');
    setCatalogueSearch('');
    setErrorMsg('');
    searchCatalogue('');
  };

  useEffect(() => {
    if (!replacingItem) return;
    const timer = setTimeout(() => {
      searchCatalogue(catalogueSearch);
    }, 250);
    return () => clearTimeout(timer);
  }, [catalogueSearch, replacingItem]);

  const handleConfirmReplace = async (e) => {
    e.preventDefault();
    if (!replacingItem || !selectedNewPlayerId) return;

    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const payload = {
        newPlayerId: selectedNewPlayerId,
        newPurchasePriceCr: customPrice !== '' ? Number(customPrice) : null,
      };
      const res = await adminAPI.replaceFranchisePlayer(
        replacingItem.franchiseId,
        replacingItem.purchaseId,
        payload
      );
      if (res?.success && res.data) {
        setSuccessMsg(
          `Silently replaced "${replacingItem.playerName}" with "${res.data.playerName}" in ${res.data.franchiseName} (${res.data.franchiseShortCode}).`
        );
        setOwnedPlayerIds((prev) => {
          const next = new Set(prev);
          next.delete(replacingItem.playerId);
          next.add(res.data.playerId);
          return next;
        });
        setReplacingItem(null);
        await loadFranchiseSquad(selectedFranchiseId);
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to replace player');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedFranchise = franchises.find((f) => f.id === selectedFranchiseId);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 text-slate-100 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-white mb-2 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Admin Dashboard</span>
          </Link>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-black font-black text-[10px] uppercase tracking-wider flex items-center gap-1">
              <Crown className="w-3 h-3 fill-black" /> Super Admin Exclusive
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Franchise Player Replacement
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Silently replace any player in any franchise squad directly from the Admin Panel. No notifications or broadcasts are sent to franchise owners.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadFranchiseSquad(selectedFranchiseId)}
          className="self-start sm:self-center px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Squad</span>
        </button>
      </div>

      {/* Status messages */}
      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-700/60 text-emerald-300 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg('')} className="text-emerald-200 hover:text-white">✕</button>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800/60 text-rose-300 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg('')} className="text-rose-200 hover:text-white">✕</button>
        </div>
      )}

      {/* Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#121829] border border-slate-800 rounded-2xl p-5 shadow-xl">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
            Select League
          </label>
          <select
            value={selectedLeagueId}
            onChange={(e) => setSelectedLeagueId(e.target.value)}
            disabled={loadingLeagues}
            className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-500"
          >
            {leagues.length === 0 && <option value="">No leagues available</option>}
            {leagues.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name} ({l.invitationCode})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
            Select Franchise
          </label>
          <select
            value={selectedFranchiseId}
            onChange={(e) => setSelectedFranchiseId(e.target.value)}
            disabled={franchises.length === 0}
            className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-amber-500"
          >
            {franchises.length === 0 && <option value="">No franchises in league</option>}
            {franchises.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.shortCode}) — @{f.ownerUsername} — ₹{f.remainingPurseCr} Cr left
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Franchise Squad Table */}
      <div className="bg-[#121829] border border-slate-800 rounded-2xl p-5 shadow-xl">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-black text-white">
              {selectedFranchise ? `${selectedFranchise.name} (${selectedFranchise.shortCode})` : 'Franchise Squad'}
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-400">
            {squadPlayers.length} purchased player{squadPlayers.length === 1 ? '' : 's'}
          </span>
        </div>

        {loadingSquad ? (
          <div className="py-12 text-center text-xs text-slate-400">Loading franchise squad...</div>
        ) : squadPlayers.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500">
            This franchise has not purchased any players yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {squadPlayers.map((item) => (
              <div
                key={item.purchaseId}
                className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-3 hover:border-amber-500/40 transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={item.imageUrl}
                    alt={item.playerName}
                    className="w-10 h-10 rounded-xl object-cover bg-slate-800 border border-slate-700 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{item.playerName}</p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {item.playerRole} • {item.iplTeam || item.country}
                    </p>
                    <p className="text-[11px] font-mono text-amber-400 font-bold">
                      ₹{item.purchasePriceCr} Cr
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openReplaceModal(item)}
                  className="px-2.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-bold flex items-center gap-1 shrink-0 transition"
                >
                  <ArrowLeftRight className="w-3 h-3" />
                  <span>Replace</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Silent Replace Modal */}
      {replacingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#121829] border border-slate-800 rounded-3xl w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-slate-800/80 bg-slate-900/50">
              <div>
                <h3 className="text-base font-black text-white flex items-center gap-2">
                  <ArrowLeftRight className="w-4 h-4 text-amber-400" />
                  <span>Silently Replace Player</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Replacing <span className="text-white font-bold">{replacingItem.playerName}</span> in{' '}
                  <span className="text-amber-400 font-bold">{replacingItem.franchiseName}</span> (no alert sent).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReplacingItem(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmReplace} className="p-5 flex-1 overflow-y-auto space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Search Replacement Player
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={catalogueSearch}
                    onChange={(e) => setCatalogueSearch(e.target.value)}
                    placeholder="Type player name..."
                    className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                {catalogueLoading ? (
                  <p className="text-center text-xs text-slate-400 py-8">Searching players...</p>
                ) : cataloguePlayers.length === 0 ? (
                  <p className="text-center text-xs text-slate-500 py-8">No matching players found.</p>
                ) : (
                  cataloguePlayers.map((p) => {
                    const isAlreadyOwned = ownedPlayerIds.has(p.id);
                    const isSelected = selectedNewPlayerId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={isAlreadyOwned}
                        onClick={() => setSelectedNewPlayerId(p.id)}
                        className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between transition ${
                          isSelected
                            ? 'bg-purple-950/60 border-purple-500 text-white'
                            : isAlreadyOwned
                              ? 'bg-slate-950/40 border-slate-800/50 text-slate-500 opacity-50 cursor-not-allowed'
                              : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={p.imageUrl}
                            alt={p.fullName}
                            className="w-8 h-8 rounded-lg object-cover bg-slate-800 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate">{p.fullName}</p>
                            <p className="text-[10px] text-slate-400 truncate">
                              {p.playerRole} • {p.iplTeam || p.country} • Base ₹{p.basePriceCr} Cr
                            </p>
                          </div>
                        </div>
                        {isAlreadyOwned ? (
                          <span className="text-[10px] font-bold uppercase text-rose-400 shrink-0">Owned</span>
                        ) : isSelected ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : null}
                      </button>
                    );
                  })
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Optional New Price (₹ Cr)
                </label>
                <input
                  type="number"
                  step="0.10"
                  min="0"
                  value={customPrice}
                  onChange={(e) => setCustomPrice(e.target.value)}
                  placeholder={`Leave blank to keep ₹${replacingItem.purchasePriceCr} Cr & purse unchanged`}
                  className="w-full px-3.5 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={() => setReplacingItem(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!selectedNewPlayerId || submitting}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black disabled:opacity-40 transition"
                >
                  {submitting ? 'Replacing...' : 'Confirm Silent Replace'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSquadSwapPage;
