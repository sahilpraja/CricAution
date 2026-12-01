package com.dpl.dto.leaderboard;

import com.dpl.dto.league.FranchiseResponse;
import com.dpl.dto.player.PlayerResponse;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LeaderboardEntryResponse {
    private Integer rank;
    private FranchiseResponse franchise;
    private BigDecimal totalPoints;
    private Long matchesPlayed;
    private BigDecimal averagePointsPerMatch;
    private BigDecimal lastMatchPoints;
    private PlayerResponse topScorer;
    private BigDecimal topScorerPoints;
    private Boolean isLeader;
    private Boolean isLastPlace;
}
