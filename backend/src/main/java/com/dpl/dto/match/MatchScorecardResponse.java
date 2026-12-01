package com.dpl.dto.match;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MatchScorecardResponse {
    private IplMatchResponse match;
    private List<PlayerScorecardResponse> performances;
    private Integer totalPlayersScored;
}
