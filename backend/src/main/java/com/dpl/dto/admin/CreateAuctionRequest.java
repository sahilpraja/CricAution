package com.dpl.dto.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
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
public class CreateAuctionRequest {
    @NotNull
    private UUID leagueId;

    @NotBlank
    private String name;

    private String description;

    @Builder.Default
    private Integer playerLimit = 30;

    @Builder.Default
    private BigDecimal minBidIncrementCr = BigDecimal.valueOf(0.20);

    @Builder.Default
    private Integer timerSeconds = 20;

    private Instant scheduledAt;
}
