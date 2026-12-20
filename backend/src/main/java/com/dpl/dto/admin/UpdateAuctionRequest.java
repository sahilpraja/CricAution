package com.dpl.dto.admin;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateAuctionRequest {
    private String name;

    private String description;

    @Min(value = 1, message = "Player limit must be at least 1")
    private Integer playerLimit;

    @DecimalMin(value = "0.05", message = "Minimum bid increment must be at least 0.05 Cr")
    private BigDecimal minBidIncrementCr;

    @Min(value = 5, message = "Countdown timer must be at least 5 seconds")
    private Integer timerSeconds;

    private Instant scheduledAt;
}
