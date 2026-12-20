package com.dpl.dto.video;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VideoSignalMessage {
    private String type; // OFFER, ANSWER, ICE_CANDIDATE, RENEGOTIATE
    private UUID fromUserId;
    private String fromUsername;
    private UUID targetUserId;
    private Map<String, Object> sdp;
    private Map<String, Object> candidate;
}
