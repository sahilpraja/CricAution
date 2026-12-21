package com.dpl.dto.league;

import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateLeagueRequest {

    @NotBlank(message = "League name is required")
    @Size(min = 3, max = 100, message = "League name must be between 3 and 100 characters")
    private String name;

    @Builder.Default
    private String season = "2025";

    @Min(value = 2, message = "Planned participants must be at least 2")
    @Max(value = 20, message = "Planned participants cannot exceed 20")
    @Builder.Default
    private Integer plannedParticipants = 4;

    @Min(value = 2, message = "Maximum members must be at least 2")
    @Max(value = 20, message = "Maximum members cannot exceed 20")
    @Builder.Default
    private Integer maxTeams = 4;

    @DecimalMin(value = "50.0", message = "Minimum purse is ₹50 Cr")
    @DecimalMax(value = "200.0", message = "Maximum purse is ₹200 Cr")
    @Builder.Default
    private BigDecimal purseAmountCr = new BigDecimal("100.00");

    @Min(value = 15, message = "Minimum squad size must be at least 15")
    @Max(value = 30, message = "Maximum squad size cannot exceed 30")
    @Builder.Default
    private Integer minSquadSize = 18;

    @Min(value = 18, message = "Max squad size must be at least 18")
    @Max(value = 35, message = "Max squad size cannot exceed 35")
    @Builder.Default
    private Integer maxSquadSize = 25;

    @Min(value = 10, message = "Auction timer must be at least 10 seconds")
    @Max(value = 60, message = "Auction timer cannot exceed 60 seconds")
    @Builder.Default
    private Integer auctionTimerSeconds = 20;

    @Min(value = 1, message = "Auction player count must be at least 1")
    private Integer auctionPlayerCount;

    // Creator's Custom Franchise details
    @NotBlank(message = "Franchise name is required")
    @Size(min = 3, max = 100, message = "Franchise name must be between 3 and 100 characters")
    private String franchiseName;

    @NotBlank(message = "Short code is required")
    @Size(min = 2, max = 6, message = "Short code must be between 2 and 6 characters")
    @Pattern(regexp = "^[A-Z0-9]+$", message = "Short code must be uppercase alphanumeric")
    private String franchiseShortCode;

    private String franchiseLogoUrl;
}
