package com.dpl.dto.league;

import com.dpl.enums.LeagueStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LeagueResponse {
    private UUID id;
    private String name;
    private String invitationCode;
    private String season;
    private Integer maxTeams;
    private Integer plannedParticipants;
    private Integer currentMemberCount;
    private BigDecimal purseAmountCr;
    private Integer minSquadSize;
    private Integer maxSquadSize;
    private Integer auctionTimerSeconds;
    private Integer auctionPlayerCount;
    private LeagueStatus status;
    private UUID createdById;
    private String createdByUsername;
    private Instant createdAt;
    private List<LeagueMemberResponse> members;
    private List<FranchiseResponse> franchises;
    private FranchiseResponse myFranchise;
}
