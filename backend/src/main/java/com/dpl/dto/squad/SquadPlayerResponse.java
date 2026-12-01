package com.dpl.dto.squad;

import com.dpl.dto.player.PlayerResponse;
import com.fasterxml.jackson.annotation.JsonProperty;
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
public class SquadPlayerResponse {
    private UUID purchaseId;
    private PlayerResponse player;
    private BigDecimal purchasePriceCr;
    private Instant purchasedAt;

    @JsonProperty("isCaptain")
    private boolean isCaptain;

    @JsonProperty("isViceCaptain")
    private boolean isViceCaptain;
}
