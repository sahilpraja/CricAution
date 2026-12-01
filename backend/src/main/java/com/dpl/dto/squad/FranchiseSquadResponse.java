package com.dpl.dto.squad;

import com.dpl.dto.league.FranchiseResponse;
import com.dpl.dto.player.PlayerResponse;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FranchiseSquadResponse {
    private FranchiseResponse franchise;
    private PlayerResponse captain;
    private PlayerResponse viceCaptain;
    private List<SquadPlayerResponse> players;
    private Integer totalPlayers;
    private Integer minSquadSize;
    private Integer maxSquadSize;
    private boolean meetsMinSquadRequirement;
    private BigDecimal totalSpentCr;
    private BigDecimal remainingPurseCr;
    private Integer battersCount;
    private Integer bowlersCount;
    private Integer allRoundersCount;
    private Integer wicketKeepersCount;
    private Integer overseasCount;
}
