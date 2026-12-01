package com.dpl.dto.leaderboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FranchiseSeasonStat {
    private UUID franchiseId;
    private String franchiseName;
    private String shortCode;
    private String ownerName;
    private String logoUrl;
    private Integer rank;
    private BigDecimal totalPoints;
    private Long matchesPlayed;
    private Integer totalRuns;
    private Integer totalWickets;
    private Integer totalSixes;
    private Integer totalFours;
    private BigDecimal captainPointsContribution;
    private BigDecimal highestMatchScore;
    private List<BigDecimal> recentMatchScores;
    private String treatThreatLevel; // SAFE, MEDIUM, HIGH, CRITICAL
}
