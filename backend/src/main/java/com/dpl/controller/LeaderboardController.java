package com.dpl.controller;

import com.dpl.dto.common.ApiResponse;
import com.dpl.dto.leaderboard.LeagueLeaderboardResponse;
import com.dpl.dto.leaderboard.SeasonStatisticsResponse;
import com.dpl.dto.leaderboard.TreatTrackerResponse;
import com.dpl.service.LeaderboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/leagues/{leagueId}/leaderboard")
@RequiredArgsConstructor
public class LeaderboardController {

    private final LeaderboardService leaderboardService;

    @GetMapping
    public ResponseEntity<ApiResponse<LeagueLeaderboardResponse>> getLeaderboard(@PathVariable UUID leagueId) {
        LeagueLeaderboardResponse response = leaderboardService.getLeaderboard(leagueId);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/treat-tracker")
    public ResponseEntity<ApiResponse<TreatTrackerResponse>> getTreatTracker(@PathVariable UUID leagueId) {
        TreatTrackerResponse response = leaderboardService.getTreatTracker(leagueId);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/season-stats")
    public ResponseEntity<ApiResponse<SeasonStatisticsResponse>> getSeasonStatistics(@PathVariable UUID leagueId) {
        SeasonStatisticsResponse response = leaderboardService.getSeasonStatistics(leagueId);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PostMapping("/broadcast")
    public ResponseEntity<ApiResponse<String>> broadcastLeaderboard(@PathVariable UUID leagueId) {
        leaderboardService.broadcastLeaderboardUpdate(leagueId);
        return ResponseEntity.ok(ApiResponse.success("Leaderboard update broadcasted via STOMP WebSocket"));
    }
}
