package com.dpl.dto.match;

import com.dpl.dto.player.PlayerResponse;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlayerScorecardResponse {
    private UUID performanceId;
    private PlayerResponse player;
    private Integer runsScored;
    private Integer ballsFaced;
    private Integer fours;
    private Integer sixes;
    private Boolean isOut;
    private Boolean duck;
    private BigDecimal strikeRate;
    private BigDecimal oversBowled;
    private Integer maidens;
    private Integer runsConceded;
    private Integer wickets;
    private Integer lbwBowledCount;
    private BigDecimal economyRate;
    private Integer catches;
    private Integer stumpings;
    private Integer runOuts;
    private BigDecimal baseFantasyPoints;
    private Map<String, BigDecimal> breakdown;
}
