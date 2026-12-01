package com.dpl.controller;

import com.dpl.dto.common.ApiResponse;
import com.dpl.dto.match.IplMatchResponse;
import com.dpl.dto.match.MatchPerformanceDto;
import com.dpl.dto.match.MatchScorecardResponse;
import com.dpl.service.MatchService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/matches")
@RequiredArgsConstructor
public class MatchController {

    private final MatchService matchService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<IplMatchResponse>>> getAllMatches() {
        List<IplMatchResponse> matches = matchService.getAllMatches();
        return ResponseEntity.ok(ApiResponse.success(matches));
    }

    @GetMapping("/{matchId}")
    public ResponseEntity<ApiResponse<IplMatchResponse>> getMatchById(@PathVariable UUID matchId) {
        IplMatchResponse match = matchService.getMatchById(matchId);
        return ResponseEntity.ok(ApiResponse.success(match));
    }

    @GetMapping("/{matchId}/scorecard")
    public ResponseEntity<ApiResponse<MatchScorecardResponse>> getMatchScorecard(@PathVariable UUID matchId) {
        MatchScorecardResponse scorecard = matchService.getMatchScorecard(matchId);
        return ResponseEntity.ok(ApiResponse.success(scorecard));
    }

    @PostMapping("/{matchId}/scorecard")
    public ResponseEntity<ApiResponse<MatchScorecardResponse>> submitMatchScorecard(
            @PathVariable UUID matchId,
            @Valid @RequestBody List<MatchPerformanceDto> performances) {
        MatchScorecardResponse scorecard = matchService.submitMatchScorecard(matchId, performances);
        return ResponseEntity.ok(ApiResponse.success("Scorecard processed and fantasy points allocated!", scorecard));
    }

    @PostMapping("/{matchId}/simulate")
    public ResponseEntity<ApiResponse<IplMatchResponse>> simulateMatch(@PathVariable UUID matchId) {
        IplMatchResponse match = matchService.simulateMatch(matchId);
        return ResponseEntity.ok(ApiResponse.success("Match simulated and fantasy points calculated!", match));
    }
}
