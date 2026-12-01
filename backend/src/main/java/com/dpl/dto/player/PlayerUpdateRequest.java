package com.dpl.dto.player;

import com.dpl.enums.PlayerRole;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlayerUpdateRequest {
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
}
