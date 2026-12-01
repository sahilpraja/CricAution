package com.dpl.repository;

import com.dpl.entity.PlayerDailyPoint;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PlayerDailyPointRepository extends JpaRepository<PlayerDailyPoint, UUID> {
    List<PlayerDailyPoint> findByFranchiseIdOrderByPointsDateDesc(UUID franchiseId);
    List<PlayerDailyPoint> findByLeagueIdOrderByPointsDateDesc(UUID leagueId);
    List<PlayerDailyPoint> findByPlayerIdOrderByPointsDateDesc(UUID playerId);
    Optional<PlayerDailyPoint> findByFranchiseIdAndPlayerIdAndPointsDate(UUID franchiseId, UUID playerId, LocalDate pointsDate);

    @Query("SELECT COALESCE(SUM(pdp.points), 0) FROM PlayerDailyPoint pdp WHERE pdp.franchise.id = :franchiseId")
    BigDecimal getTotalPointsByFranchiseId(@Param("franchiseId") UUID franchiseId);

    @Query("SELECT COALESCE(SUM(pdp.points), 0) FROM PlayerDailyPoint pdp WHERE pdp.player.id = :playerId")
    BigDecimal getTotalPointsByPlayerId(@Param("playerId") UUID playerId);
}
