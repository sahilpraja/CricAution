package com.dpl.service;

import com.dpl.dto.admin.*;
import com.dpl.dto.auction.AuctionResponse;
import com.dpl.dto.league.FranchiseResponse;
import com.dpl.dto.league.LeagueResponse;
import com.dpl.dto.player.PlayerCreateRequest;
import com.dpl.dto.player.PlayerResponse;
import com.dpl.dto.player.PlayerUpdateRequest;
import com.dpl.entity.FinalSeasonResult;

import java.util.List;
import java.util.UUID;

public interface AdminService {
    AdminOverviewStatsResponse getOverviewStats();
    PlayerResponse addPlayer(PlayerCreateRequest request);
    PlayerResponse updatePlayer(UUID playerId, PlayerUpdateRequest request);
    void deletePlayer(UUID playerId);
    PlayerResponse togglePlayerActive(UUID playerId);
    AuctionResponse createAuction(CreateAuctionRequest request);
    List<AuctionResponse> getAllAuctions();
    AuctionResponse getAuction(UUID auctionId);
    AuctionResponse updateAuction(UUID auctionId, UpdateAuctionRequest request);
    void deleteAuction(UUID auctionId);
    List<PlayerResponse> selectAuctionPlayers(UUID auctionId, SelectAuctionPlayersRequest request);
    List<PlayerResponse> getAuctionSelectedPlayers(UUID auctionId);
    AuctionResponse lockAuctionSelection(UUID auctionId, boolean isLocked);
    FinalSeasonResultResponse updateFinalSeasonResults(UUID leagueId, UpdateFinalResultRequest request);
    FinalSeasonResultResponse getFinalSeasonResults(UUID leagueId);
    List<LeagueResponse> getAllLeagues();
    void deleteLeague(UUID leagueId);
    List<PlayerResponse> getAllPlayersForAdmin();
    List<FranchisePlayerItemResponse> getFranchisePlayers(UUID franchiseId);
    FranchisePlayerItemResponse addFranchisePlayer(UUID franchiseId, AddFranchisePlayerRequest request);
    FranchisePlayerItemResponse replaceFranchisePlayer(UUID franchiseId, UUID purchaseId, ReplaceFranchisePlayerRequest request);
    FranchiseResponse adjustFranchisePurse(UUID franchiseId, AdjustFranchisePurseRequest request);
}
