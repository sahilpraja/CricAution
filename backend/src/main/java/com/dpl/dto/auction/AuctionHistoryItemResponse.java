package com.dpl.dto.auction;

import com.dpl.dto.player.PlayerResponse;
import com.dpl.enums.LotStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuctionHistoryItemResponse {
    private UUID lotId;
    private Integer lotNumber;
    private PlayerResponse player;
    private LotStatus status;
    private BigDecimal finalPriceCr;
    private UUID winningFranchiseId;
    private String winningFranchiseName;
    private String winningFranchiseShortCode;
    private String winningOwnerName;
    private Instant completedAt;
}
