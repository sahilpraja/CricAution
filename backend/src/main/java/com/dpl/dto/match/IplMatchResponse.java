package com.dpl.dto.match;

import com.dpl.enums.MatchStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class IplMatchResponse {
    private UUID id;
    private Integer matchNumber;
    private String season;
    private String team1;
    private String team2;
    private String venue;
    private Instant matchDate;
    private MatchStatus status;
    private String resultSummary;
    private Boolean isPointsCalculated;
}
