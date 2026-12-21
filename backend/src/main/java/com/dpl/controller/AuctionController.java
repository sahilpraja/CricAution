package com.dpl.controller;

import com.dpl.dto.auction.AuctionHistoryItemResponse;
import com.dpl.dto.auction.AuctionStateResponse;
import com.dpl.dto.auction.NominatePlayerRequest;
import com.dpl.dto.auction.PlaceBidRequest;
import com.dpl.dto.common.ApiResponse;
import com.dpl.security.CustomUserDetails;
import com.dpl.service.AuctionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/auctions")
@RequiredArgsConstructor
public class AuctionController {

    private final AuctionService auctionService;

    @GetMapping("/{leagueId}")
    public ResponseEntity<ApiResponse<AuctionStateResponse>> getAuctionState(
            @PathVariable UUID leagueId) {
        AuctionStateResponse state = auctionService.getAuctionState(leagueId);
        return ResponseEntity.ok(ApiResponse.success("Auction state retrieved", state));
    }

    @PostMapping("/{leagueId}/start")
    public ResponseEntity<ApiResponse<AuctionStateResponse>> startAuction(
            @PathVariable UUID leagueId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        AuctionStateResponse state = auctionService.startAuction(leagueId, userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("Live auction started", state));
    }

    @PostMapping("/{leagueId}/pause")
    public ResponseEntity<ApiResponse<AuctionStateResponse>> pauseAuction(
            @PathVariable UUID leagueId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        AuctionStateResponse state = auctionService.pauseAuction(leagueId, userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("Auction paused", state));
    }

    @PostMapping("/{leagueId}/nominate")
    public ResponseEntity<ApiResponse<AuctionStateResponse>> nominatePlayer(
            @PathVariable UUID leagueId,
            @Valid @RequestBody NominatePlayerRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        AuctionStateResponse state = auctionService.nominatePlayer(leagueId, request, userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("Player nominated for auction", state));
    }

    @PostMapping("/{leagueId}/nominate-next")
    public ResponseEntity<ApiResponse<AuctionStateResponse>> nominateNextPlayer(
            @PathVariable UUID leagueId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        AuctionStateResponse state = auctionService.nominateNextAvailablePlayer(leagueId, userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("Next player brought to auction block", state));
    }

    @PostMapping("/{leagueId}/bid")
    public ResponseEntity<ApiResponse<AuctionStateResponse>> placeBid(
            @PathVariable UUID leagueId,
            @Valid @RequestBody PlaceBidRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        AuctionStateResponse state = auctionService.placeBid(leagueId, request, userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("Bid placed successfully", state));
    }

    @PostMapping("/{leagueId}/lots/{lotId}/opt-out")
    public ResponseEntity<ApiResponse<AuctionStateResponse>> optOutLot(
            @PathVariable UUID leagueId,
            @PathVariable UUID lotId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        AuctionStateResponse state = auctionService.optOutLot(leagueId, lotId, userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("Opted out of bidding for this player", state));
    }

    @PostMapping("/{leagueId}/lots/{lotId}/skip")
    public ResponseEntity<ApiResponse<AuctionStateResponse>> skipLot(
            @PathVariable UUID leagueId,
            @PathVariable UUID lotId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        AuctionStateResponse state = auctionService.skipLot(leagueId, lotId, userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("Player skipped", state));
    }

    @PostMapping("/{leagueId}/re-auction/{lotId}")
    public ResponseEntity<ApiResponse<AuctionStateResponse>> reAuctionLot(
            @PathVariable UUID leagueId,
            @PathVariable UUID lotId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        AuctionStateResponse state = auctionService.reAuctionLot(leagueId, lotId, userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("Player re-auction started", state));
    }

    @GetMapping("/{leagueId}/history")
    public ResponseEntity<ApiResponse<List<AuctionHistoryItemResponse>>> getAuctionHistory(
            @PathVariable UUID leagueId) {
        List<AuctionHistoryItemResponse> history = auctionService.getAuctionHistory(leagueId);
        return ResponseEntity.ok(ApiResponse.success("Auction history retrieved", history));
    }

    @DeleteMapping("/{leagueId}")
    public ResponseEntity<ApiResponse<String>> deleteAuction(
            @PathVariable UUID leagueId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        auctionService.deleteAuction(leagueId, userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("Auction permanently deleted"));
    }
}
