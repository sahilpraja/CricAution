package com.dpl.service;

import com.dpl.dto.video.VideoIceConfigResponse;
import com.dpl.dto.video.VideoPresenceMessage;
import com.dpl.entity.User;
import com.dpl.exception.BadRequestException;
import com.dpl.repository.LeagueMemberRepository;
import com.dpl.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class VideoRoomServiceTest {

    private LeagueMemberRepository leagueMemberRepository;
    private UserRepository userRepository;
    private SimpMessagingTemplate messagingTemplate;
    private VideoRoomService videoRoomService;

    @BeforeEach
    void setUp() {
        leagueMemberRepository = mock(LeagueMemberRepository.class);
        userRepository = mock(UserRepository.class);
        messagingTemplate = mock(SimpMessagingTemplate.class);
        videoRoomService = new VideoRoomService(leagueMemberRepository, userRepository, messagingTemplate);
        ReflectionTestUtils.setField(videoRoomService, "stunUrls", "stun:stun.l.google.com:19302");
        ReflectionTestUtils.setField(videoRoomService, "turnUrls", "turn:turn.example.com:3478");
        ReflectionTestUtils.setField(videoRoomService, "turnUsername", "turnuser");
        ReflectionTestUtils.setField(videoRoomService, "turnCredential", "turnpass");
    }

    @Test
    void iceConfigIncludesStunAndTurnForLeagueMember() {
        UUID leagueId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        when(leagueMemberRepository.existsByLeagueIdAndUserId(leagueId, userId)).thenReturn(true);

        VideoIceConfigResponse config = videoRoomService.getIceConfig(leagueId, userId, "ROLE_USER");
        assertEquals(5, config.getMaxParticipants());
        assertEquals(2, config.getIceServers().size());
        assertEquals("turnuser", config.getIceServers().get(1).getUsername());
    }

    @Test
    void enforcesMaxFiveParticipantsPerRoom() {
        UUID leagueId = UUID.randomUUID();

        for (int i = 1; i <= 5; i++) {
            UUID uid = UUID.randomUUID();
            User u = User.builder().id(uid).username("user" + i).fullName("User " + i).build();
            when(leagueMemberRepository.existsByLeagueIdAndUserId(leagueId, uid)).thenReturn(true);
            when(userRepository.findById(uid)).thenReturn(Optional.of(u));
            videoRoomService.joinRoom(leagueId, uid, "ROLE_USER", "sess-" + i, false, false, "720p");
        }
        assertEquals(5, videoRoomService.getParticipants(leagueId).size());

        // 6th participant should be rejected with ROOM_FULL
        UUID sixth = UUID.randomUUID();
        User u6 = User.builder().id(sixth).username("user6").fullName("User 6").build();
        when(leagueMemberRepository.existsByLeagueIdAndUserId(leagueId, sixth)).thenReturn(true);
        when(userRepository.findById(sixth)).thenReturn(Optional.of(u6));

        videoRoomService.joinRoom(leagueId, sixth, "ROLE_USER", "sess-6", true, true, "720p");
        assertEquals(5, videoRoomService.getParticipants(leagueId).size());
        verify(messagingTemplate, atLeastOnce()).convertAndSend(
                eq("/topic/league/" + leagueId + "/video/presence"),
                argThat((Object msg) -> msg instanceof VideoPresenceMessage p && "ROOM_FULL".equals(p.getEventType()))
        );
    }

    @Test
    void rejectsNonLeagueMember() {
        UUID leagueId = UUID.randomUUID();
        UUID outsiderId = UUID.randomUUID();
        when(leagueMemberRepository.existsByLeagueIdAndUserId(leagueId, outsiderId)).thenReturn(false);

        assertThrows(BadRequestException.class,
                () -> videoRoomService.getIceConfig(leagueId, outsiderId, "ROLE_USER"));
    }
}
