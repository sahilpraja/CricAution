package com.dpl.dto.player;

import com.dpl.enums.PlayerRole;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlayerFilterRequest {
    private String query;
    private PlayerRole role;
    private String iplTeam;
    private String country;
    private Boolean isOverseas;
    private BigDecimal minPrice;
    private BigDecimal maxPrice;

    @Builder.Default
    private Integer page = 0;

    @Builder.Default
    private Integer size = 20;

    @Builder.Default
    private String sortBy = "basePriceCr";

    @Builder.Default
    private String sortDir = "desc";
}
