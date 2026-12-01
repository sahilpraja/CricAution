package com.dpl.dto.points;

import com.dpl.dto.player.PlayerResponse;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MyFranchisePointsPlayerDto {
    private PlayerResponse player;
    private BigDecimal purchasePriceCr;
    private BigDecimal totalPoints;
    private BigDecimal latestDailyPoints;
    private LocalDate latestPointsDate;
    private String latestMatchReference;
    private boolean isCaptain;
    private boolean isViceCaptain;
}
