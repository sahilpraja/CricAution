package com.dpl.dto.video;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VideoParticipantDto {
    private UUID userId;
    private String username;
    private String fullName;
    private String avatarUrl;
    private boolean cameraEnabled;
    private boolean micEnabled;
    private String qualityMode;
}
