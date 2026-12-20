package com.dpl.service;

import com.dpl.dto.video.VideoIceConfigResponse;
import com.dpl.dto.video.VideoParticipantDto;
import com.dpl.dto.video.VideoPresenceMessage;
import com.dpl.dto.video.VideoSignalMessage;
import com.dpl.entity.User;
import com.dpl.exception.BadRequestException;
import com.dpl.repository.LeagueMemberRepository;
import com.dpl.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Service;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
@RequiredArgsConstructor
public class VideoRoomService {

    public static final int MAX_PARTICIPANTS = 5;

    private final LeagueMemberRepository leagueMemberRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    @Value("${dpl.webrtc.stun-urls:stun:stun.l.google.com:19302,stun:stun1.l.google.com:19302,stun:stun.cloudflare.com:3478}")
    private String stunUrls;

    @Value("${dpl.webrtc.turn-urls:}")
    private String turnUrls;

    @Value("${dpl.webrtc.turn-username:}")
    private String turnUsername;

    @Value("${dpl.webrtc.turn-credential:}")
    private String turnCredential;

    // leagueId -> (userId -> ParticipantSession)
    private final Map<UUID, Map<UUID, ParticipantSession>> rooms = new ConcurrentHashMap<>();
    // sessionId -> SessionRef
    private final Map<String, SessionRef> sessionIndex = new ConcurrentHashMap<>();

    private record SessionRef(UUID leagueId, UUID userId) {}

    private static class ParticipantSession {
        final UUID userId;
        final String username;
        final String fullName;
        final String avatarUrl;
        String sessionId;
        boolean cameraEnabled;
        boolean micEnabled;
        String qualityMode;

        ParticipantSession(User user, String sessionId, boolean cameraEnabled, boolean micEnabled, String qualityMode) {
            this.userId = user.getId();
            this.username = user.getUsername();
            this.fullName = user.getFullName();
            this.avatarUrl = user.getAvatarUrl();
            this.sessionId = sessionId;
            this.cameraEnabled = cameraEnabled;
            this.micEnabled = micEnabled;
            this.qualityMode = qualityMode != null ? qualityMode : "720p";
        }

        VideoParticipantDto toDto() {
            return VideoParticipantDto.builder()
                    .userId(userId)
                    .username(username)
                    .fullName(fullName)
                    .avatarUrl(avatarUrl)
                    .cameraEnabled(cameraEnabled)
                    .micEnabled(micEnabled)
                    .qualityMode(qualityMode)
                    .build();
        }
    }

    public void assertCanAccessLeague(UUID leagueId, UUID userId, String role) {
        if ("ROLE_SUPER_ADMIN".equals(role)) {
            return;
        }
        if (!leagueMemberRepository.existsByLeagueIdAndUserId(leagueId, userId)) {
            throw new BadRequestException("You are not a member of this league's video room.");
        }
    }

    public VideoIceConfigResponse getIceConfig(UUID leagueId, UUID userId, String role) {
        assertCanAccessLeague(leagueId, userId, role);

        List<VideoIceConfigResponse.IceServerDto> servers = new ArrayList<>();
        if (stunUrls != null && !stunUrls.isBlank()) {
            List<String> stunList = Arrays.stream(stunUrls.split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .toList();
            if (!stunList.isEmpty()) {
                servers.add(VideoIceConfigResponse.IceServerDto.builder().urls(stunList).build());
            }
        }

        if (turnUrls != null && !turnUrls.isBlank()) {
            List<String> turnList = Arrays.stream(turnUrls.split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .toList();
            if (!turnList.isEmpty()) {
                servers.add(VideoIceConfigResponse.IceServerDto.builder()
                        .urls(turnList)
                        .username(turnUsername)
                        .credential(turnCredential)
                        .build());
            }
        }

        return VideoIceConfigResponse.builder()
                .maxParticipants(MAX_PARTICIPANTS)
                .iceServers(servers)
                .activeParticipants(getParticipants(leagueId))
                .build();
    }

    public List<VideoParticipantDto> getParticipants(UUID leagueId) {
        Map<UUID, ParticipantSession> room = rooms.get(leagueId);
        if (room == null) {
            return List.of();
        }
        synchronized (room) {
            return room.values().stream().map(ParticipantSession::toDto).toList();
        }
    }

    public void joinRoom(UUID leagueId, UUID userId, String role, String sessionId,
                         boolean cameraEnabled, boolean micEnabled, String qualityMode) {
        assertCanAccessLeague(leagueId, userId, role);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BadRequestException("User not found"));

        Map<UUID, ParticipantSession> room = rooms.computeIfAbsent(leagueId, k -> new LinkedHashMap<>());
        List<VideoParticipantDto> snapshot;
        boolean rejectedFull = false;

        synchronized (room) {
            boolean alreadyInRoom = room.containsKey(userId);
            if (!alreadyInRoom && room.size() >= MAX_PARTICIPANTS) {
                rejectedFull = true;
            } else {
                ParticipantSession session = room.get(userId);
                if (session == null) {
                    session = new ParticipantSession(user, sessionId, cameraEnabled, micEnabled, qualityMode);
                    room.put(userId, session);
                } else {
                    if (session.sessionId != null) {
                        sessionIndex.remove(session.sessionId);
                    }
                    session.sessionId = sessionId;
                    session.cameraEnabled = cameraEnabled;
                    session.micEnabled = micEnabled;
                    if (qualityMode != null) {
                        session.qualityMode = qualityMode;
                    }
                }
                if (sessionId != null) {
                    sessionIndex.put(sessionId, new SessionRef(leagueId, userId));
                }
            }
            snapshot = room.values().stream().map(ParticipantSession::toDto).toList();
        }

        if (rejectedFull) {
            broadcastPresence(leagueId, VideoPresenceMessage.builder()
                    .eventType("ROOM_FULL")
                    .leagueId(leagueId)
                    .actorUserId(userId)
                    .message("Video room is full (maximum " + MAX_PARTICIPANTS + " participants).")
                    .maxParticipants(MAX_PARTICIPANTS)
                    .participants(snapshot)
                    .timestamp(Instant.now())
                    .build());
            return;
        }

        log.info("User {} joined video room for league {} (count={}/{})",
                user.getUsername(), leagueId, snapshot.size(), MAX_PARTICIPANTS);

        broadcastPresence(leagueId, VideoPresenceMessage.builder()
                .eventType("JOINED")
                .leagueId(leagueId)
                .actorUserId(userId)
                .message(user.getFullName() + " joined the video call")
                .maxParticipants(MAX_PARTICIPANTS)
                .participants(snapshot)
                .timestamp(Instant.now())
                .build());
    }

    public void updateMediaState(UUID leagueId, UUID userId, boolean cameraEnabled, boolean micEnabled, String qualityMode) {
        Map<UUID, ParticipantSession> room = rooms.get(leagueId);
        if (room == null) return;

        List<VideoParticipantDto> snapshot = null;
        synchronized (room) {
            ParticipantSession session = room.get(userId);
            if (session != null) {
                session.cameraEnabled = cameraEnabled;
                session.micEnabled = micEnabled;
                if (qualityMode != null && !qualityMode.isBlank()) {
                    session.qualityMode = qualityMode;
                }
                snapshot = room.values().stream().map(ParticipantSession::toDto).toList();
            }
        }

        if (snapshot != null) {
            broadcastPresence(leagueId, VideoPresenceMessage.builder()
                    .eventType("MEDIA_STATE")
                    .leagueId(leagueId)
                    .actorUserId(userId)
                    .maxParticipants(MAX_PARTICIPANTS)
                    .participants(snapshot)
                    .timestamp(Instant.now())
                    .build());
        }
    }

    public void leaveRoom(UUID leagueId, UUID userId) {
        Map<UUID, ParticipantSession> room = rooms.get(leagueId);
        if (room == null) return;

        ParticipantSession removed;
        List<VideoParticipantDto> snapshot;
        synchronized (room) {
            removed = room.remove(userId);
            if (removed != null && removed.sessionId != null) {
                sessionIndex.remove(removed.sessionId);
            }
            snapshot = room.values().stream().map(ParticipantSession::toDto).toList();
            if (room.isEmpty()) {
                rooms.remove(leagueId);
            }
        }

        if (removed != null) {
            log.info("User {} left video room for league {}", removed.username, leagueId);
            broadcastPresence(leagueId, VideoPresenceMessage.builder()
                    .eventType("LEFT")
                    .leagueId(leagueId)
                    .actorUserId(userId)
                    .message(removed.fullName + " left the video call")
                    .maxParticipants(MAX_PARTICIPANTS)
                    .participants(snapshot)
                    .timestamp(Instant.now())
                    .build());
        }
    }

    public void relaySignal(UUID leagueId, UUID fromUserId, String fromUsername, String role, VideoSignalMessage signal) {
        assertCanAccessLeague(leagueId, fromUserId, role);
        if (signal.getTargetUserId() == null) {
            return;
        }
        signal.setFromUserId(fromUserId);
        signal.setFromUsername(fromUsername);
        messagingTemplate.convertAndSend("/topic/league/" + leagueId + "/video/signal", signal);
    }

    @EventListener
    public void handleSessionDisconnect(SessionDisconnectEvent event) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
        String sessionId = accessor.getSessionId();
        if (sessionId == null) return;

        SessionRef ref = sessionIndex.remove(sessionId);
        if (ref != null) {
            leaveRoom(ref.leagueId(), ref.userId());
        }
    }

    private void broadcastPresence(UUID leagueId, VideoPresenceMessage message) {
        messagingTemplate.convertAndSend("/topic/league/" + leagueId + "/video/presence", message);
    }
}
