package com.dpl.dto.leaderboard;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LeagueLeaderboardResponse {
    private UUID leagueId;
    private String leagueName;
    private String season;
    private Integer totalTeams;
    private List<LeaderboardEntryResponse> standings;
    private TreatTrackerResponse treatTracker;
}
