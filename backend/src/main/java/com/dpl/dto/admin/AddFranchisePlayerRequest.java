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
public class AddFranchisePlayerRequest {

    @NotNull(message = "Player ID is required")
    private UUID playerId;

    @DecimalMin(value = "0.00", message = "Purchase price cannot be negative")
    private BigDecimal purchasePriceCr;

    @Builder.Default
    private Boolean deductFromPurse = false;
}
