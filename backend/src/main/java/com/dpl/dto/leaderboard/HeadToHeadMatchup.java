package com.dpl.dto.leaderboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HeadToHeadMatchup {
    private String team1Name;
    private String team1ShortCode;
    private BigDecimal team1Points;
    private String team2Name;
    private String team2ShortCode;
    private BigDecimal team2Points;
    private String leaderShortCode;
    private BigDecimal leadPoints;
}
