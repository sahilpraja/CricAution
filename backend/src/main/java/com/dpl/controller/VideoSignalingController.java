package com.dpl.controller;

import com.dpl.dto.common.ApiResponse;
import com.dpl.dto.video.VideoIceConfigResponse;
import com.dpl.dto.video.VideoSignalMessage;
import com.dpl.security.CustomUserDetails;
import com.dpl.service.VideoRoomService;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
public class VideoSignalingController {

    private final VideoRoomService videoRoomService;

    @GetMapping("/api/leagues/{leagueId}/video/ice-config")
    public ResponseEntity<ApiResponse<VideoIceConfigResponse>> getIceConfig(
            @PathVariable UUID leagueId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        VideoIceConfigResponse config = videoRoomService.getIceConfig(
                leagueId, userDetails.getId(), extractRole(userDetails));
        return ResponseEntity.ok(ApiResponse.success("Video ICE configuration retrieved", config));
    }

    @MessageMapping("/video/{leagueId}/join")
    public void joinVideoRoom(
            @DestinationVariable UUID leagueId,
            @Payload(required = false) MediaStatePayload payload,
            SimpMessageHeaderAccessor headerAccessor,
            Principal principal) {
        CustomUserDetails user = extractUser(principal);
        if (user == null) return;

        boolean cam = payload != null && Boolean.TRUE.equals(payload.getCameraEnabled());
        boolean mic = payload != null && Boolean.TRUE.equals(payload.getMicEnabled());
        String quality = payload != null ? payload.getQualityMode() : "720p";

        videoRoomService.joinRoom(
                leagueId, user.getId(), extractRole(user), headerAccessor.getSessionId(), cam, mic, quality);
    }

    @MessageMapping("/video/{leagueId}/leave")
    public void leaveVideoRoom(
            @DestinationVariable UUID leagueId,
            Principal principal) {
        CustomUserDetails user = extractUser(principal);
        if (user == null) return;

        videoRoomService.leaveRoom(leagueId, user.getId());
    }

    @MessageMapping("/video/{leagueId}/media-state")
    public void updateMediaState(
            @DestinationVariable UUID leagueId,
            @Payload MediaStatePayload payload,
            Principal principal) {
        CustomUserDetails user = extractUser(principal);
        if (user == null || payload == null) return;

        videoRoomService.updateMediaState(
                leagueId,
                user.getId(),
                Boolean.TRUE.equals(payload.getCameraEnabled()),
                Boolean.TRUE.equals(payload.getMicEnabled()),
                payload.getQualityMode()
        );
    }

    @MessageMapping("/video/{leagueId}/signal")
    public void relaySignal(
            @DestinationVariable UUID leagueId,
            @Payload VideoSignalMessage signal,
            Principal principal) {
        CustomUserDetails user = extractUser(principal);
        if (user == null || signal == null) return;

        videoRoomService.relaySignal(leagueId, user.getId(), user.getUsername(), extractRole(user), signal);
    }

    private String extractRole(CustomUserDetails user) {
        if (user == null || user.getAuthorities() == null) return "ROLE_USER";
        return user.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .findFirst()
                .orElse("ROLE_USER");
    }

    private CustomUserDetails extractUser(Principal principal) {
        if (principal instanceof UsernamePasswordAuthenticationToken auth
                && auth.getPrincipal() instanceof CustomUserDetails details) {
            return details;
        }
        return null;
    }

    @Data
    public static class MediaStatePayload {
        private Boolean cameraEnabled;
        private Boolean micEnabled;
        private String qualityMode;
    }
}
