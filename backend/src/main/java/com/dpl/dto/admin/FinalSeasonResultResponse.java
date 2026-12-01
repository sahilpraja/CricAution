package com.dpl.dto.admin;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FinalSeasonResultResponse {
    private UUID id;
    private UUID leagueId;
    private String leagueName;
    private UUID winnerFranchiseId;
    private String winnerFranchiseName;
    private UUID runnerUpFranchiseId;
    private String runnerUpFranchiseName;
    private UUID thirdPlaceFranchiseId;
    private String thirdPlaceFranchiseName;
    private UUID lastPlaceFranchiseId;
    private String lastPlaceFranchiseName;
    private String treatStatus;
    private LocalDate treatDate;
    private String treatVenue;
    private String treatPhotoUrl;
    private String treatNotes;
    private Instant createdAt;
    private Instant updatedAt;
}
