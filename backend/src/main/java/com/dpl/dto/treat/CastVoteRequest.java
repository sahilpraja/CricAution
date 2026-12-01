package com.dpl.dto.treat;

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
public class CastVoteRequest {
    @NotNull(message = "Venue ID is required")
    private UUID venueId;
}
