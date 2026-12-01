package com.dpl.dto.player;

import com.dpl.enums.PlayerRole;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlayerCreateRequest {
    @NotBlank
    private String fullName;

    private String imageUrl;

    @NotBlank
    private String country;

    private String battingStyle;
    private String bowlingStyle;

    @NotNull
    private PlayerRole playerRole;

    private String iplTeam;

    @Builder.Default
    private Boolean isOverseas = false;

    @NotNull
    private BigDecimal basePriceCr;

    @Builder.Default
    private Boolean isActive = true;
}
