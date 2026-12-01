package com.dpl.dto.player;

import com.dpl.enums.PlayerRole;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlayerResponse {
    private UUID id;
    private String externalApiId;
    private String fullName;
    private String imageUrl;
    private String country;
    private String battingStyle;
    private String bowlingStyle;
    private PlayerRole playerRole;
    private String iplTeam;
    private Boolean isOverseas;
    private BigDecimal basePriceCr;
    private Boolean isActive;
    private Instant createdAt;
}
