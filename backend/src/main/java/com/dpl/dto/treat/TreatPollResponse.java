package com.dpl.dto.treat;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TreatPollResponse {
    private UUID leagueId;
    private Integer totalVotes;
    private UUID userVotedVenueId;
    private List<TreatVenueVoteResponse> venues;
}
