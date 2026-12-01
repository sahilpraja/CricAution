package com.dpl.dto.admin;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminOverviewStatsResponse {
    private long totalUsers;
    private long totalMembers;
    private int maxMemberCapacity;
    private int availableMemberSlots;
    private long totalFranchises;
    private long totalRegisteredPlayers;
    private long totalAuctions;
    private long totalSelectedAuctionPlayers;
    private long totalAuctionedPlayers;
    private long totalSoldPlayers;
    private long totalUnsoldPlayers;
    private String currentAuctionStatus;
    private UUID activeLeagueId;
    private String activeLeagueName;
    private BigDecimal totalFantasyPointsAwarded;
}
