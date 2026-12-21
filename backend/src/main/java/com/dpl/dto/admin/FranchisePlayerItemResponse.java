package com.dpl.dto.admin;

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
public class FranchisePlayerItemResponse {
    private UUID purchaseId;
    private UUID franchiseId;
    private String franchiseName;
    private String franchiseShortCode;
    private UUID playerId;
    private String playerName;
    private String playerRole;
    private String iplTeam;
    private String country;
    private BigDecimal purchasePriceCr;
    private String imageUrl;
}
