import React, { useEffect, useRef, useState } from 'react';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Maximize2,
  Minimize2,
  Users,
  Wifi,
  AlertCircle,
} from 'lucide-react';

const VideoTile = ({
  stream,
  name,
  avatarUrl,
  isSelf,
  cameraEnabled,
  micEnabled,
  quality,
  isFullscreen,
}) => {
  const videoRef = useRef(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (stream) {
      el.srcObject = stream;
      el.play().catch(() => {});
    } else {
      el.srcObject = null;
    }
  }, [stream, cameraEnabled]);

  const qualityIndicator = () => {
    if (isSelf) {
      return { color: 'text-emerald-400', label: 'Local' };
    }
    switch (quality) {
      case 'poor':
        return { color: 'text-rose-400', label: 'Weak' };
      case 'fair':
        return { color: 'text-amber-400', label: 'Fair' };
      case 'connecting':
        return { color: 'text-slate-400 animate-pulse', label: 'Connecting' };
      default:
        return { color: 'text-emerald-400', label: 'Good' };
    }
  };

  const q = qualityIndicator();
  const hasActiveVideoTrack =
    cameraEnabled && stream && stream.getVideoTracks().some((t) => t.readyState === 'live');

  return (
    <div
      className={`relative rounded-2xl overflow-hidden bg-slate-950 border ${
        isSelf ? 'border-emerald-500/40' : 'border-slate-800'
      } ${isFullscreen ? 'min-h-[220px]' : 'aspect-video'} flex items-center justify-center group`}
    >
      {/* Never use display:none on <video> so remote audio keeps playing when camera is off */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isSelf}
        className={`w-full h-full object-cover ${isSelf ? '-scale-x-100' : ''} ${
          hasActiveVideoTrack ? 'opacity-100' : 'opacity-0 pointer-events-none absolute inset-0'
        }`}
      />

      {!hasActiveVideoTrack && (
        <div className="flex flex-col items-center justify-center space-y-2 p-3 text-center relative z-10">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={name}
              className="w-11 h-11 rounded-full border border-emerald-500/40 bg-slate-900"
            />
          ) : (
            <div className="w-11 h-11 rounded-full bg-emerald-950 border border-emerald-600/40 flex items-center justify-center text-emerald-300 font-black text-sm">
              {(name || '?').slice(0, 2).toUpperCase()}
            </div>
          )}
          <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
            <VideoOff className="w-3 h-3 text-slate-500" />
            Camera Off
          </span>
        </div>
      )}

      {/* Top-right connection quality badge */}
      <div
        className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-black/65 backdrop-blur-sm flex items-center space-x-1 text-[10px] font-semibold"
        title={`Connection: ${q.label}`}
      >
        <Wifi className={`w-3 h-3 ${q.color}`} />
        {!isSelf && <span className={`${q.color} hidden sm:inline`}>{q.label}</span>}
      </div>

      {/* Bottom overlay: Name & Mic/Cam status */}
      <div className="absolute bottom-0 inset-x-0 px-2.5 py-1.5 bg-gradient-to-t from-black/85 via-black/40 to-transparent flex items-center justify-between gap-2">
        <div className="flex items-center space-x-1.5 min-w-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
          <span className="text-[11px] font-bold text-white truncate">
            {name} {isSelf ? '(You)' : ''}
          </span>
        </div>

        <div className="flex items-center space-x-1 shrink-0">
          <span
            className={`p-1 rounded-md ${
              micEnabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/25 text-rose-300'
            }`}
            title={micEnabled ? 'Mic On' : 'Mic Muted'}
          >
            {micEnabled ? <Mic className="w-3 h-3" /> : <MicOff className="w-3 h-3" />}
          </span>
          <span
            className={`p-1 rounded-md ${
              cameraEnabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800/80 text-slate-400'
            }`}
            title={cameraEnabled ? 'Camera On' : 'Camera Off'}
          >
            {cameraEnabled ? <Video className="w-3 h-3" /> : <VideoOff className="w-3 h-3" />}
          </span>
        </div>
      </div>
    </div>
  );
};

export const AuctionVideoPanel = ({ currentUser, videoCall }) => {
  const {
    inCall,
    joining,
    cameraEnabled,
    micEnabled,
    qualityMode,
    maxParticipants,
    participants,
    remoteStreams,
    localStream,
    peerQualities,
    videoError,
    setVideoError,
    joinCall,
    leaveCall,
    toggleCamera,
    toggleMic,
  } = videoCall;

  const containerRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [preJoinCam, setPreJoinCam] = useState(true);
  const [preJoinMic, setPreJoinMic] = useState(true);

  const myUserId = currentUser?.userId || currentUser?.id;

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // Safari / embedded fallback
    }
  };

  const remoteParticipants = participants.filter((p) => String(p.userId) !== String(myUserId));

  return (
    <div
      ref={containerRef}
      className={`bg-[#111b2e] border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col justify-between ${
        isFullscreen ? 'h-screen w-screen rounded-none bg-[#070d19] p-6' : ''
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-3">
        <div className="flex items-center space-x-2">
          <span className="p-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <Video className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              Auction Room Video
            </h3>
            <p className="text-[10px] text-slate-400">
              {participants.length}/{maxParticipants} online • {qualityMode}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-1.5">
          <span className="px-2 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-[10px] font-mono text-emerald-400 flex items-center gap-1">
            <Users className="w-3 h-3" />
            {participants.length}/{maxParticipants}
          </span>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:text-white transition"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Video'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {videoError && (
        <div className="mb-3 p-2.5 rounded-xl bg-rose-950/60 border border-rose-800/70 text-rose-200 text-[11px] flex items-center justify-between gap-2">
          <div className="flex items-center space-x-1.5">
            <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <span>{videoError}</span>
          </div>
          <button
            type="button"
            onClick={() => setVideoError(null)}
            className="text-slate-400 hover:text-white"
          >
            ✕
          </button>
        </div>
      )}

      {/* Video Grid (5 participants max) */}
      {inCall ? (
        <div
          className={`grid gap-2.5 flex-1 overflow-y-auto ${
            isFullscreen
              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              : participants.length <= 2
                ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-1'
                : 'grid-cols-2'
          }`}
        >
          {/* Local User Tile */}
          <VideoTile
            stream={localStream}
            name={currentUser?.fullName || currentUser?.username || 'You'}
            avatarUrl={currentUser?.avatarUrl}
            isSelf={true}
            cameraEnabled={cameraEnabled}
            micEnabled={micEnabled}
            quality="good"
            isFullscreen={isFullscreen}
          />

          {/* Remote Peers */}
          {remoteParticipants.map((p) => (
            <VideoTile
              key={p.userId}
              stream={remoteStreams[p.userId] || null}
              name={p.fullName || p.username}
              avatarUrl={p.avatarUrl}
              isSelf={false}
              cameraEnabled={p.cameraEnabled}
              micEnabled={p.micEnabled}
              quality={peerQualities[p.userId] || 'connecting'}
              isFullscreen={isFullscreen}
            />
          ))}
        </div>
      ) : (
        /* Pre-join Preview / Online Roster */
        <div className="py-5 px-2 text-center space-y-3 flex-1 flex flex-col justify-center">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-950/70 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Video className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-white">Join Live Friend Call</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Talk &amp; see up to 5 friends while bidding. Join with mic/cam on or muted.
            </p>
          </div>

          {participants.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
              {participants.map((p) => (
                <span
                  key={p.userId}
                  className="px-2 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-[10px] text-slate-200 flex items-center gap-1"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  {p.fullName || p.username}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bottom Video Controls */}
      <div className="pt-3 mt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-2">
          {/* Mic Toggle */}
          <button
            type="button"
            onClick={inCall ? toggleMic : () => setPreJoinMic((v) => !v)}
            className={`px-2.5 py-2 rounded-xl text-xs font-bold border transition flex items-center space-x-1.5 ${
              (inCall ? micEnabled : preJoinMic)
                ? 'bg-slate-900 border-slate-700 text-emerald-400 hover:border-emerald-500/50'
                : 'bg-rose-950/60 border-rose-700/60 text-rose-300'
            }`}
            title={(inCall ? micEnabled : preJoinMic) ? 'Mute Microphone' : 'Unmute Microphone'}
          >
            {(inCall ? micEnabled : preJoinMic) ? (
              <Mic className="w-3.5 h-3.5" />
            ) : (
              <MicOff className="w-3.5 h-3.5" />
            )}
            <span>{(inCall ? micEnabled : preJoinMic) ? 'Mic On' : 'Muted'}</span>
          </button>

          {/* Camera Toggle */}
          <button
            type="button"
            onClick={inCall ? toggleCamera : () => setPreJoinCam((v) => !v)}
            className={`px-2.5 py-2 rounded-xl text-xs font-bold border transition flex items-center space-x-1.5 ${
              (inCall ? cameraEnabled : preJoinCam)
                ? 'bg-slate-900 border-slate-700 text-emerald-400 hover:border-emerald-500/50'
                : 'bg-rose-950/60 border-rose-700/60 text-rose-300'
            }`}
            title={(inCall ? cameraEnabled : preJoinCam) ? 'Turn Camera Off' : 'Turn Camera On'}
          >
            {(inCall ? cameraEnabled : preJoinCam) ? (
              <Video className="w-3.5 h-3.5" />
            ) : (
              <VideoOff className="w-3.5 h-3.5" />
            )}
            <span>{(inCall ? cameraEnabled : preJoinCam) ? 'Cam On' : 'Cam Off'}</span>
          </button>
        </div>

        {/* Join / Leave Call */}
        {inCall ? (
          <button
            type="button"
            onClick={leaveCall}
            className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-600/20 transition flex items-center space-x-1.5"
          >
            <PhoneOff className="w-3.5 h-3.5" />
            <span>Leave Video</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={joining || participants.length >= maxParticipants}
            onClick={() => joinCall({ withCamera: preJoinCam, withMic: preJoinMic })}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/25 transition flex items-center space-x-1.5 disabled:opacity-50"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>{joining ? 'Joining...' : 'Join Video'}</span>
          </button>
        )}
      </div>
    </div>
  );
};
