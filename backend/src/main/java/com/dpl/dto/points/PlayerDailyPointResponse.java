package com.dpl.dto.points;

import com.dpl.dto.player.PlayerResponse;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlayerDailyPointResponse {
    private UUID id;
    private UUID leagueId;
    private UUID franchiseId;
    private String franchiseName;
    private PlayerResponse player;
    private LocalDate pointsDate;
    private String matchReference;
    private BigDecimal points;
    private String enteredByUsername;
    private Instant createdAt;
    private Instant updatedAt;
}
