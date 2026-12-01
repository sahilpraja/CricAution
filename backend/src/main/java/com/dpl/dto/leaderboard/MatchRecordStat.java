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
public class MatchRecordStat {
    private String title;
    private String franchiseName;
    private String franchiseShortCode;
    private String playerName;
    private Integer matchNumber;
    private String vsTeams;
    private BigDecimal points;
    private String details;
}
