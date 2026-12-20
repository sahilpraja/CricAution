package com.dpl.dto.video;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VideoPresenceMessage {
    private String eventType; // JOINED, LEFT, MEDIA_STATE, SYNC, ROOM_FULL
    private UUID leagueId;
    private UUID actorUserId;
    private String message;
    private int maxParticipants;
    private List<VideoParticipantDto> participants;
    private Instant timestamp;
}
