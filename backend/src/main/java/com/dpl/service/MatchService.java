package com.dpl.service;

import com.dpl.dto.match.IplMatchResponse;
import com.dpl.dto.match.MatchPerformanceDto;
import com.dpl.dto.match.MatchScorecardResponse;

import java.util.List;
import java.util.UUID;

public interface MatchService {
    List<IplMatchResponse> getAllMatches();
    IplMatchResponse getMatchById(UUID matchId);
    MatchScorecardResponse getMatchScorecard(UUID matchId);
    MatchScorecardResponse submitMatchScorecard(UUID matchId, List<MatchPerformanceDto> performances);
    void calculateLeagueFantasyPoints(UUID matchId);
    IplMatchResponse simulateMatch(UUID matchId);
}
