package com.dpl.service;

import com.dpl.dto.squad.CaptainSelectionRequest;
import com.dpl.dto.squad.FranchiseSquadResponse;

import java.util.List;
import java.util.UUID;

public interface SquadService {
    FranchiseSquadResponse getMySquad(UUID leagueId, UUID userId);
    FranchiseSquadResponse getFranchiseSquad(UUID franchiseId);
    List<FranchiseSquadResponse> getAllLeagueSquads(UUID leagueId);
    FranchiseSquadResponse selectCaptainAndViceCaptain(UUID leagueId, UUID userId, CaptainSelectionRequest request);
}
