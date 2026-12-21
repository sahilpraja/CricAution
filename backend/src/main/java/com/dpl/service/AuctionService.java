package com.dpl.service;

import com.dpl.dto.auction.AuctionHistoryItemResponse;
import com.dpl.dto.auction.AuctionStateResponse;
import com.dpl.dto.auction.NominatePlayerRequest;
import com.dpl.dto.auction.PlaceBidRequest;

import java.util.List;
import java.util.UUID;

public interface AuctionService {
    AuctionStateResponse getAuctionState(UUID leagueId);
    AuctionStateResponse startAuction(UUID leagueId, UUID userId);
    AuctionStateResponse pauseAuction(UUID leagueId, UUID userId);
    AuctionStateResponse nominatePlayer(UUID leagueId, NominatePlayerRequest request, UUID userId);
    AuctionStateResponse nominateNextAvailablePlayer(UUID leagueId, UUID userId);
    AuctionStateResponse placeBid(UUID leagueId, PlaceBidRequest request, UUID userId);
    AuctionStateResponse optOutLot(UUID leagueId, UUID lotId, UUID userId);
    AuctionStateResponse skipLot(UUID leagueId, UUID lotId, UUID userId);
    AuctionStateResponse reAuctionLot(UUID leagueId, UUID lotId, UUID userId);
    List<AuctionHistoryItemResponse> getAuctionHistory(UUID leagueId);
    void deleteAuction(UUID leagueId, UUID userId);
    void processTimerTick();
}
