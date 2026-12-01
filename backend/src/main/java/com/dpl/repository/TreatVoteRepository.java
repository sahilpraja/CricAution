package com.dpl.repository;

import com.dpl.entity.TreatVote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TreatVoteRepository extends JpaRepository<TreatVote, UUID> {
    List<TreatVote> findByLeagueId(UUID leagueId);
    Optional<TreatVote> findByLeagueIdAndUserId(UUID leagueId, UUID userId);
    long countByLeagueIdAndVenueId(UUID leagueId, UUID venueId);
}
