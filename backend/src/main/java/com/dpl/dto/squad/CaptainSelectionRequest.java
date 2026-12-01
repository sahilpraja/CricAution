package com.dpl.dto.squad;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CaptainSelectionRequest {
    @NotNull(message = "Captain player ID is required")
    private UUID captainPlayerId;

    @NotNull(message = "Vice-Captain player ID is required")
    private UUID viceCaptainPlayerId;
}
