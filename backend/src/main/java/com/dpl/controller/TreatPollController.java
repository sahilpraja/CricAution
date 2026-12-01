package com.dpl.controller;

import com.dpl.dto.common.ApiResponse;
import com.dpl.dto.treat.CastVoteRequest;
import com.dpl.dto.treat.TreatPollResponse;
import com.dpl.security.CustomUserDetails;
import com.dpl.service.TreatPollService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/leagues/{leagueId}/treat-poll")
@RequiredArgsConstructor
public class TreatPollController {

    private final TreatPollService treatPollService;

    @GetMapping
    public ResponseEntity<ApiResponse<TreatPollResponse>> getTreatPoll(
            @PathVariable UUID leagueId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        TreatPollResponse response = treatPollService.getTreatPoll(leagueId, userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PostMapping("/vote")
    public ResponseEntity<ApiResponse<TreatPollResponse>> castVote(
            @PathVariable UUID leagueId,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody CastVoteRequest request) {
        TreatPollResponse response = treatPollService.castVote(leagueId, userDetails.getId(), request);
        return ResponseEntity.ok(ApiResponse.success("Vote registered successfully!", response));
    }
}
