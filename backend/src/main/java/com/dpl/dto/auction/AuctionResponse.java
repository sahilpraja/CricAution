package com.dpl.dto.auction;

import com.dpl.enums.AuctionStatus;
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
public class AuctionResponse {
    private UUID id;
    private UUID leagueId;
    private String leagueName;
    private String name;
    private String description;
    private Integer playerLimit;
    private BigDecimal minBidIncrementCr;
    private Integer timerSeconds;
    private Instant scheduledAt;
    private Boolean isLocked;
    private AuctionStatus status;
    private int selectedPlayersCount;
    private Instant createdAt;
    private Instant updatedAt;
}
