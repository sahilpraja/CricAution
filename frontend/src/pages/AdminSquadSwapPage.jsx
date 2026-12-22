import React, { useState, useEffect, useMemo } from 'react';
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
  UserPlus,
  Wallet,
} from 'lucide-react';
import { adminAPI, leagueAPI } from '../api/client';

export const AdminSquadSwapPage = () => {
  const [leagues, setLeagues] = useState([]);
  const [selectedLeagueId, setSelectedLeagueId] = useState('');
  const [franchises, setFranchises] = useState([]);
  const [selectedFranchiseId, setSelectedFranchiseId] = useState('');
  const [squadPlayers, setSquadPlayers] = useState([]);
  const [loadingLeagues, setLoadingLeagues] = useState(true);
  const [loadingSquad, setLoadingSquad] = useState(false);

  // Full catalogue cache for instant reliable search across ALL players
  const [allPlayers, setAllPlayers] = useState([]);
  const [catalogueLoading, setCatalogueLoading] = useState(false);

  // Modal state ('replace' | 'add' | null)
  const [modalMode, setModalMode] = useState(null);
  const [replacingItem, setReplacingItem] = useState(null);
  const [catalogueSearch, setCatalogueSearch] = useState('');
  const [selectedNewPlayerId, setSelectedNewPlayerId] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const [deductFromPurse, setDeductFromPurse] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [ownedPlayerIds, setOwnedPlayerIds] = useState(new Set());

  // Adjust purse modal state
  const [isPurseModalOpen, setIsPurseModalOpen] = useState(false);
  const [purseMode, setPurseMode] = useState('REDUCE'); // REDUCE | ADD | SET
  const [purseAmount, setPurseAmount] = useState('');
  const [purseSubmitting, setPurseSubmitting] = useState(false);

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

  const loadAllPlayers = async () => {
    try {
      setCatalogueLoading(true);
      const res = await adminAPI.getAllPlayers();
      if (res?.success && Array.isArray(res.data)) {
        setAllPlayers(res.data);
      }
    } catch (err) {
      console.error('Failed to load full player catalogue', err);
      setErrorMsg(err?.response?.data?.message || 'Failed to load players');
    } finally {
      setCatalogueLoading(false);
    }
  };

  useEffect(() => {
    loadAllPlayers();
  }, []);

  const loadLeagueFranchises = async (leagueId, keepFranchiseId = null) => {
    if (!leagueId) {
      setFranchises([]);
      setSelectedFranchiseId('');
      setOwnedPlayerIds(new Set());
      return;
    }

    try {
      const res = await leagueAPI.getLeagueDetails(leagueId);
      if (res?.success && res.data?.franchises) {
        setFranchises(res.data.franchises);
        if (keepFranchiseId && res.data.franchises.some((f) => f.id === keepFranchiseId)) {
          setSelectedFranchiseId(keepFranchiseId);
        } else if (res.data.franchises.length > 0) {
          setSelectedFranchiseId(res.data.franchises[0].id);
        } else {
          setSelectedFranchiseId('');
        }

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

  useEffect(() => {
    loadLeagueFranchises(selectedLeagueId);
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

  const filteredCataloguePlayers = useMemo(() => {
    const term = catalogueSearch.trim().toLowerCase();
    if (!term) return allPlayers;
    return allPlayers.filter((p) => {
      const name = (p.fullName || '').toLowerCase();
      const team = (p.iplTeam || '').toLowerCase();
      const country = (p.country || '').toLowerCase();
      const role = (p.playerRole || '').toLowerCase().replace(/_/g, ' ');
      return name.includes(term) || team.includes(term) || country.includes(term) || role.includes(term);
    });
  }, [allPlayers, catalogueSearch]);

  const openReplaceModal = (item) => {
    setModalMode('replace');
    setReplacingItem(item);
    setSelectedNewPlayerId('');
    setCustomPrice('');
    setDeductFromPurse(true);
    setCatalogueSearch('');
    setErrorMsg('');
    if (allPlayers.length === 0) {
      loadAllPlayers();
    }
  };

  const openAddModal = () => {
    setModalMode('add');
    setReplacingItem(null);
    setSelectedNewPlayerId('');
    setCustomPrice('');
    setDeductFromPurse(true);
    setCatalogueSearch('');
    setErrorMsg('');
    if (allPlayers.length === 0) {
      loadAllPlayers();
    }
  };

  const closeModal = () => {
    setModalMode(null);
    setReplacingItem(null);
    setSelectedNewPlayerId('');
    setCustomPrice('');
    setDeductFromPurse(true);
  };

  const handleConfirmSubmit = async (e) => {
    e.preventDefault();
    if (!selectedNewPlayerId || !selectedFranchiseId) return;

    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      if (modalMode === 'replace' && replacingItem) {
        const payload = {
          newPlayerId: selectedNewPlayerId,
          newPurchasePriceCr: customPrice !== '' ? Number(customPrice) : null,
          deductFromPurse,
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
          closeModal();
          await Promise.all([
            loadFranchiseSquad(selectedFranchiseId),
            loadLeagueFranchises(selectedLeagueId, selectedFranchiseId),
          ]);
        }
      } else if (modalMode === 'add') {
        const payload = {
          playerId: selectedNewPlayerId,
          purchasePriceCr: customPrice !== '' ? Number(customPrice) : null,
          deductFromPurse,
        };
        const res = await adminAPI.addFranchisePlayer(selectedFranchiseId, payload);
        if (res?.success && res.data) {
          setSuccessMsg(
            `Silently added "${res.data.playerName}" to ${res.data.franchiseName} (${res.data.franchiseShortCode}) at ₹${res.data.purchasePriceCr} Cr.`
          );
          closeModal();
          await Promise.all([
            loadFranchiseSquad(selectedFranchiseId),
            loadLeagueFranchises(selectedLeagueId, selectedFranchiseId),
          ]);
        }
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || (modalMode === 'add' ? 'Failed to add player' : 'Failed to replace player'));
    } finally {
      setSubmitting(false);
    }
  };

  const selectedLeague = leagues.find((l) => l.id === selectedLeagueId);
  const selectedFranchise = franchises.find((f) => f.id === selectedFranchiseId);
  const maxSquadSize = selectedLeague?.maxSquadSize || 25;
  const isSquadFull = squadPlayers.length >= maxSquadSize;
  const selectedPlayerObj = allPlayers.find((p) => p.id === selectedNewPlayerId);

  const handleAdjustPurse = async (e) => {
    e.preventDefault();
    if (!selectedFranchiseId || purseAmount === '') return;
    const numericAmount = Number(purseAmount);
    if (isNaN(numericAmount) || numericAmount < 0) {
      setErrorMsg('Please enter a valid non-negative amount.');
      return;
    }

    setPurseSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await adminAPI.adjustFranchisePurse(selectedFranchiseId, {
        amountCr: numericAmount,
        mode: purseMode,
      });
      if (res?.success && res.data) {
        setSuccessMsg(
          `Updated purse for ${res.data.name} (${res.data.shortCode}) to ₹${res.data.remainingPurseCr} Cr.`
        );
        setIsPurseModalOpen(false);
        setPurseAmount('');
        await loadLeagueFranchises(selectedLeagueId, selectedFranchiseId);
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Failed to adjust franchise purse');
    } finally {
      setPurseSubmitting(false);
    }
  };

  const currentPurseVal = Number(selectedFranchise?.remainingPurseCr ?? 0);
  const parsedPurseInput = purseAmount === '' ? null : Number(purseAmount);
  const previewPurseVal =
    parsedPurseInput === null || isNaN(parsedPurseInput)
      ? null
      : purseMode === 'REDUCE'
        ? currentPurseVal - parsedPurseInput
        : purseMode === 'ADD'
          ? currentPurseVal + parsedPurseInput
          : parsedPurseInput;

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
            Franchise Squad Manager
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Silently add or replace players in any franchise squad directly from the Admin Panel. No notifications or broadcasts are sent to franchise owners.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          <button
            type="button"
            disabled={!selectedFranchiseId}
            onClick={() => {
              setPurseMode('REDUCE');
              setPurseAmount('');
              setErrorMsg('');
              setIsPurseModalOpen(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-black text-xs font-black flex items-center gap-1.5 transition"
            title="Manually reduce, add, or set franchise remaining funds"
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>Adjust Purse</span>
          </button>

          <button
            type="button"
            disabled={!selectedFranchiseId || isSquadFull}
            onClick={openAddModal}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center gap-1.5 transition"
            title={isSquadFull ? `Squad is full (${squadPlayers.length}/${maxSquadSize})` : 'Silently add a player to this franchise'}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{isSquadFull ? 'Squad Full' : 'Add Player'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              loadFranchiseSquad(selectedFranchiseId);
              loadAllPlayers();
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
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
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-800/80">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-black text-white">
              {selectedFranchise ? `${selectedFranchise.name} (${selectedFranchise.shortCode})` : 'Franchise Squad'}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            {selectedFranchise && (
              <span className="text-xs font-mono font-bold text-amber-400">
                Purse: ₹{selectedFranchise.remainingPurseCr} Cr
              </span>
            )}
            <span className={`text-xs font-mono font-bold ${isSquadFull ? 'text-rose-400' : 'text-emerald-400'}`}>
              Squad: {squadPlayers.length} / {maxSquadSize}
            </span>
            <span className="text-xs font-mono text-slate-500 hidden sm:inline">
              Pool: {allPlayers.length} total players
            </span>
          </div>
        </div>

        {loadingSquad ? (
          <div className="py-12 text-center text-xs text-slate-400">Loading franchise squad...</div>
        ) : squadPlayers.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <p className="text-xs text-slate-500">This franchise has not purchased any players yet.</p>
            {selectedFranchiseId && !isSquadFull && (
              <button
                type="button"
                onClick={openAddModal}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Add First Player</span>
              </button>
            )}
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

      {/* Silent Add / Replace Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#121829] border border-slate-800 rounded-3xl w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-slate-800/80 bg-slate-900/50">
              <div>
                <h3 className="text-base font-black text-white flex items-center gap-2">
                  {modalMode === 'add' ? (
                    <>
                      <UserPlus className="w-4 h-4 text-emerald-400" />
                      <span>Silently Add Player</span>
                    </>
                  ) : (
                    <>
                      <ArrowLeftRight className="w-4 h-4 text-amber-400" />
                      <span>Silently Replace Player</span>
                    </>
                  )}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {modalMode === 'add' ? (
                    <>
                      Adding directly to <span className="text-amber-400 font-bold">{selectedFranchise?.name}</span> ({squadPlayers.length}/{maxSquadSize} filled, no alert sent).
                    </>
                  ) : (
                    <>
                      Replacing <span className="text-white font-bold">{replacingItem?.playerName}</span> in{' '}
                      <span className="text-amber-400 font-bold">{replacingItem?.franchiseName}</span> (no alert sent).
                    </>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmSubmit} className="p-5 flex-1 overflow-y-auto space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Search All Players
                  </label>
                  <span className="text-[11px] font-mono text-slate-400">
                    Showing {filteredCataloguePlayers.length} of {allPlayers.length}
                  </span>
                </div>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={catalogueSearch}
                    onChange={(e) => setCatalogueSearch(e.target.value)}
                    placeholder="Search by name, IPL team, country, or role..."
                    className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-purple-500"
                    autoFocus
                  />
                </div>
              </div>

              <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                {catalogueLoading ? (
                  <p className="text-center text-xs text-slate-400 py-8">Loading all players...</p>
                ) : filteredCataloguePlayers.length === 0 ? (
                  <p className="text-center text-xs text-slate-500 py-8">No matching players found.</p>
                ) : (
                  filteredCataloguePlayers.map((p) => {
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

              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    {modalMode === 'add' ? 'Purchase Price (₹ Cr, optional)' : 'Optional New Price (₹ Cr)'}
                  </label>
                  <input
                    type="number"
                    step="0.10"
                    min="0"
                    value={customPrice}
                    onChange={(e) => setCustomPrice(e.target.value)}
                    placeholder={
                      modalMode === 'add'
                        ? `Leave blank to use base price${selectedPlayerObj ? ` (₹${selectedPlayerObj.basePriceCr} Cr)` : ''}`
                        : `Leave blank to use base price${selectedPlayerObj ? ` (₹${selectedPlayerObj.basePriceCr} Cr)` : ''}`
                    }
                    className="w-full px-3.5 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={deductFromPurse}
                    onChange={(e) => setDeductFromPurse(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-900 text-amber-500 focus:ring-amber-500"
                  />
                  <span>
                    {modalMode === 'add'
                      ? `Deduct price from franchise remaining purse (₹${selectedFranchise?.remainingPurseCr} Cr left)`
                      : `Adjust franchise purse (refund ₹${replacingItem?.purchasePriceCr} Cr & deduct new price)`}
                  </span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!selectedNewPlayerId || submitting}
                  className={`px-5 py-2 rounded-xl text-xs font-black disabled:opacity-40 transition ${
                    modalMode === 'add'
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-black'
                      : 'bg-amber-500 hover:bg-amber-400 text-black'
                  }`}
                >
                  {submitting
                    ? modalMode === 'add' ? 'Adding...' : 'Replacing...'
                    : modalMode === 'add' ? 'Confirm Silent Add' : 'Confirm Silent Replace'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Manual Purse Adjustment Modal */}
      {isPurseModalOpen && selectedFranchise && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#121829] border border-slate-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-slate-800/80 bg-slate-900/50">
              <div>
                <h3 className="text-base font-black text-white flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-amber-400" />
                  <span>Adjust Franchise Purse</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {selectedFranchise.name} ({selectedFranchise.shortCode}) • Current:{' '}
                  <span className="font-mono font-bold text-amber-400">₹{selectedFranchise.remainingPurseCr} Cr</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPurseModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAdjustPurse} className="p-5 space-y-4">
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'REDUCE', label: 'Reduce (-)' },
                  { id: 'ADD', label: 'Add (+)' },
                  { id: 'SET', label: 'Set Exact' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPurseMode(opt.id)}
                    className={`py-2 px-2 rounded-xl text-xs font-bold border transition ${
                      purseMode === opt.id
                        ? opt.id === 'REDUCE'
                          ? 'bg-rose-600 border-rose-500 text-white'
                          : opt.id === 'ADD'
                            ? 'bg-emerald-600 border-emerald-500 text-white'
                            : 'bg-amber-500 border-amber-400 text-black'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Amount (₹ Cr)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={purseAmount}
                  onChange={(e) => setPurseAmount(e.target.value)}
                  placeholder={purseMode === 'REDUCE' ? 'e.g. 5.00 to reduce' : purseMode === 'ADD' ? 'e.g. 5.00 to add' : 'e.g. 40.00'}
                  className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  autoFocus
                />
              </div>

              {previewPurseVal !== null && (
                <div className={`p-3 rounded-xl border text-xs font-mono flex items-center justify-between ${
                  previewPurseVal < 0
                    ? 'bg-rose-950/50 border-rose-800 text-rose-300'
                    : 'bg-slate-900/80 border-slate-800 text-slate-300'
                }`}>
                  <span>New Purse:</span>
                  <span className="font-bold">
                    ₹{currentPurseVal.toFixed(2)} Cr → ₹{previewPurseVal.toFixed(2)} Cr
                  </span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={() => setIsPurseModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={purseSubmitting || purseAmount === '' || (previewPurseVal !== null && previewPurseVal < 0)}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black disabled:opacity-40 transition"
                >
                  {purseSubmitting ? 'Updating...' : 'Apply Adjustment'}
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
