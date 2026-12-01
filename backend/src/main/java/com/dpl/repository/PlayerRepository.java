package com.dpl.repository;

import com.dpl.entity.Player;
import com.dpl.enums.PlayerRole;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PlayerRepository extends JpaRepository<Player, UUID>, JpaSpecificationExecutor<Player> {

    Optional<Player> findByExternalApiId(String externalApiId);
    Optional<Player> findByFullNameIgnoreCase(String fullName);
    boolean existsByExternalApiId(String externalApiId);
    List<Player> findByIplTeamIgnoreCase(String iplTeam);
    List<Player> findByIsActiveTrue();

    @Query("SELECT DISTINCT p.iplTeam FROM Player p WHERE p.iplTeam IS NOT NULL ORDER BY p.iplTeam")
    List<String> findDistinctIplTeams();

    @Query("SELECT DISTINCT p.country FROM Player p WHERE p.country IS NOT NULL ORDER BY p.country")
    List<String> findDistinctCountries();
}
