package com.dpl.service;

import com.dpl.dto.league.CreateLeagueRequest;
import com.dpl.dto.league.FranchiseResponse;
import com.dpl.dto.league.JoinLeagueRequest;
import com.dpl.dto.league.LeagueResponse;

import java.util.List;
import java.util.UUID;

public interface LeagueService {
    LeagueResponse createLeague(CreateLeagueRequest request, UUID userId);
    LeagueResponse joinLeague(JoinLeagueRequest request, UUID userId);
    LeagueResponse getLeagueDetails(UUID leagueId, UUID currentUserId);
    List<LeagueResponse> getUserLeagues(UUID currentUserId);
    List<FranchiseResponse> getLeagueFranchises(UUID leagueId);
    FranchiseResponse getFranchiseDetails(UUID franchiseId);
    LeagueResponse updateLeagueSettings(UUID leagueId, UUID userId, com.dpl.dto.league.UpdateLeagueSettingsRequest request);
    void deleteLeague(UUID leagueId, UUID userId);
}
