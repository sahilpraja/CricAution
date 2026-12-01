package com.dpl.repository;

import com.dpl.entity.LeagueMember;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface LeagueMemberRepository extends JpaRepository<LeagueMember, UUID> {
    long countByLeagueId(UUID leagueId);
    boolean existsByLeagueIdAndUserId(UUID leagueId, UUID userId);
    List<LeagueMember> findByLeagueIdOrderByJoinedAtAsc(UUID leagueId);
    Optional<LeagueMember> findByLeagueIdAndUserId(UUID leagueId, UUID userId);
}
