package com.dpl.dto.match;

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
public class MatchPerformanceDto {
    @NotNull
    private UUID playerId;
    @Builder.Default
    private Integer runsScored = 0;
    @Builder.Default
    private Integer ballsFaced = 0;
    @Builder.Default
    private Integer fours = 0;
    @Builder.Default
    private Integer sixes = 0;
    @Builder.Default
    private Boolean isOut = false;
    @Builder.Default
    private BigDecimal oversBowled = BigDecimal.ZERO;
    @Builder.Default
    private Integer maidens = 0;
    @Builder.Default
    private Integer runsConceded = 0;
    @Builder.Default
    private Integer wickets = 0;
    @Builder.Default
    private Integer lbwBowledCount = 0;
    @Builder.Default
    private Integer catches = 0;
    @Builder.Default
    private Integer stumpings = 0;
    @Builder.Default
    private Integer runOuts = 0;
}
