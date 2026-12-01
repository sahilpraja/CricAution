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
public class SeasonStatisticsResponse {
    private UUID leagueId;
    private String leagueName;
    private String season;
    private Integer totalMatchesScored;

    // Caps & Awards
    private PlayerCapStat mvpPlayer;
    private PlayerCapStat orangeCap;
    private PlayerCapStat purpleCap;
    private PlayerCapStat maxSixes;

    // Notable Records
    private MatchRecordStat bestFranchiseMatch;
    private MatchRecordStat bestPlayerMatch;

    // League Aggregate Stats
    private Integer totalLeagueRuns;
    private Integer totalLeagueWickets;
    private Integer totalLeagueSixes;
    private Integer totalLeagueFours;
    private BigDecimal totalLeagueFantasyPoints;

    // Franchise Season Breakdowns
    private List<FranchiseSeasonStat> franchiseStats;

    // Head-to-Head Comparisons
    private List<HeadToHeadMatchup> headToHead;
}
