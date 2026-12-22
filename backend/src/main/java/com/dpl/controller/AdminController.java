package com.dpl.controller;

import com.dpl.dto.admin.*;
import com.dpl.dto.auction.AuctionResponse;
import com.dpl.dto.common.ApiResponse;
import com.dpl.dto.league.FranchiseResponse;
import com.dpl.dto.league.LeagueResponse;
import com.dpl.dto.player.PlayerCreateRequest;
import com.dpl.dto.player.PlayerResponse;
import com.dpl.dto.player.PlayerUpdateRequest;
import com.dpl.dto.points.PlayerDailyPointResponse;
import com.dpl.entity.FinalSeasonResult;
import com.dpl.security.CustomUserDetails;
import com.dpl.service.AdminService;
import com.dpl.service.DailyPointsService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('SUPER_ADMIN')")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;
    private final DailyPointsService dailyPointsService;

    @GetMapping("/overview")
    public ResponseEntity<ApiResponse<AdminOverviewStatsResponse>> getOverviewStats() {
        AdminOverviewStatsResponse response = adminService.getOverviewStats();
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PostMapping("/players")
    public ResponseEntity<ApiResponse<PlayerResponse>> addPlayer(@Valid @RequestBody PlayerCreateRequest request) {
        PlayerResponse response = adminService.addPlayer(request);
        return ResponseEntity.ok(ApiResponse.success("Player added successfully by Super Admin", response));
    }

    @PutMapping("/players/{playerId}")
    public ResponseEntity<ApiResponse<PlayerResponse>> updatePlayer(
            @PathVariable UUID playerId,
            @RequestBody PlayerUpdateRequest request
    ) {
        PlayerResponse response = adminService.updatePlayer(playerId, request);
        return ResponseEntity.ok(ApiResponse.success("Player updated successfully", response));
    }

    @DeleteMapping("/players/{playerId}")
    public ResponseEntity<ApiResponse<String>> deletePlayer(@PathVariable UUID playerId) {
        adminService.deletePlayer(playerId);
        return ResponseEntity.ok(ApiResponse.success("Player deleted successfully by Super Admin"));
    }

    @PutMapping("/players/{playerId}/toggle-active")
    public ResponseEntity<ApiResponse<PlayerResponse>> togglePlayerActive(@PathVariable UUID playerId) {
        PlayerResponse response = adminService.togglePlayerActive(playerId);
        return ResponseEntity.ok(ApiResponse.success("Player active status updated", response));
    }

    @GetMapping("/auctions")
    public ResponseEntity<ApiResponse<List<AuctionResponse>>> getAllAuctions() {
        List<AuctionResponse> response = adminService.getAllAuctions();
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PostMapping("/auctions")
    public ResponseEntity<ApiResponse<AuctionResponse>> createAuction(@Valid @RequestBody CreateAuctionRequest request) {
        AuctionResponse response = adminService.createAuction(request);
        return ResponseEntity.ok(ApiResponse.success("Auction configured successfully by Super Admin", response));
    }

    @GetMapping("/auctions/{auctionId}")
    public ResponseEntity<ApiResponse<AuctionResponse>> getAuction(@PathVariable UUID auctionId) {
        AuctionResponse response = adminService.getAuction(auctionId);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PutMapping("/auctions/{auctionId}")
    public ResponseEntity<ApiResponse<AuctionResponse>> updateAuction(
            @PathVariable UUID auctionId,
            @Valid @RequestBody UpdateAuctionRequest request
    ) {
        AuctionResponse response = adminService.updateAuction(auctionId, request);
        return ResponseEntity.ok(ApiResponse.success("Auction updated successfully by Super Admin", response));
    }

    @DeleteMapping("/auctions/{auctionId}")
    public ResponseEntity<ApiResponse<String>> deleteAuction(@PathVariable UUID auctionId) {
        adminService.deleteAuction(auctionId);
        return ResponseEntity.ok(ApiResponse.success("Auction deleted successfully by Super Admin"));
    }

    @PostMapping("/auctions/{auctionId}/select-players")
    public ResponseEntity<ApiResponse<List<PlayerResponse>>> selectAuctionPlayers(
            @PathVariable UUID auctionId,
            @Valid @RequestBody SelectAuctionPlayersRequest request
    ) {
        List<PlayerResponse> response = adminService.selectAuctionPlayers(auctionId, request);
        return ResponseEntity.ok(ApiResponse.success("Selected " + response.size() + " players for the auction pool", response));
    }

    @GetMapping("/auctions/{auctionId}/selected-players")
    public ResponseEntity<ApiResponse<List<PlayerResponse>>> getAuctionSelectedPlayers(@PathVariable UUID auctionId) {
        List<PlayerResponse> response = adminService.getAuctionSelectedPlayers(auctionId);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PutMapping("/auctions/{auctionId}/lock")
    public ResponseEntity<ApiResponse<AuctionResponse>> lockAuction(
            @PathVariable UUID auctionId,
            @RequestParam boolean isLocked
    ) {
        AuctionResponse response = adminService.lockAuctionSelection(auctionId, isLocked);
        return ResponseEntity.ok(ApiResponse.success("Auction selection lock status set to " + isLocked, response));
    }

    @PutMapping("/points/{dailyPointId}")
    public ResponseEntity<ApiResponse<PlayerDailyPointResponse>> correctPoints(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @PathVariable UUID dailyPointId,
            @RequestParam BigDecimal newPoints,
            @RequestParam(required = false) String reason
    ) {
        PlayerDailyPointResponse response = dailyPointsService.adminCorrectPoints(userDetails.getId(), dailyPointId, newPoints, reason);
        return ResponseEntity.ok(ApiResponse.success("Super Admin corrected player points", response));
    }

    @GetMapping("/final-results/{leagueId}")
    public ResponseEntity<ApiResponse<FinalSeasonResultResponse>> getFinalSeasonResults(@PathVariable UUID leagueId) {
        FinalSeasonResultResponse response = adminService.getFinalSeasonResults(leagueId);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PutMapping("/final-results/{leagueId}")
    public ResponseEntity<ApiResponse<FinalSeasonResultResponse>> updateFinalSeasonResults(
            @PathVariable UUID leagueId,
            @RequestBody UpdateFinalResultRequest request
    ) {
        FinalSeasonResultResponse response = adminService.updateFinalSeasonResults(leagueId, request);
        return ResponseEntity.ok(ApiResponse.success("Final season results & treat status updated", response));
    }

    @GetMapping("/leagues")
    public ResponseEntity<ApiResponse<List<LeagueResponse>>> getAllLeagues() {
        List<LeagueResponse> response = adminService.getAllLeagues();
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @DeleteMapping("/leagues/{leagueId}")
    public ResponseEntity<ApiResponse<String>> deleteLeague(@PathVariable UUID leagueId) {
        adminService.deleteLeague(leagueId);
        return ResponseEntity.ok(ApiResponse.success("League permanently deleted by Super Admin"));
    }

    @GetMapping("/players/all")
    public ResponseEntity<ApiResponse<List<PlayerResponse>>> getAllPlayersForAdmin() {
        List<PlayerResponse> response = adminService.getAllPlayersForAdmin();
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @GetMapping("/franchises/{franchiseId}/players")
    public ResponseEntity<ApiResponse<List<FranchisePlayerItemResponse>>> getFranchisePlayers(
            @PathVariable UUID franchiseId
    ) {
        List<FranchisePlayerItemResponse> response = adminService.getFranchisePlayers(franchiseId);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PostMapping("/franchises/{franchiseId}/players")
    public ResponseEntity<ApiResponse<FranchisePlayerItemResponse>> addFranchisePlayer(
            @PathVariable UUID franchiseId,
            @Valid @RequestBody AddFranchisePlayerRequest request
    ) {
        FranchisePlayerItemResponse response = adminService.addFranchisePlayer(franchiseId, request);
        return ResponseEntity.ok(ApiResponse.success("Player added silently to franchise by Super Admin", response));
    }

    @PutMapping("/franchises/{franchiseId}/purchases/{purchaseId}/replace")
    public ResponseEntity<ApiResponse<FranchisePlayerItemResponse>> replaceFranchisePlayer(
            @PathVariable UUID franchiseId,
            @PathVariable UUID purchaseId,
            @Valid @RequestBody ReplaceFranchisePlayerRequest request
    ) {
        FranchisePlayerItemResponse response = adminService.replaceFranchisePlayer(franchiseId, purchaseId, request);
        return ResponseEntity.ok(ApiResponse.success("Player replaced silently by Super Admin", response));
    }

    @PutMapping("/franchises/{franchiseId}/purse")
    public ResponseEntity<ApiResponse<FranchiseResponse>> adjustFranchisePurse(
            @PathVariable UUID franchiseId,
            @Valid @RequestBody AdjustFranchisePurseRequest request
    ) {
        FranchiseResponse response = adminService.adjustFranchisePurse(franchiseId, request);
        return ResponseEntity.ok(ApiResponse.success("Franchise purse updated by Super Admin", response));
    }
}
