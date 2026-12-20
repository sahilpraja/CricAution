package com.dpl.dto.video;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VideoIceConfigResponse {
    private int maxParticipants;
    private List<IceServerDto> iceServers;
    private List<VideoParticipantDto> activeParticipants;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class IceServerDto {
        private List<String> urls;
        private String username;
        private String credential;
    }
}
