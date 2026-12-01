package com.dpl.repository;

import com.dpl.entity.AuctionSelectedPlayer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface AuctionSelectedPlayerRepository extends JpaRepository<AuctionSelectedPlayer, UUID> {
    List<AuctionSelectedPlayer> findByAuctionId(UUID auctionId);
    Optional<AuctionSelectedPlayer> findByAuctionIdAndPlayerId(UUID auctionId, UUID playerId);
    boolean existsByAuctionIdAndPlayerId(UUID auctionId, UUID playerId);
    long countByAuctionId(UUID auctionId);

    @Modifying
    @Query("DELETE FROM AuctionSelectedPlayer asp WHERE asp.auction.id = :auctionId")
    void deleteByAuctionId(@Param("auctionId") UUID auctionId);
}
