package com.dpl.repository;

import com.dpl.entity.Franchise;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface FranchiseRepository extends JpaRepository<Franchise, UUID> {
    List<Franchise> findByLeagueIdOrderByCreatedAtAsc(UUID leagueId);
    Optional<Franchise> findByLeagueIdAndUserId(UUID leagueId, UUID userId);
    boolean existsByLeagueIdAndNameIgnoreCase(UUID leagueId, String name);
    boolean existsByLeagueIdAndShortCodeIgnoreCase(UUID leagueId, String shortCode);
}
