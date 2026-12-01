package com.dpl.controller;

import com.dpl.dto.common.ApiResponse;
import com.dpl.dto.points.MyFranchisePointsPlayerDto;
import com.dpl.dto.points.PlayerDailyPointResponse;
import com.dpl.dto.points.PlayerPointsHistoryResponse;
import com.dpl.dto.points.SubmitDailyPointsRequest;
import com.dpl.security.CustomUserDetails;
import com.dpl.service.DailyPointsService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/points")
@RequiredArgsConstructor
public class PointsController {

    private final DailyPointsService dailyPointsService;

    @GetMapping("/my-players")
    public ResponseEntity<ApiResponse<List<MyFranchisePointsPlayerDto>>> getMyPlayers(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam UUID leagueId
    ) {
        List<MyFranchisePointsPlayerDto> response = dailyPointsService.getMyPurchasedPlayersForPoints(userDetails.getId(), leagueId);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PostMapping("/submit")
    public ResponseEntity<ApiResponse<List<PlayerDailyPointResponse>>> submitDailyPoints(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody SubmitDailyPointsRequest request
    ) {
        List<PlayerDailyPointResponse> response = dailyPointsService.submitDailyPoints(userDetails.getId(), request);
        return ResponseEntity.ok(ApiResponse.success("Daily points successfully saved and franchise scores recalculated", response));
    }

    @GetMapping("/history")
    public ResponseEntity<ApiResponse<List<PlayerPointsHistoryResponse>>> getPointsHistory(
            @RequestParam(required = false) UUID leagueId,
            @RequestParam(required = false) UUID franchiseId,
            @RequestParam(required = false) UUID playerId
    ) {
        List<PlayerPointsHistoryResponse> response = dailyPointsService.getPointsHistory(leagueId, franchiseId, playerId);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/league/{leagueId}")
    public ResponseEntity<ApiResponse<List<PlayerDailyPointResponse>>> getLeaguePoints(@PathVariable UUID leagueId) {
        List<PlayerDailyPointResponse> response = dailyPointsService.getAllPointsForLeague(leagueId);
        return ResponseEntity.ok(ApiResponse.success(response));
    }
}
