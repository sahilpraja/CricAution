package com.dpl.dto.league;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateLeagueSettingsRequest {
    @NotBlank(message = "League name is required")
    private String name;

    @NotNull(message = "Purse amount is required")
    @Min(value = 50, message = "Purse amount must be at least ₹50 Cr")
    private BigDecimal purseAmountCr;

    @NotNull(message = "Min squad size is required")
    @Min(value = 11, message = "Minimum squad size cannot be less than 11")
    private Integer minSquadSize;

    @NotNull(message = "Max squad size is required")
    @Max(value = 30, message = "Maximum squad size cannot exceed 30")
    private Integer maxSquadSize;

    @NotNull(message = "Auction timer is required")
    @Min(value = 10, message = "Auction timer must be at least 10 seconds")
    @Max(value = 60, message = "Auction timer cannot exceed 60 seconds")
    private Integer auctionTimerSeconds;
}
