package com.dpl.dto.leaderboard;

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
public class TreatTrackerResponse {
    private UUID franchiseId;
    private String franchiseName;
    private String shortCode;
    private String ownerName;
    private String ownerAvatarUrl;
    private BigDecimal pointsDeficitToThird;
    private String warningMessage;
    private String penaltyTitle;
    private String penaltyDescription;
}
