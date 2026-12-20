package com.dpl.controller;

import com.dpl.dto.common.ApiResponse;
import com.dpl.dto.league.CreateLeagueRequest;
import com.dpl.dto.league.FranchiseResponse;
import com.dpl.dto.league.JoinLeagueRequest;
import com.dpl.dto.league.LeagueResponse;
import com.dpl.security.CustomUserDetails;
import com.dpl.service.LeagueService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/leagues")
@RequiredArgsConstructor
public class LeagueController {

    private final LeagueService leagueService;

    @PostMapping
    public ResponseEntity<ApiResponse<LeagueResponse>> createLeague(
            @Valid @RequestBody CreateLeagueRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        LeagueResponse response = leagueService.createLeague(request, userDetails.getId());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("League created successfully", response));
    }

    @PostMapping("/join")
    public ResponseEntity<ApiResponse<LeagueResponse>> joinLeague(
            @Valid @RequestBody JoinLeagueRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        LeagueResponse response = leagueService.joinLeague(request, userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("Joined league successfully", response));
    }

    @GetMapping("/my")
    public ResponseEntity<ApiResponse<List<LeagueResponse>>> getMyLeagues(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        List<LeagueResponse> leagues = leagueService.getUserLeagues(userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("User leagues retrieved", leagues));
    }

    @GetMapping("/{leagueId}")
    public ResponseEntity<ApiResponse<LeagueResponse>> getLeagueDetails(
            @PathVariable UUID leagueId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        LeagueResponse league = leagueService.getLeagueDetails(leagueId, userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("League details retrieved", league));
    }

    @GetMapping("/{leagueId}/franchises")
    public ResponseEntity<ApiResponse<List<FranchiseResponse>>> getLeagueFranchises(
            @PathVariable UUID leagueId) {
        List<FranchiseResponse> franchises = leagueService.getLeagueFranchises(leagueId);
        return ResponseEntity.ok(ApiResponse.success("Franchises retrieved", franchises));
    }

    @PutMapping("/{leagueId}/settings")
    public ResponseEntity<ApiResponse<LeagueResponse>> updateLeagueSettings(
            @PathVariable UUID leagueId,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody com.dpl.dto.league.UpdateLeagueSettingsRequest request) {
        LeagueResponse updated = leagueService.updateLeagueSettings(leagueId, userDetails.getId(), request);
        return ResponseEntity.ok(ApiResponse.success("League settings updated successfully", updated));
    }

    @DeleteMapping("/{leagueId}")
    public ResponseEntity<ApiResponse<String>> deleteLeague(
            @PathVariable UUID leagueId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        leagueService.deleteLeague(leagueId, userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("League permanently deleted"));
    }
}
