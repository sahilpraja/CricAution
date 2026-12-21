package com.dpl.dto.auction;

import com.dpl.dto.league.FranchiseResponse;
import com.dpl.dto.player.PlayerResponse;
import com.dpl.enums.AuctionStatus;
import com.dpl.enums.LotStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuctionStateResponse {
    private UUID auctionId;
    private UUID leagueId;
    private AuctionStatus status;
    private Integer timerSecondsRemaining;
    private Integer autoNextSecondsRemaining;
    private Long totalLots;
    private Long soldLots;
    private Long unsoldLots;
    private CurrentLotDTO currentLot;
    private List<BidDTO> recentBids;
    private List<FranchiseResponse> franchises;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CurrentLotDTO {
        private UUID lotId;
        private Integer lotNumber;
        private PlayerResponse player;
        private BigDecimal startingPriceCr;
        private BigDecimal currentBidCr;
        private BigDecimal nextMinimumBidCr;
        private UUID winningFranchiseId;
        private String winningFranchiseName;
        private String winningFranchiseShortCode;
        private String winningOwnerName;
        private LotStatus status;
        private Instant timerExpiresAt;
        private List<UUID> activeBidderFranchiseIds;
        private List<UUID> optedOutFranchiseIds;
        private Integer maxActiveBidders;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BidDTO {
        private UUID bidId;
        private UUID franchiseId;
        private String franchiseName;
        private String franchiseShortCode;
        private String ownerName;
        private BigDecimal amountCr;
        private Instant placedAt;
    }
}
