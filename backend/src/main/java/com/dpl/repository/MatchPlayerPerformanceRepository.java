package com.dpl.repository;

import com.dpl.entity.MatchPlayerPerformance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface MatchPlayerPerformanceRepository extends JpaRepository<MatchPlayerPerformance, UUID> {
    List<MatchPlayerPerformance> findByMatchIdOrderByBaseFantasyPointsDesc(UUID matchId);
    Optional<MatchPlayerPerformance> findByMatchIdAndPlayerId(UUID matchId, UUID playerId);
    List<MatchPlayerPerformance> findByPlayerId(UUID playerId);
    List<MatchPlayerPerformance> findByMatchIdIn(Collection<UUID> matchIds);
}
