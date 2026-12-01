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
public class TreatVenueVoteResponse {
    private UUID id;
    private String name;
    private String category;
    private String description;
    private String icon;
    private String estimatedCostTier;
    private Integer votesCount;
    private Boolean userVotedForThis;
    private List<String> voterNames;
}
