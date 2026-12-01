package com.dpl.repository;

import com.dpl.entity.PlayerPurchase;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PlayerPurchaseRepository extends JpaRepository<PlayerPurchase, UUID> {
    List<PlayerPurchase> findByLeagueIdOrderByPurchasedAtDesc(UUID leagueId);
    List<PlayerPurchase> findByFranchiseIdOrderByPurchasedAtDesc(UUID franchiseId);
    boolean existsByLeagueIdAndPlayerId(UUID leagueId, UUID playerId);
    boolean existsByPlayerId(UUID playerId);
    long countByFranchiseId(UUID franchiseId);
    Optional<PlayerPurchase> findByLeagueIdAndPlayerId(UUID leagueId, UUID playerId);
}
