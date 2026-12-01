package com.dpl.dto.points;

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
public class PlayerPointsHistoryResponse {
    private UUID id;
    private UUID dailyPointId;
    private UUID playerId;
    private String playerName;
    private UUID franchiseId;
    private String franchiseName;
    private String ownerName;
    private BigDecimal oldPoints;
    private BigDecimal newPoints;
    private LocalDate pointsDate;
    private String matchReference;
    private String changedByUsername;
    private String changeType;
    private Instant createdAt;
}
