package com.dpl.repository;

import com.dpl.entity.FranchiseMatchPoint;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface FranchiseMatchPointRepository extends JpaRepository<FranchiseMatchPoint, UUID> {
    List<FranchiseMatchPoint> findByLeagueId(UUID leagueId);
    List<FranchiseMatchPoint> findByLeagueIdAndMatchId(UUID leagueId, UUID matchId);
    List<FranchiseMatchPoint> findByFranchiseIdOrderByCreatedAtDesc(UUID franchiseId);
    List<FranchiseMatchPoint> findByFranchiseIdAndMatchId(UUID franchiseId, UUID matchId);
    Optional<FranchiseMatchPoint> findByLeagueIdAndMatchIdAndPlayerId(UUID leagueId, UUID matchId, UUID playerId);
    void deleteByLeagueIdAndMatchId(UUID leagueId, UUID matchId);

    @Query("SELECT COALESCE(SUM(fmp.totalPoints), 0) FROM FranchiseMatchPoint fmp WHERE fmp.franchise.id = :franchiseId")
    BigDecimal getTotalPointsByFranchiseId(@Param("franchiseId") UUID franchiseId);

    @Query("SELECT COUNT(DISTINCT fmp.match.id) FROM FranchiseMatchPoint fmp WHERE fmp.franchise.id = :franchiseId")
    long countDistinctMatchesByFranchiseId(@Param("franchiseId") UUID franchiseId);
}
