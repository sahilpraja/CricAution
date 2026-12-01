package com.dpl.repository;

import com.dpl.entity.PlayerPointsHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface PlayerPointsHistoryRepository extends JpaRepository<PlayerPointsHistory, UUID> {
    List<PlayerPointsHistory> findByFranchiseIdOrderByCreatedAtDesc(UUID franchiseId);
    List<PlayerPointsHistory> findByPlayerIdOrderByCreatedAtDesc(UUID playerId);
    List<PlayerPointsHistory> findByDailyPointIdOrderByCreatedAtDesc(UUID dailyPointId);
    List<PlayerPointsHistory> findAllByOrderByCreatedAtDesc();
}
