package com.dpl.repository;

import com.dpl.entity.Auction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface AuctionRepository extends JpaRepository<Auction, UUID> {
    Optional<Auction> findByLeagueId(UUID leagueId);
    boolean existsByLeagueId(UUID leagueId);
}
