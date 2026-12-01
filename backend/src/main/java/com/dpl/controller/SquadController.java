package com.dpl.controller;

import com.dpl.dto.common.ApiResponse;
import com.dpl.dto.squad.CaptainSelectionRequest;
import com.dpl.dto.squad.FranchiseSquadResponse;
import com.dpl.security.CustomUserDetails;
import com.dpl.service.SquadService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/leagues/{leagueId}/squads")
@RequiredArgsConstructor
public class SquadController {

    private final SquadService squadService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<FranchiseSquadResponse>>> getAllLeagueSquads(
            @PathVariable UUID leagueId) {
        List<FranchiseSquadResponse> squads = squadService.getAllLeagueSquads(leagueId);
        return ResponseEntity.ok(ApiResponse.success(squads));
    }

    @GetMapping("/my")
    public ResponseEntity<ApiResponse<FranchiseSquadResponse>> getMySquad(
            @PathVariable UUID leagueId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        FranchiseSquadResponse squad = squadService.getMySquad(leagueId, userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success(squad));
    }

    @GetMapping("/{franchiseId}")
    public ResponseEntity<ApiResponse<FranchiseSquadResponse>> getFranchiseSquad(
            @PathVariable UUID leagueId,
            @PathVariable UUID franchiseId) {
        FranchiseSquadResponse squad = squadService.getFranchiseSquad(franchiseId);
        return ResponseEntity.ok(ApiResponse.success(squad));
    }

    @PostMapping("/captain")
    public ResponseEntity<ApiResponse<FranchiseSquadResponse>> selectCaptainAndViceCaptain(
            @PathVariable UUID leagueId,
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody CaptainSelectionRequest request) {
        FranchiseSquadResponse updatedSquad = squadService.selectCaptainAndViceCaptain(
                leagueId, userDetails.getId(), request);
        return ResponseEntity.ok(ApiResponse.success(
                "Captain and Vice-Captain successfully updated!", updatedSquad));
    }
}
