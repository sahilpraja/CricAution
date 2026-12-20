import { useEffect, useRef, useState, useCallback } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { videoAPI } from '../api/client';

const getWsEndpoint = () => {
  if (import.meta.env.VITE_WS_URL) return import.meta.env.VITE_WS_URL;
  const apiBase = import.meta.env.VITE_API_BASE_URL;
  if (apiBase && apiBase.startsWith('http')) {
    return apiBase.replace(/\/api\/?$/, '/ws');
  }
  return '/ws';
};

const DEFAULT_ICE_SERVERS = [
  {
    urls: [
      'stun:stun.l.google.com:19302',
      'stun:stun1.l.google.com:19302',
      'stun:stun.cloudflare.com:3478',
    ],
  },
];

const VIDEO_CONSTRAINTS = {
  '720p': {
    width: { ideal: 1280, max: 1280 },
    height: { ideal: 720, max: 720 },
    frameRate: { ideal: 24, max: 30 },
  },
  '480p': {
    width: { ideal: 854, max: 854 },
    height: { ideal: 480, max: 480 },
    frameRate: { ideal: 20, max: 24 },
  },
};

export const useVideoCall = (leagueId, currentUser) => {
  const myUserId = currentUser?.userId || currentUser?.id;

  const [inCall, setInCall] = useState(false);
  const [joining, setJoining] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [micEnabled, setMicEnabled] = useState(false);
  const [qualityMode, setQualityMode] = useState('720p');
  const [maxParticipants, setMaxParticipants] = useState(5);
  const [participants, setParticipants] = useState([]);
  const [remoteStreams, setRemoteStreams] = useState({}); // userId -> MediaStream
  const [localStream, setLocalStream] = useState(null);
  const [peerQualities, setPeerQualities] = useState({}); // userId -> 'good'|'fair'|'poor'|'connecting'
  const [videoError, setVideoError] = useState(null);

  const stompClientRef = useRef(null);
  const stompConnectedRef = useRef(false);
  const iceServersRef = useRef(DEFAULT_ICE_SERVERS);
  const localStreamRef = useRef(null);
  const peerConnectionsRef = useRef({}); // userId -> RTCPeerConnection
  const remoteMediaStreamsRef = useRef({}); // userId -> MediaStream
  const pendingCandidatesRef = useRef({}); // userId -> RTCIceCandidateInit[]
  const makingOfferRef = useRef({}); // userId -> boolean
  const inCallRef = useRef(false);
  const cameraEnabledRef = useRef(false);
  const micEnabledRef = useRef(false);
  const qualityModeRef = useRef('720p');
  const statsIntervalRef = useRef(null);

  useEffect(() => {
    inCallRef.current = inCall;
  }, [inCall]);

  useEffect(() => {
    cameraEnabledRef.current = cameraEnabled;
  }, [cameraEnabled]);

  useEffect(() => {
    micEnabledRef.current = micEnabled;
  }, [micEnabled]);

  useEffect(() => {
    qualityModeRef.current = qualityMode;
  }, [qualityMode]);

  const sendSignal = useCallback(
    (payload) => {
      const client = stompClientRef.current;
      if (client && client.connected && leagueId) {
        client.publish({
          destination: `/app/video/${leagueId}/signal`,
          body: JSON.stringify(payload),
        });
      }
    },
    [leagueId]
  );

  const publishJoin = useCallback(
    (cam, mic, quality) => {
      const client = stompClientRef.current;
      if (client && client.connected && leagueId) {
        client.publish({
          destination: `/app/video/${leagueId}/join`,
          body: JSON.stringify({
            cameraEnabled: cam,
            micEnabled: mic,
            qualityMode: quality,
          }),
        });
        return true;
      }
      return false;
    },
    [leagueId]
  );

  const publishMediaState = useCallback(
    (cam, mic, quality) => {
      const client = stompClientRef.current;
      if (client && client.connected && leagueId) {
        client.publish({
          destination: `/app/video/${leagueId}/media-state`,
          body: JSON.stringify({
            cameraEnabled: cam,
            micEnabled: mic,
            qualityMode: quality,
          }),
        });
      }
    },
    [leagueId]
  );

  const applyAdaptiveBitrate = useCallback(async (pc, targetQuality, peerCount) => {
    if (!pc) return;
    const videoBitrate =
      targetQuality === '480p'
        ? 300_000
        : peerCount >= 4
          ? 650_000
          : 900_000;

    for (const sender of pc.getSenders()) {
      if (!sender.track) continue;
      try {
        const params = sender.getParameters();
        if (!params.encodings || params.encodings.length === 0) {
          params.encodings = [{}];
        }
        if (sender.track.kind === 'video') {
          params.encodings[0].maxBitrate = videoBitrate;
          params.encodings[0].maxFramerate = targetQuality === '480p' ? 20 : 24;
        } else if (sender.track.kind === 'audio') {
          params.encodings[0].maxBitrate = 48_000;
        }
        await sender.setParameters(params);
      } catch {
        // Ignore browser-specific RTCRtpEncodingParameters restrictions
      }
    }
  }, []);

  const closePeerConnection = useCallback((targetUserId) => {
    const pc = peerConnectionsRef.current[targetUserId];
    if (pc) {
      try {
        pc.ontrack = null;
        pc.onicecandidate = null;
        pc.oniceconnectionstatechange = null;
        pc.onconnectionstatechange = null;
        pc.close();
      } catch {
        // ignore
      }
      delete peerConnectionsRef.current[targetUserId];
    }
    delete remoteMediaStreamsRef.current[targetUserId];
    delete pendingCandidatesRef.current[targetUserId];
    delete makingOfferRef.current[targetUserId];

    setRemoteStreams((prev) => {
      if (!prev[targetUserId]) return prev;
      const next = { ...prev };
      delete next[targetUserId];
      return next;
    });
    setPeerQualities((prev) => {
      if (!prev[targetUserId]) return prev;
      const next = { ...prev };
      delete next[targetUserId];
      return next;
    });
  }, []);

  const cleanupAllMediaAndPeers = useCallback(() => {
    if (statsIntervalRef.current) {
      clearInterval(statsIntervalRef.current);
      statsIntervalRef.current = null;
    }

    Object.keys(peerConnectionsRef.current).forEach((pid) => {
      closePeerConnection(pid);
    });

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // ignore
        }
      });
      localStreamRef.current = null;
    }
    setLocalStream(null);
    setRemoteStreams({});
    setPeerQualities({});
  }, [closePeerConnection]);

  const getOrCreatePeerConnection = useCallback(
    (remoteUserId) => {
      if (peerConnectionsRef.current[remoteUserId]) {
        return peerConnectionsRef.current[remoteUserId];
      }

      const pc = new RTCPeerConnection({
        iceServers: iceServersRef.current,
        iceCandidatePoolSize: 4,
      });

      peerConnectionsRef.current[remoteUserId] = pc;
      setPeerQualities((prev) => ({ ...prev, [remoteUserId]: 'connecting' }));

      const stream = localStreamRef.current;
      const audioTrack = stream ? stream.getAudioTracks()[0] : null;
      const videoTrack = stream ? stream.getVideoTracks()[0] : null;

      // Always create sendrecv transceivers for both audio & video so replaceTrack()
      // works seamlessly without renegotiation when toggling camera/mic ON later.
      if (audioTrack) {
        pc.addTrack(audioTrack, stream);
      } else {
        pc.addTransceiver('audio', { direction: 'sendrecv' });
      }

      if (videoTrack) {
        pc.addTrack(videoTrack, stream);
      } else {
        pc.addTransceiver('video', { direction: 'sendrecv' });
      }

      pc.ontrack = (event) => {
        let remoteStream = remoteMediaStreamsRef.current[remoteUserId];
        if (!remoteStream) {
          remoteStream = new MediaStream();
          remoteMediaStreamsRef.current[remoteUserId] = remoteStream;
        }

        if (event.streams && event.streams[0]) {
          event.streams[0].getTracks().forEach((t) => {
            if (!remoteStream.getTracks().some((existing) => existing.id === t.id)) {
              remoteStream.addTrack(t);
            }
          });
        } else if (event.track) {
          if (!remoteStream.getTracks().some((existing) => existing.id === event.track.id)) {
            remoteStream.addTrack(event.track);
          }
        }

        // Create a fresh MediaStream wrapper reference so React always triggers VideoTile update
        setRemoteStreams((prev) => ({
          ...prev,
          [remoteUserId]: new MediaStream(remoteStream.getTracks()),
        }));
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendSignal({
            type: 'ICE_CANDIDATE',
            targetUserId: remoteUserId,
            candidate: event.candidate.toJSON ? event.candidate.toJSON() : event.candidate,
          });
        }
      };

      pc.oniceconnectionstatechange = async () => {
        const state = pc.iceConnectionState;
        if (state === 'connected' || state === 'completed') {
          setPeerQualities((prev) => ({ ...prev, [remoteUserId]: 'good' }));
          applyAdaptiveBitrate(
            pc,
            qualityModeRef.current,
            Object.keys(peerConnectionsRef.current).length + 1
          );
        } else if (state === 'checking') {
          setPeerQualities((prev) => ({ ...prev, [remoteUserId]: 'connecting' }));
        } else if (state === 'disconnected') {
          setPeerQualities((prev) => ({ ...prev, [remoteUserId]: 'poor' }));
        } else if (state === 'failed') {
          setPeerQualities((prev) => ({ ...prev, [remoteUserId]: 'poor' }));
          try {
            const offer = await pc.createOffer({ iceRestart: true });
            await pc.setLocalDescription(offer);
            sendSignal({
              type: 'OFFER',
              targetUserId: remoteUserId,
              sdp: { type: offer.type, sdp: offer.sdp },
            });
          } catch {
            // ICE restart best effort
          }
        }
      };

      return pc;
    },
    [applyAdaptiveBitrate, sendSignal]
  );

  const handleIncomingSignal = useCallback(
    async (signal) => {
      if (!inCallRef.current || !myUserId) return;
      if (
        String(signal.targetUserId) !== String(myUserId) ||
        String(signal.fromUserId) === String(myUserId)
      ) {
        return;
      }

      const remoteUserId = signal.fromUserId;
      const pc = getOrCreatePeerConnection(remoteUserId);
      const polite = String(myUserId) < String(remoteUserId);

      try {
        if (signal.type === 'OFFER' && signal.sdp) {
          const offerCollision =
            makingOfferRef.current[remoteUserId] || pc.signalingState !== 'stable';
          if (offerCollision) {
            if (!polite) {
              return;
            }
            await pc.setLocalDescription({ type: 'rollback' });
          }

          await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
          const queued = pendingCandidatesRef.current[remoteUserId] || [];
          pendingCandidatesRef.current[remoteUserId] = [];
          for (const cand of queued) {
            await pc.addIceCandidate(new RTCIceCandidate(cand));
          }

          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          sendSignal({
            type: 'ANSWER',
            targetUserId: remoteUserId,
            sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp },
          });
        } else if (signal.type === 'ANSWER' && signal.sdp) {
          if (pc.signalingState === 'have-local-offer') {
            await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
            const queued = pendingCandidatesRef.current[remoteUserId] || [];
            pendingCandidatesRef.current[remoteUserId] = [];
            for (const cand of queued) {
              await pc.addIceCandidate(new RTCIceCandidate(cand));
            }
          }
        } else if (signal.type === 'ICE_CANDIDATE' && signal.candidate) {
          if (pc.remoteDescription && pc.remoteDescription.type) {
            await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
          } else {
            if (!pendingCandidatesRef.current[remoteUserId]) {
              pendingCandidatesRef.current[remoteUserId] = [];
            }
            pendingCandidatesRef.current[remoteUserId].push(signal.candidate);
          }
        }
      } catch (err) {
        console.warn('WebRTC signaling handling failed:', err);
      }
    },
    [getOrCreatePeerConnection, myUserId, sendSignal]
  );

  const syncPeerConnectionsWithRoster = useCallback(
    async (roster) => {
      if (!inCallRef.current || !myUserId) return;

      const remoteMembers = roster.filter((p) => String(p.userId) !== String(myUserId));
      const activeIds = new Set(remoteMembers.map((p) => p.userId));

      Object.keys(peerConnectionsRef.current).forEach((pid) => {
        if (!activeIds.has(pid)) {
          closePeerConnection(pid);
        }
      });

      for (const peer of remoteMembers) {
        const alreadyExists = !!peerConnectionsRef.current[peer.userId];
        const pc = getOrCreatePeerConnection(peer.userId);
        // Deterministic initiator: smaller UUID always creates and sends the initial offer
        if (!alreadyExists && String(myUserId) < String(peer.userId)) {
          try {
            makingOfferRef.current[peer.userId] = true;
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            sendSignal({
              type: 'OFFER',
              targetUserId: peer.userId,
              sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp },
            });
          } catch (err) {
            console.warn('Initial offer failed:', err);
          } finally {
            makingOfferRef.current[peer.userId] = false;
          }
        }
      }
    },
    [closePeerConnection, getOrCreatePeerConnection, myUserId, sendSignal]
  );

  // Connect dedicated STOMP client for video presence/signaling
  useEffect(() => {
    if (!leagueId || !myUserId) return;

    let cancelled = false;
    videoAPI
      .getIceConfig(leagueId)
      .then((res) => {
        if (cancelled) return;
        if (res?.success && res.data) {
          if (res.data.iceServers?.length > 0) {
            iceServersRef.current = res.data.iceServers;
          }
          if (res.data.maxParticipants) {
            setMaxParticipants(res.data.maxParticipants);
          }
          if (Array.isArray(res.data.activeParticipants)) {
            setParticipants(res.data.activeParticipants);
          }
        }
      })
      .catch(() => {});

    const token =
      localStorage.getItem('cricauction_auth_token') ||
      localStorage.getItem('dpl_auth_token');

    const client = new Client({
      webSocketFactory: () => new SockJS(getWsEndpoint()),
      connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
      reconnectDelay: 3000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      onConnect: () => {
        stompConnectedRef.current = true;

        client.subscribe(`/topic/league/${leagueId}/video/presence`, (msg) => {
          try {
            const payload = JSON.parse(msg.body);
            if (!payload) return;

            if (
              payload.eventType === 'ROOM_FULL' &&
              String(payload.actorUserId) === String(myUserId)
            ) {
              setVideoError(payload.message || 'Video room is full (max 5 participants).');
              setInCall(false);
              inCallRef.current = false;
              setJoining(false);
              cleanupAllMediaAndPeers();
              return;
            }

            if (Array.isArray(payload.participants)) {
              setParticipants(payload.participants);
              if (inCallRef.current) {
                syncPeerConnectionsWithRoster(payload.participants);
              }
            }
          } catch (e) {
            console.error('Failed to parse video presence message', e);
          }
        });

        client.subscribe(`/topic/league/${leagueId}/video/signal`, (msg) => {
          try {
            const signal = JSON.parse(msg.body);
            if (signal) {
              handleIncomingSignal(signal);
            }
          } catch (e) {
            console.error('Failed to parse video signal message', e);
          }
        });

        // If user clicked Join before STOMP finished connecting, or reconnected, join now
        if (inCallRef.current) {
          publishJoin(
            cameraEnabledRef.current,
            micEnabledRef.current,
            qualityModeRef.current
          );
        }
      },
      onDisconnect: () => {
        stompConnectedRef.current = false;
      },
    });

    client.activate();
    stompClientRef.current = client;

    return () => {
      cancelled = true;
      stompConnectedRef.current = false;
      if (inCallRef.current && client.connected) {
        client.publish({ destination: `/app/video/${leagueId}/leave`, body: '{}' });
      }
      cleanupAllMediaAndPeers();
      client.deactivate();
      stompClientRef.current = null;
    };
  }, [
    leagueId,
    myUserId,
    cleanupAllMediaAndPeers,
    handleIncomingSignal,
    publishJoin,
    syncPeerConnectionsWithRoster,
  ]);

  const downshiftTo480p = useCallback(async () => {
    if (qualityModeRef.current === '480p') return;
    setQualityMode('480p');
    qualityModeRef.current = '480p';

    const stream = localStreamRef.current;
    if (stream) {
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack && videoTrack.applyConstraints) {
        try {
          await videoTrack.applyConstraints(VIDEO_CONSTRAINTS['480p']);
        } catch {
          // ignore
        }
      }
    }

    const count = Object.keys(peerConnectionsRef.current).length + 1;
    Object.values(peerConnectionsRef.current).forEach((pc) => {
      applyAdaptiveBitrate(pc, '480p', count);
    });
    publishMediaState(cameraEnabledRef.current, micEnabledRef.current, '480p');
  }, [applyAdaptiveBitrate, publishMediaState]);

  const startStatsMonitor = useCallback(() => {
    if (statsIntervalRef.current) {
      clearInterval(statsIntervalRef.current);
    }

    statsIntervalRef.current = setInterval(async () => {
      if (!inCallRef.current) return;

      let shouldDownshift = false;
      const entries = Object.entries(peerConnectionsRef.current);
      const nextQualities = {};

      for (const [peerId, pc] of entries) {
        if (pc.iceConnectionState === 'failed' || pc.iceConnectionState === 'disconnected') {
          nextQualities[peerId] = 'poor';
          shouldDownshift = true;
          continue;
        }

        try {
          const stats = await pc.getStats();
          let rttMs = 0;
          let packetsLost = 0;
          let packetsSent = 0;

          stats.forEach((report) => {
            if (
              report.type === 'candidate-pair' &&
              report.state === 'succeeded' &&
              report.currentRoundTripTime
            ) {
              rttMs = report.currentRoundTripTime * 1000;
            }
            if (report.type === 'remote-inbound-rtp' && report.kind === 'video') {
              packetsLost += report.packetsLost || 0;
            }
            if (report.type === 'outbound-rtp' && report.kind === 'video') {
              packetsSent += report.packetsSent || 0;
            }
          });

          const lossRatio = packetsSent > 0 ? packetsLost / (packetsSent + packetsLost) : 0;
          if (rttMs > 350 || lossRatio > 0.08) {
            nextQualities[peerId] = 'poor';
            shouldDownshift = true;
          } else if (rttMs > 180 || lossRatio > 0.03) {
            nextQualities[peerId] = 'fair';
          } else if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') {
            nextQualities[peerId] = 'good';
          }
        } catch {
          // keep current quality
        }
      }

      if (Object.keys(nextQualities).length > 0) {
        setPeerQualities((prev) => ({ ...prev, ...nextQualities }));
      }

      if (shouldDownshift && qualityModeRef.current === '720p') {
        downshiftTo480p();
      }
    }, 3500);
  }, [downshiftTo480p]);

  const acquireTracks = useCallback(async (wantCamera, wantMic, quality) => {
    if (!wantCamera && !wantMic) {
      return new MediaStream();
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Camera/microphone access requires HTTPS or localhost.');
    }

    const constraints = {
      audio: wantMic
        ? {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          }
        : false,
      video: wantCamera ? VIDEO_CONSTRAINTS[quality] || VIDEO_CONSTRAINTS['720p'] : false,
    };

    try {
      return await navigator.mediaDevices.getUserMedia(constraints);
    } catch (err) {
      if (wantCamera && wantMic) {
        try {
          const audioOnly = await navigator.mediaDevices.getUserMedia({
            audio: constraints.audio,
            video: false,
          });
          setVideoError('Camera unavailable; joined with microphone only.');
          return audioOnly;
        } catch {
          throw err;
        }
      }
      throw err;
    }
  }, []);

  const joinCall = useCallback(
    async ({ withCamera = true, withMic = true } = {}) => {
      if (!leagueId || !myUserId) return;
      setVideoError(null);
      setJoining(true);

      try {
        try {
          const iceRes = await videoAPI.getIceConfig(leagueId);
          if (iceRes?.success && iceRes.data?.iceServers?.length > 0) {
            iceServersRef.current = iceRes.data.iceServers;
          }
        } catch {
          // keep cached ICE servers
        }

        const stream = await acquireTracks(withCamera, withMic, '720p');
        const actualCam = stream.getVideoTracks().length > 0;
        const actualMic = stream.getAudioTracks().length > 0;

        localStreamRef.current = stream;
        setLocalStream(stream);
        setCameraEnabled(actualCam);
        setMicEnabled(actualMic);
        setQualityMode('720p');
        setInCall(true);
        inCallRef.current = true;
        cameraEnabledRef.current = actualCam;
        micEnabledRef.current = actualMic;
        qualityModeRef.current = '720p';

        publishJoin(actualCam, actualMic, '720p');
        startStatsMonitor();
      } catch (err) {
        setVideoError(err?.message || 'Unable to access camera or microphone.');
        setInCall(false);
        inCallRef.current = false;
      } finally {
        setJoining(false);
      }
    },
    [acquireTracks, leagueId, myUserId, publishJoin, startStatsMonitor]
  );

  const leaveCall = useCallback(() => {
    const client = stompClientRef.current;
    if (client && client.connected && leagueId) {
      client.publish({
        destination: `/app/video/${leagueId}/leave`,
        body: '{}',
      });
    }
    setInCall(false);
    inCallRef.current = false;
    setCameraEnabled(false);
    setMicEnabled(false);
    cleanupAllMediaAndPeers();
  }, [cleanupAllMediaAndPeers, leagueId]);

  const attachTrackToPeers = useCallback(
    async (track) => {
      for (const pc of Object.values(peerConnectionsRef.current)) {
        const transceiver = pc
          .getTransceivers()
          .find(
            (t) =>
              t.receiver?.track?.kind === track.kind ||
              t.sender?.track?.kind === track.kind
          );

        if (transceiver?.sender) {
          await transceiver.sender.replaceTrack(track);
        } else {
          pc.addTrack(track, localStreamRef.current);
        }
        await applyAdaptiveBitrate(
          pc,
          qualityModeRef.current,
          Object.keys(peerConnectionsRef.current).length + 1
        );
      }
    },
    [applyAdaptiveBitrate]
  );

  const toggleCamera = useCallback(async () => {
    if (!inCallRef.current) return;
    setVideoError(null);

    const stream = localStreamRef.current || new MediaStream();
    const existingTrack = stream.getVideoTracks()[0];

    if (cameraEnabledRef.current && existingTrack) {
      existingTrack.enabled = false;
      existingTrack.stop();
      stream.removeTrack(existingTrack);
      for (const pc of Object.values(peerConnectionsRef.current)) {
        const sender = pc.getSenders().find((s) => s.track === existingTrack);
        if (sender) {
          await sender.replaceTrack(null);
        }
      }
      setCameraEnabled(false);
      cameraEnabledRef.current = false;
      setLocalStream(new MediaStream(stream.getTracks()));
      publishMediaState(false, micEnabledRef.current, qualityModeRef.current);
      return;
    }

    try {
      const camStream = await navigator.mediaDevices.getUserMedia({
        video: VIDEO_CONSTRAINTS[qualityModeRef.current] || VIDEO_CONSTRAINTS['720p'],
      });
      const newTrack = camStream.getVideoTracks()[0];
      stream.addTrack(newTrack);
      localStreamRef.current = stream;
      setLocalStream(new MediaStream(stream.getTracks()));
      await attachTrackToPeers(newTrack);
      setCameraEnabled(true);
      cameraEnabledRef.current = true;
      publishMediaState(true, micEnabledRef.current, qualityModeRef.current);
    } catch (err) {
      setVideoError(err?.message || 'Unable to turn camera on.');
    }
  }, [attachTrackToPeers, publishMediaState]);

  const toggleMic = useCallback(async () => {
    if (!inCallRef.current) return;
    setVideoError(null);

    const stream = localStreamRef.current || new MediaStream();
    const existingTrack = stream.getAudioTracks()[0];

    if (existingTrack) {
      const nextEnabled = !micEnabledRef.current;
      existingTrack.enabled = nextEnabled;
      setMicEnabled(nextEnabled);
      micEnabledRef.current = nextEnabled;
      publishMediaState(cameraEnabledRef.current, nextEnabled, qualityModeRef.current);
      return;
    }

    try {
      const micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      const newTrack = micStream.getAudioTracks()[0];
      stream.addTrack(newTrack);
      localStreamRef.current = stream;
      setLocalStream(new MediaStream(stream.getTracks()));
      await attachTrackToPeers(newTrack);
      setMicEnabled(true);
      micEnabledRef.current = true;
      publishMediaState(cameraEnabledRef.current, true, qualityModeRef.current);
    } catch (err) {
      setVideoError(err?.message || 'Unable to access microphone.');
    }
  }, [attachTrackToPeers, publishMediaState]);

  return {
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
  };
};
