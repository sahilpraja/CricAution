package com.dpl.repository;

import com.dpl.entity.League;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface LeagueRepository extends JpaRepository<League, UUID> {
    Optional<League> findByInvitationCode(String invitationCode);
    boolean existsByInvitationCode(String invitationCode);

    @Query("SELECT lm.league FROM LeagueMember lm WHERE lm.user.id = :userId ORDER BY lm.joinedAt DESC")
    List<League> findLeaguesByUserId(@Param("userId") UUID userId);
}
