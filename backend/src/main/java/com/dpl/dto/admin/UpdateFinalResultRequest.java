package com.dpl.dto.admin;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateFinalResultRequest {
    private UUID winnerFranchiseId;
    private UUID runnerUpFranchiseId;
    private UUID thirdPlaceFranchiseId;
    private UUID lastPlaceFranchiseId;
    private String treatStatus; // PENDING, COMPLETED
    private LocalDate treatDate;
    private String treatVenue;
    private String treatPhotoUrl;
    private String treatNotes;
}
