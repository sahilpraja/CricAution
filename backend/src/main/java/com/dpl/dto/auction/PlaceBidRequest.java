package com.dpl.dto.auction;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlaceBidRequest {

    @NotNull(message = "Auction lot ID is required")
    private UUID auctionLotId;

    @NotNull(message = "Bid amount is required")
    @DecimalMin(value = "0.20", message = "Minimum bid amount is ₹0.20 Cr")
    private BigDecimal bidAmountCr;
}
