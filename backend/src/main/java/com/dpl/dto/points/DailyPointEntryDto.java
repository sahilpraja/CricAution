package com.dpl.dto.points;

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
public class DailyPointEntryDto {
    @NotNull
    private UUID playerId;

    @NotNull
    private BigDecimal points;

    private String matchReference;
}
