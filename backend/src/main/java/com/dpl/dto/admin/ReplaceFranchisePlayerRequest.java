package com.dpl.dto.admin;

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
public class ReplaceFranchisePlayerRequest {

    @NotNull(message = "Replacement player ID is required")
    private UUID newPlayerId;

    @DecimalMin(value = "0.00", message = "Purchase price cannot be negative")
    private BigDecimal newPurchasePriceCr;

    @Builder.Default
    private Boolean deductFromPurse = true;
}
