package com.dpl.dto.points;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SubmitDailyPointsRequest {
    @NotNull
    private UUID leagueId;

    @NotNull
    private LocalDate pointsDate;

    @NotEmpty
    @Valid
    private List<DailyPointEntryDto> entries;
}
