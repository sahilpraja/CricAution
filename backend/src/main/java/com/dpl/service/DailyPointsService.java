package com.dpl.service;

import com.dpl.dto.points.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public interface DailyPointsService {
    List<MyFranchisePointsPlayerDto> getMyPurchasedPlayersForPoints(UUID userId, UUID leagueId);
    List<PlayerDailyPointResponse> submitDailyPoints(UUID userId, SubmitDailyPointsRequest request);
    List<PlayerPointsHistoryResponse> getPointsHistory(UUID leagueId, UUID franchiseId, UUID playerId);
    PlayerDailyPointResponse adminCorrectPoints(UUID adminUserId, UUID dailyPointId, BigDecimal newPoints, String reason);
    List<PlayerDailyPointResponse> getAllPointsForLeague(UUID leagueId);
}
