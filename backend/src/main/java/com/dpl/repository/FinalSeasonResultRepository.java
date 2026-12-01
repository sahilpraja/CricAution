package com.dpl.repository;

import com.dpl.entity.FinalSeasonResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface FinalSeasonResultRepository extends JpaRepository<FinalSeasonResult, UUID> {
    Optional<FinalSeasonResult> findByLeagueId(UUID leagueId);
}
