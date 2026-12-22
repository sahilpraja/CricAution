import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { auctionAPI, leagueAPI, playerAPI } from '../api/client';
import { useAuctionSocket } from '../hooks/useAuctionSocket';
import {
  Trophy,
  Play,
  Pause,
  RotateCcw,
  Clock,
  ArrowRight,
  TrendingUp,
  Shield,
  Coins,
  History,
  AlertCircle,
  Sparkles,
  ChevronRight,
  Radio,
  CheckCircle2,
  XCircle,
  Zap,
  Volume2,
  VolumeX,
  Search,
  PlusCircle,
  X,
  Gavel,
  Trash2,
  AlertTriangle,
  SkipForward,
} from 'lucide-react';

export const LiveAuctionPage = () => {
  const { leagueId } = useParams();
  const navigate = useNavigate();
  const { user, isSuperAdmin } = useAuth();

  const [auctionState, setAuctionState] = useState(null);
  const [leagueDetails, setLeagueDetails] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingAuction, setDeletingAuction] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(20);
  const [autoNextSeconds, setAutoNextSeconds] = useState(null);
  const [skipping, setSkipping] = useState(false);
  const [history, setHistory] = useState([]);
  const [activeTab, setActiveTab] = useState('bids'); // 'bids' or 'history'
  const [mobileSection, setMobileSection] = useState('auction'); // 'auction' | 'purses' | 'feed'
  const [loading, setLoading] = useState(true);
  const [bidding, setBidding] = useState(false);
  const [optingOut, setOptingOut] = useState(false);
  const [customBidAmount, setCustomBidAmount] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [actionMessage, setActionMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  // Nomination modal state
  const [isNominateModalOpen, setIsNominateModalOpen] = useState(false);
  const [cataloguePlayers, setCataloguePlayers] = useState([]);
  const [catalogueSearch, setCatalogueSearch] = useState('');
  const [catalogueLoading, setCatalogueLoading] = useState(false);

  // Web Audio Context for synthesized sound cues (no external audio files needed!)
  const audioCtxRef = useRef(null);

  const getAudioContext = () => {
    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  };

  const playSound = useCallback((type) => {
    if (!soundEnabled) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;

      if (type === 'bid') {
        // High-pitched crystal bell sound for incoming bid
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1760, ctx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.25, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
      } else if (type === 'sold') {
        // Gavel double strike sound
        [0, 0.18].forEach((delay) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(220, ctx.currentTime + delay);
          osc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + delay + 0.1);
          gain.gain.setValueAtTime(0.4, ctx.currentTime + delay);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.15);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + delay);
          osc.stop(ctx.currentTime + delay + 0.15);
        });
      } else if (type === 'tick') {
        // Urgent timer tick click
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(900, ctx.currentTime);
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.05);
      }
    } catch (e) {
      // Audio playback best effort
    }
  }, [soundEnabled]);

  // WebSocket update handlers
  const handleStateUpdate = useCallback((newState, eventType, message) => {
    if (eventType === 'AUCTION_DELETED') {
      navigate('/dashboard');
      return;
    }
    setAuctionState(newState);
    if (newState?.timerSecondsRemaining !== undefined) {
      setSecondsRemaining(newState.timerSecondsRemaining);
    }
    setAutoNextSeconds(newState?.autoNextSecondsRemaining ?? null);
    if (message) {
      setActionMessage(message);
      setTimeout(() => setActionMessage(null), 4000);
    }

    if (eventType === 'BID_PLACED') {
      playSound('bid');
    } else if (eventType === 'PLAYER_SOLD' || eventType === 'AUCTION_COMPLETED') {
      playSound('sold');
      fetchHistory();
    } else if (eventType === 'PLAYER_UNSOLD' || eventType === 'PLAYER_NOMINATED') {
      fetchHistory();
    }
  }, [playSound]);

  const handleTimerTick = useCallback((seconds, eventType) => {
    if (eventType === 'AUTO_NEXT_TICK') {
      setAutoNextSeconds(seconds);
      return;
    }
    setAutoNextSeconds(null);
    setSecondsRemaining(seconds);
    if (seconds <= 5 && seconds > 0) {
      playSound('tick');
    }
  }, [playSound]);

  const { connected } = useAuctionSocket(leagueId, handleStateUpdate, handleTimerTick);

  const fetchInitialState = async () => {
    setLoading(true);
    try {
      const [res, leagueRes] = await Promise.all([
        auctionAPI.getState(leagueId),
        leagueAPI.getLeagueDetails(leagueId).catch(() => null),
      ]);
      if (res.success && res.data) {
        setAuctionState(res.data);
        setSecondsRemaining(res.data.timerSecondsRemaining || 20);
        setAutoNextSeconds(res.data.autoNextSecondsRemaining ?? null);
      }
      if (leagueRes?.success && leagueRes.data) {
        setLeagueDetails(leagueRes.data);
      }
    } catch (err) {
      console.error('Failed to load auction state', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAuction = async () => {
    setDeletingAuction(true);
    setErrorMessage(null);
    try {
      const res = await auctionAPI.deleteAuction(leagueId);
      if (res?.success) {
        setIsDeleteModalOpen(false);
        navigate('/dashboard');
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || err.message || 'Failed to delete auction');
      setIsDeleteModalOpen(false);
    } finally {
      setDeletingAuction(false);
    }
  };

  const currentUserId = user?.userId || user?.id;
  const canDeleteAuction =
    isSuperAdmin || (leagueDetails?.createdById && currentUserId && leagueDetails.createdById === currentUserId);

  const fetchHistory = async () => {
    try {
      const res = await auctionAPI.getHistory(leagueId);
      if (res.success && res.data) {
        setHistory(res.data);
      }
    } catch (err) {
      console.error('Failed to load auction history', err);
    }
  };

  const fetchNominationCandidates = async () => {
    setCatalogueLoading(true);
    try {
      const res = await playerAPI.getPlayers({ size: 100, sortBy: 'basePriceCr', sortDir: 'desc' });
      if (res.success && res.data) {
        setCataloguePlayers(res.data.content || []);
      }
    } catch (err) {
      console.error('Failed to load catalogue', err);
    } finally {
      setCatalogueLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialState();
    fetchHistory();
  }, [leagueId]);

  // Actions
  const handleStartAuction = async () => {
    try {
      const res = await auctionAPI.start(leagueId);
      if (res.success) setAuctionState(res.data);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || err.message);
    }
  };

  const handlePauseAuction = async () => {
    try {
      const res = await auctionAPI.pause(leagueId);
      if (res.success) setAuctionState(res.data);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || err.message);
    }
  };

  const handleNominateNext = async () => {
    setErrorMessage(null);
    try {
      const res = await auctionAPI.nominateNext(leagueId);
      if (res.success) setAuctionState(res.data);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || err.message);
    }
  };

  const handleNominateSpecific = async (playerId) => {
    setErrorMessage(null);
    try {
      const res = await auctionAPI.nominate(leagueId, playerId);
      if (res.success) {
        setAuctionState(res.data);
        setIsNominateModalOpen(false);
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || err.message);
    }
  };

  const handlePlaceBid = async (amount) => {
    if (!auctionState?.currentLot?.lotId) return;
    setBidding(true);
    setErrorMessage(null);
    try {
      const res = await auctionAPI.placeBid(leagueId, auctionState.currentLot.lotId, amount);
      if (res.success) {
        setAuctionState(res.data);
        setCustomBidAmount('');
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || err.message);
    } finally {
      setBidding(false);
    }
  };

  const handleCustomBidSubmit = (e) => {
    e.preventDefault();
    const parsed = parseFloat(customBidAmount);
    if (!isNaN(parsed) && parsed > 0) {
      handlePlaceBid(parsed);
    }
  };

  const handleReAuction = async (itemOrLotId) => {
    const lotId = typeof itemOrLotId === 'string' ? itemOrLotId : itemOrLotId.lotId;
    if (typeof itemOrLotId === 'object' && itemOrLotId.status === 'SOLD') {
      const confirmed = window.confirm(
        `Re-auction ${itemOrLotId.player.fullName}?\n\n₹${itemOrLotId.finalPriceCr} Cr will be refunded back to ${itemOrLotId.winningFranchiseName} (${itemOrLotId.winningFranchiseShortCode})'s purse.`
      );
      if (!confirmed) return;
    }
    setErrorMessage(null);
    try {
      const res = await auctionAPI.reAuction(leagueId, lotId);
      if (res.success) {
        setAuctionState(res.data);
        fetchHistory();
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || err.message);
    }
  };

  const handleOptOut = async () => {
    if (!auctionState?.currentLot?.lotId) return;
    setOptingOut(true);
    setErrorMessage(null);
    try {
      const res = await auctionAPI.optOut(leagueId, auctionState.currentLot.lotId);
      if (res.success) {
        setAuctionState(res.data);
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || err.message);
    } finally {
      setOptingOut(false);
    }
  };

  const handleSkipPlayer = async () => {
    if (!auctionState?.currentLot?.lotId) return;
    setSkipping(true);
    setErrorMessage(null);
    try {
      const res = await auctionAPI.skip(leagueId, auctionState.currentLot.lotId);
      if (res.success) {
        setAuctionState(res.data);
        if (res.data?.timerSecondsRemaining !== undefined) {
          setSecondsRemaining(res.data.timerSecondsRemaining);
        }
        fetchHistory();
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || err.message);
    } finally {
      setSkipping(false);
    }
  };

  const currentLot = auctionState?.currentLot;
  const myFranchise = auctionState?.franchises?.find((f) => f.userId === currentUserId);
  const nextMinBid = currentLot?.nextMinimumBidCr || (currentLot?.currentBidCr ? currentLot.currentBidCr + 0.20 : 2.00);
  const activeBidderIds = currentLot?.activeBidderFranchiseIds || [];
  const optedOutIds = currentLot?.optedOutFranchiseIds || [];
  const maxActiveBidders = currentLot?.maxActiveBidders || 2;
  const isMyFranchiseLeading = Boolean(myFranchise && currentLot?.winningFranchiseId === myFranchise.id);
  const isMyFranchiseOptedOut = Boolean(myFranchise && optedOutIds.includes(myFranchise.id));
  const isMyFranchiseActiveBidder = Boolean(myFranchise && activeBidderIds.includes(myFranchise.id));
  const isBidderSlotsFull = activeBidderIds.length >= maxActiveBidders;
  const canReEnterAfterOptOut = isMyFranchiseOptedOut && !isBidderSlotsFull && !isMyFranchiseLeading;
  const isBidBlockedByRule = isMyFranchiseLeading || (isBidderSlotsFull && !isMyFranchiseActiveBidder);

  const getRoleBadge = (role) => {
    switch (role) {
      case 'BATTER':
        return { label: 'Batter', bg: 'bg-blue-950/80', text: 'text-blue-300', border: 'border-blue-700/60' };
      case 'BOWLER':
        return { label: 'Bowler', bg: 'bg-emerald-950/80', text: 'text-emerald-300', border: 'border-emerald-700/60' };
      case 'ALL_ROUNDER':
        return { label: 'All-Rounder', bg: 'bg-purple-950/80', text: 'text-purple-300', border: 'border-purple-700/60' };
      case 'WICKET_KEEPER':
        return { label: 'Wicket-Keeper', bg: 'bg-amber-950/80', text: 'text-amber-300', border: 'border-amber-700/60' };
      default:
        return { label: role, bg: 'bg-slate-900', text: 'text-slate-300', border: 'border-slate-800' };
    }
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-73px)] bg-[#0a0e1a] flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 border-3 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-400 text-sm">Entering live auction arena...</p>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-73px)] bg-[#070d19] text-slate-100 p-3 sm:p-4 md:p-6 space-y-4">
      {/* Top Broadcast Bar */}
      <div className="bg-[#111b2e] border border-slate-800 rounded-2xl p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-xl">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="flex items-center space-x-2 px-3 py-1 rounded-full bg-rose-950/60 border border-rose-800/60 text-rose-400 text-[11px] sm:text-xs font-bold uppercase tracking-wider animate-pulse">
            <Radio className="w-3.5 h-3.5" />
            <span>{connected ? 'Live STOMP Stream' : 'Connecting...'}</span>
          </div>
          <span className="text-[11px] sm:text-xs text-slate-400 font-mono">
            Lot #{currentLot?.lotNumber || '-'} • Sold: {auctionState?.soldLots || 0} • Unsold: {auctionState?.unsoldLots || 0}
          </span>
        </div>

        {/* Global Action Message Banner */}
        {actionMessage && (
          <div className="px-4 py-1.5 rounded-xl bg-purple-950/90 border border-purple-700/80 text-amber-300 text-xs font-bold animate-bounce shadow-lg flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>{actionMessage}</span>
          </div>
        )}

        {/* Auction Controls & Audio Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2 rounded-lg border transition ${soundEnabled ? 'text-amber-400 border-amber-500/40 bg-amber-500/10' : 'text-slate-500 border-slate-800 bg-slate-900'}`}
            title={soundEnabled ? 'Mute Auction Sound Effects' : 'Enable Sound Effects'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {auctionState?.status === 'IN_PROGRESS' ? (
            <button
              onClick={handlePauseAuction}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition"
            >
              <Pause className="w-3.5 h-3.5 text-amber-400" />
              <span>Pause</span>
            </button>
          ) : (
            <button
              onClick={handleStartAuction}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md shadow-emerald-600/30 transition"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Resume</span>
            </button>
          )}

          <button
            onClick={() => {
              setIsNominateModalOpen(true);
              fetchNominationCandidates();
            }}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition"
          >
            <Search className="w-3.5 h-3.5 text-purple-400" />
            <span>Pick Player</span>
          </button>

          <button
            onClick={handleNominateNext}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-md shadow-purple-600/30 transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Nominate Next Star</span>
          </button>

          {canDeleteAuction && (
            <button
              onClick={() => setIsDeleteModalOpen(true)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900 border border-rose-700/60 text-rose-300 text-xs font-semibold transition"
              title="Permanently Delete Auction"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          )}
        </div>
      </div>

      {/* Error alert */}
      {errorMessage && (
        <div className="p-3 bg-rose-950/60 border border-rose-900 rounded-xl text-rose-300 text-xs flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {/* Mobile / Tablet Quick Section Switcher */}
      <div className="lg:hidden grid grid-cols-3 gap-1.5 bg-[#111b2e] border border-slate-800 p-1.5 rounded-2xl sticky top-[62px] z-30 shadow-lg">
        {[
          { id: 'auction', label: 'Auction' },
          { id: 'purses', label: 'Purses' },
          { id: 'feed', label: 'Bids' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMobileSection(tab.id)}
            className={`py-2 px-1.5 rounded-xl text-[11px] font-bold transition truncate ${
              mobileSection === tab.id
                ? 'bg-emerald-500 text-slate-950 shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Grid: 3 Columns on Desktop, Tabbed on Mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column: Franchises Live Purse Tracker */}
        <div className={`lg:col-span-3 space-y-3 ${mobileSection === 'purses' ? 'block' : 'hidden lg:block'}`}>
          <div className="bg-[#121829] border border-slate-800 rounded-2xl p-4 shadow-xl">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              Franchise Purse Tracker
            </h3>

            <div className="space-y-2.5">
              {auctionState?.franchises?.map((f) => {
                const isLeading = currentLot?.winningFranchiseId === f.id;
                const isActiveBidder = activeBidderIds.includes(f.id);
                const isOptedOut = optedOutIds.includes(f.id);
                const isMyTeam = f.userId === currentUserId;

                return (
                  <div
                    key={f.id}
                    className={`p-3 rounded-xl border transition ${isLeading ? 'bg-amber-950/30 border-amber-500/60 shadow-lg shadow-amber-500/10' : isOptedOut ? 'bg-slate-950/50 border-slate-800/60 opacity-65' : isActiveBidder ? 'bg-emerald-950/25 border-emerald-600/50' : isMyTeam ? 'bg-purple-950/20 border-purple-700/50' : 'bg-slate-900/60 border-slate-800'}`}
                  >
                    <div className="flex items-center justify-between mb-1.5 gap-1">
                      <div className="flex items-center space-x-2 min-w-0">
                        <span className="font-mono text-xs font-black px-1.5 py-0.5 rounded bg-black/40 text-amber-400 border border-amber-500/20 shrink-0">
                          {f.shortCode}
                        </span>
                        <span className="font-bold text-xs text-white truncate max-w-[110px]">
                          {f.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {isLeading && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500 text-black font-black uppercase tracking-wider animate-pulse">
                            Leader
                          </span>
                        )}
                        {!isLeading && isActiveBidder && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold uppercase">
                            Bidding
                          </span>
                        )}
                        {isOptedOut && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-950/80 text-rose-300 border border-rose-800/60 font-bold uppercase">
                            Out
                          </span>
                        )}
                        {isMyTeam && !isLeading && !isActiveBidder && !isOptedOut && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-900/60 text-purple-300 font-bold uppercase">
                            You
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-800/80">
                      <span className="text-slate-400">Purse:</span>
                      <span className="font-mono font-bold text-amber-400">
                        ₹{f.remainingPurseCr} Cr
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                      <span>Squad:</span>
                      <span className="font-mono text-slate-300">{f.totalPlayersPurchased} / 25</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Center Column: The Auction Block */}
        <div className={`lg:col-span-6 space-y-4 ${mobileSection === 'auction' ? 'block' : 'hidden lg:block'}`}>
          <div className="bg-[#121829] border border-slate-800 rounded-3xl p-4 sm:p-6 md:p-8 shadow-2xl relative overflow-hidden text-center flex flex-col justify-between min-h-[420px] lg:min-h-[560px]">
            {/* Background Glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl pointer-events-none"></div>

            {currentLot ? (
              <>
                {/* Top Lot Meta & Countdown Timer */}
                <div className="flex items-center justify-between relative z-10 pb-4 border-b border-slate-800/80">
                  <div className="flex items-center space-x-2 text-left">
                    {(() => {
                      const badge = getRoleBadge(currentLot.player.playerRole);
                      return (
                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${badge.bg} ${badge.text} ${badge.border}`}>
                          {badge.label}
                        </span>
                      );
                    })()}
                    <span className="px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs font-mono font-bold text-amber-400">
                      {currentLot.player.iplTeam || 'Free Agent'}
                    </span>
                  </div>

                  {/* Active Bidders Indicator & Live Timer */}
                  <div className="flex items-center space-x-2">
                    <div
                      className={`px-2.5 py-1 rounded-full border text-[11px] font-bold flex items-center gap-1 ${isBidderSlotsFull ? 'bg-amber-950/70 border-amber-600/60 text-amber-300' : 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300'}`}
                      title="Maximum 2 franchises can actively bid on a player at a time"
                    >
                      <span>Active: {activeBidderIds.length}/{maxActiveBidders}</span>
                    </div>
                    <div className={`flex items-center space-x-2 px-4 py-1.5 rounded-2xl border font-mono font-black text-xl shadow-lg transition-all ${secondsRemaining <= 5 ? 'bg-rose-950/90 border-rose-500 text-rose-300 scale-110 shadow-rose-500/30' : 'bg-slate-900/90 border-slate-700 text-amber-400'}`}>
                      <Clock className="w-5 h-5 text-amber-400" />
                      <span>{secondsRemaining}s</span>
                    </div>
                  </div>
                </div>

                {/* Player Card Central Hero */}
                <div className="my-6 relative z-10 space-y-4">
                  <div className="w-28 h-28 mx-auto rounded-3xl bg-slate-900 border-2 border-purple-500/50 p-1.5 shadow-2xl shadow-purple-600/20">
                    <img
                      src={currentLot.player.imageUrl}
                      alt={currentLot.player.fullName}
                      className="w-full h-full rounded-2xl object-cover bg-slate-800"
                    />
                  </div>

                  <div>
                    <h2 className="text-3xl md:text-4xl font-black text-white tracking-tight">
                      {currentLot.player.fullName}
                    </h2>
                    <p className="text-xs text-slate-400 mt-1 flex items-center justify-center gap-2">
                      <span className="text-slate-300 font-medium">{currentLot.player.country}</span>
                      <span>•</span>
                      <span>{currentLot.player.battingStyle || 'Right-hand bat'}</span>
                      {currentLot.player.bowlingStyle && (
                        <>
                          <span>•</span>
                          <span>{currentLot.player.bowlingStyle}</span>
                        </>
                      )}
                    </p>
                  </div>

                  {/* High-Impact Bid Board */}
                  <div className="py-4 px-6 rounded-2xl bg-black/40 border border-slate-800 max-w-sm mx-auto shadow-inner">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block mb-1">
                      Current Highest Bid
                    </span>
                    <p className="text-4xl md:text-5xl font-black text-amber-400 font-mono tracking-tight glow-gold">
                      ₹{currentLot.currentBidCr} <span className="text-2xl text-amber-500/80">Cr</span>
                    </p>

                    {currentLot.winningFranchiseName ? (
                      <div className="mt-3 flex items-center justify-center space-x-2 text-xs font-semibold text-slate-200">
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono font-bold">
                          {currentLot.winningFranchiseShortCode}
                        </span>
                        <span>Held by {currentLot.winningFranchiseName}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500 block mt-2">
                        Opening Base Price: ₹{currentLot.startingPriceCr} Cr
                      </span>
                    )}
                  </div>
                </div>

                {/* Bidding Action Controls */}
                <div className="relative z-10 pt-4 border-t border-slate-800/80 space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => handlePlaceBid(nextMinBid)}
                      disabled={bidding || isBidBlockedByRule}
                      className="py-3 px-1.5 sm:px-2 min-h-[44px] rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-extrabold text-xs sm:text-sm shadow-lg shadow-amber-500/20 transition disabled:opacity-40"
                    >
                      ₹{nextMinBid.toFixed(2)} Cr
                    </button>

                    <button
                      onClick={() => handlePlaceBid(nextMinBid + 0.20)}
                      disabled={bidding || isBidBlockedByRule}
                      className="py-3 px-1.5 sm:px-2 min-h-[44px] rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md shadow-purple-600/30 transition disabled:opacity-40"
                    >
                      ₹{(nextMinBid + 0.20).toFixed(2)} Cr
                    </button>

                    <button
                      onClick={() => handlePlaceBid(nextMinBid + 0.50)}
                      disabled={bidding || isBidBlockedByRule}
                      className="py-3 px-1.5 sm:px-2 min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-slate-700 transition disabled:opacity-40"
                    >
                      ₹{(nextMinBid + 0.50).toFixed(2)} Cr
                    </button>
                  </div>

                  {/* Custom Bid Jump Input */}
                  <form onSubmit={handleCustomBidSubmit} className="flex items-center space-x-2 pt-1">
                    <div className="relative flex-1">
                      <span className="absolute left-3.5 top-2.5 text-xs font-mono font-bold text-amber-400">₹</span>
                      <input
                        type="number"
                        step="0.10"
                        min={nextMinBid}
                        value={customBidAmount}
                        onChange={(e) => setCustomBidAmount(e.target.value)}
                        disabled={isBidBlockedByRule}
                        placeholder={`Custom bid (min ₹${nextMinBid.toFixed(2)} Cr)`}
                        className="w-full pl-8 pr-12 py-2 bg-slate-900/90 border border-slate-800 rounded-xl text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition disabled:opacity-50"
                      />
                      <span className="absolute right-3.5 top-2.5 text-xs font-mono text-slate-500">Cr</span>
                    </div>
                    <button
                      type="submit"
                      disabled={!customBidAmount || bidding || isBidBlockedByRule}
                      className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-xs rounded-xl transition shadow disabled:opacity-40 shrink-0"
                    >
                      Jump Bid
                    </button>
                  </form>

                  {/* Opt-Out / Drop Out & Skip Player Actions */}
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    {myFranchise && (
                      <button
                        type="button"
                        onClick={handleOptOut}
                        disabled={optingOut || isMyFranchiseOptedOut || isMyFranchiseLeading}
                        className="px-4 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-800/60 text-rose-300 text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-40 disabled:cursor-not-allowed"
                        title={
                          isMyFranchiseLeading
                            ? 'You hold the highest bid and cannot drop out unless outbid'
                            : isMyFranchiseOptedOut
                              ? 'You already opted out of this player'
                              : 'Drop out of bidding for this player (frees a slot for others)'
                        }
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>
                          {isMyFranchiseOptedOut
                            ? 'Opted Out'
                            : isMyFranchiseActiveBidder
                              ? optingOut ? 'Dropping Out...' : 'Drop Out of Bidding'
                              : optingOut ? 'Passing...' : 'Pass / Opt Out'}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleSkipPlayer}
                      disabled={skipping}
                      className="px-4 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-amber-300 text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-40 disabled:cursor-not-allowed"
                      title="Skip this player (marks unsold) and bring up the next player immediately"
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                      <span>{skipping ? 'Skipping...' : 'Skip Player'}</span>
                    </button>
                  </div>

                  {isMyFranchiseLeading && (
                    <p className="text-xs text-emerald-400 font-semibold flex items-center justify-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      You currently hold the highest bid!
                    </p>
                  )}

                  {isMyFranchiseOptedOut && canReEnterAfterOptOut && (
                    <p className="text-xs text-emerald-300 font-semibold flex items-center justify-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      You dropped out, but a slot is open — place a bid to re-enter!
                    </p>
                  )}

                  {isMyFranchiseOptedOut && !canReEnterAfterOptOut && (
                    <p className="text-xs text-rose-300 font-semibold flex items-center justify-center gap-1">
                      <XCircle className="w-3.5 h-3.5" />
                      You opted out. Wait for an active bidder to drop out to re-enter.
                    </p>
                  )}

                  {!isMyFranchiseOptedOut && !isMyFranchiseLeading && isBidderSlotsFull && !isMyFranchiseActiveBidder && (
                    <p className="text-xs text-amber-300 font-semibold flex items-center justify-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      2 bidders are currently bidding. Wait for one to drop out.
                    </p>
                  )}
                </div>
              </>
            ) : (
              /* No Lot in Auction: Prompt nomination */
              <div className="py-20 my-auto text-center space-y-4">
                <div className={`w-16 h-16 mx-auto rounded-3xl flex items-center justify-center shadow-xl ${
                  auctionState?.status === 'COMPLETED'
                    ? 'bg-emerald-950/70 border border-emerald-600/60 text-emerald-400'
                    : 'bg-purple-950/60 border border-purple-800/50 text-amber-400'
                }`}>
                  {auctionState?.status === 'COMPLETED' ? (
                    <Trophy className="w-8 h-8" />
                  ) : (
                    <Gavel className="w-8 h-8" />
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">
                    {auctionState?.status === 'COMPLETED'
                      ? 'Auction Completed!'
                      : autoNextSeconds !== null && autoNextSeconds > 0
                        ? `Next Player in ${autoNextSeconds}s...`
                        : 'Auction Block is Empty'}
                  </h3>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                    {auctionState?.status === 'COMPLETED'
                      ? 'All franchises have reached their squad quota. View the completed squads or check the leaderboard.'
                      : autoNextSeconds !== null && autoNextSeconds > 0
                        ? 'The next shuffled player will automatically step onto the auction block shortly.'
                        : 'Bring the next IPL player to the center stage to trigger the bidding countdown clock.'}
                  </p>
                </div>
                {auctionState?.status === 'COMPLETED' ? (
                  <div className="flex items-center justify-center space-x-3">
                    <Link
                      to={`/league/${leagueId}/squad`}
                      className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition"
                    >
                      View Squads
                    </Link>
                    <Link
                      to={`/league/${leagueId}/leaderboard`}
                      className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs transition"
                    >
                      Leaderboard
                    </Link>
                  </div>
                ) : (
                <div className="flex items-center justify-center space-x-3">
                  <button
                    onClick={() => {
                      setIsNominateModalOpen(true);
                      fetchNominationCandidates();
                    }}
                    className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-slate-700 transition flex items-center space-x-1.5"
                  >
                    <Search className="w-4 h-4 text-purple-400" />
                    <span>Search Player</span>
                  </button>
                  <button
                    onClick={handleNominateNext}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs shadow-xl shadow-purple-600/30 transition flex items-center space-x-1.5"
                  >
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>Nominate Next Star</span>
                  </button>
                </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Live Feed & History Tabs */}
        <div className={`lg:col-span-3 space-y-3 ${mobileSection === 'feed' ? 'block' : 'hidden lg:block'}`}>
          <div className="bg-[#121829] border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col h-[480px] lg:h-[560px]">
            {/* Tabs */}
            <div className="flex items-center space-x-2 pb-3 border-b border-slate-800/80 mb-3">
              <button
                onClick={() => setActiveTab('bids')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition ${activeTab === 'bids' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
              >
                Live Bids
              </button>
              <button
                onClick={() => setActiveTab('history')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition ${activeTab === 'history' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
              >
                Lot History ({history.length})
              </button>
            </div>

            {/* Tab 1: Live Bid Stream */}
            {activeTab === 'bids' ? (
              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {auctionState?.recentBids && auctionState.recentBids.length > 0 ? (
                  auctionState.recentBids.map((b) => (
                    <div
                      key={b.bidId}
                      className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800/80 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="flex items-center space-x-1.5">
                          <span className="font-mono font-bold text-amber-400">{b.franchiseShortCode}</span>
                          <span className="text-slate-300 font-semibold truncate max-w-[90px]">{b.franchiseName}</span>
                        </div>
                        <span className="text-[10px] text-slate-500">{b.ownerName}</span>
                      </div>
                      <span className="font-mono font-black text-sm text-amber-400">
                        ₹{b.amountCr} Cr
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-xs text-slate-500 py-20">
                    No bids placed on this lot yet.
                  </p>
                )}
              </div>
            ) : (
              /* Tab 2: Sold & Unsold Lots History */
              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {history.length > 0 ? (
                  history.map((item) => (
                    <div
                      key={item.lotId}
                      className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800/80 space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white truncate max-w-[120px]">
                          {item.player.fullName}
                        </span>
                        {item.status === 'SOLD' ? (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800/50 font-bold uppercase">
                            Sold
                          </span>
                        ) : (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-800/50 font-bold uppercase">
                            Unsold
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                        <span>{item.player.playerRole}</span>
                        {item.status === 'SOLD' ? (
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono font-bold text-amber-400">
                              ₹{item.finalPriceCr} Cr ({item.winningFranchiseShortCode})
                            </span>
                            <button
                              type="button"
                              onClick={() => handleReAuction(item)}
                              className="text-purple-400 hover:text-purple-300 font-bold underline"
                              title="Re-auction player and refund purse"
                            >
                              Re-Auction ↺
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleReAuction(item)}
                            className="text-purple-400 hover:text-purple-300 font-bold underline"
                          >
                            Re-Auction ↺
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-xs text-slate-500 py-20">
                    No completed lots yet.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Nominate from Catalogue Modal */}
      {isNominateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#121829] border border-slate-800 rounded-3xl w-full max-w-xl overflow-hidden shadow-2xl relative flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between p-5 border-b border-slate-800/80 bg-slate-900/40">
              <div className="flex items-center space-x-2.5">
                <Gavel className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">Nominate Player to Auction Block</h3>
              </div>
              <button
                onClick={() => setIsNominateModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-800/80">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={catalogueSearch}
                  onChange={(e) => setCatalogueSearch(e.target.value)}
                  placeholder="Search player name, team, or country..."
                  className="w-full pl-10 pr-4 py-2 bg-slate-900/90 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition"
                />
              </div>
            </div>

            <div className="p-4 overflow-y-auto flex-1 space-y-2">
              {catalogueLoading ? (
                <div className="py-12 flex justify-center">
                  <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : (
                cataloguePlayers
                  .filter((p) =>
                    !catalogueSearch ||
                    p.fullName.toLowerCase().includes(catalogueSearch.toLowerCase()) ||
                    p.country.toLowerCase().includes(catalogueSearch.toLowerCase()) ||
                    (p.iplTeam && p.iplTeam.toLowerCase().includes(catalogueSearch.toLowerCase()))
                  )
                  .map((player) => (
                    <div
                      key={player.id}
                      className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-purple-500/50 transition flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-3">
                        <img
                          src={player.imageUrl}
                          alt={player.fullName}
                          className="w-10 h-10 rounded-xl bg-slate-800 object-cover"
                        />
                        <div>
                          <p className="font-bold text-xs text-white leading-tight">{player.fullName}</p>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            {player.playerRole} • {player.iplTeam || 'Free'} • {player.country}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3">
                        <span className="font-mono font-bold text-xs text-amber-400">
                          ₹{player.basePriceCr} Cr
                        </span>
                        <button
                          onClick={() => handleNominateSpecific(player.id)}
                          className="px-3 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition"
                        >
                          Nominate
                        </button>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Permanent Delete Auction Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#121829] border border-rose-500/40 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-3 text-rose-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-black text-white">Permanently Delete Auction?</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              This will permanently delete the auction for <strong className="text-white">{leagueDetails?.name || 'this league'}</strong>, including its selected player pool, auction lots, and bid history. This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAuction}
                disabled={deletingAuction}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black disabled:opacity-50"
              >
                {deletingAuction ? 'Deleting...' : 'Permanently Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
