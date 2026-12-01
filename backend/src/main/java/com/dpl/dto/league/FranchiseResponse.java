package com.dpl.dto.league;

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
public class FranchiseResponse {
    private UUID id;
    private UUID leagueId;
    private UUID userId;
    private String ownerName;
    private String ownerUsername;
    private String ownerAvatarUrl;
    private String name;
    private String shortCode;
    private String logoUrl;
    private BigDecimal totalBudgetCr;
    private BigDecimal remainingPurseCr;
    @Builder.Default
    private Integer totalPlayersPurchased = 0;
    @Builder.Default
    private Integer battersCount = 0;
    @Builder.Default
    private Integer bowlersCount = 0;
    @Builder.Default
    private Integer allRoundersCount = 0;
    @Builder.Default
    private Integer wicketKeepersCount = 0;
    private Instant createdAt;
}
