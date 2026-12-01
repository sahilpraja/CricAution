package com.dpl.dto.leaderboard;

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
public class PlayerCapStat {
    private PlayerResponse player;
    private String franchiseName;
    private String franchiseShortCode;
    private BigDecimal totalPoints;
    private Integer totalRuns;
    private Integer totalWickets;
    private Integer totalSixes;
    private Integer totalFours;
    private BigDecimal strikeRate;
    private BigDecimal economyRate;
    private Integer matchesPlayed;
    private Integer fifties;
    private Integer hundreds;
    private String capType; // ORANGE, PURPLE, MVP, SIXES
}
