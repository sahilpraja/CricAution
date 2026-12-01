package com.dpl.service;

import com.dpl.dto.leaderboard.LeagueLeaderboardResponse;
import com.dpl.dto.leaderboard.SeasonStatisticsResponse;
import com.dpl.dto.leaderboard.TreatTrackerResponse;

import java.util.UUID;

public interface LeaderboardService {
    LeagueLeaderboardResponse getLeaderboard(UUID leagueId);
    TreatTrackerResponse getTreatTracker(UUID leagueId);
    SeasonStatisticsResponse getSeasonStatistics(UUID leagueId);
    void broadcastLeaderboardUpdate(UUID leagueId);
}
