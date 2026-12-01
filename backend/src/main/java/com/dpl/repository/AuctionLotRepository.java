package com.dpl.repository;

import com.dpl.entity.AuctionLot;
import com.dpl.enums.LotStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface AuctionLotRepository extends JpaRepository<AuctionLot, UUID> {
    List<AuctionLot> findByAuctionIdOrderByLotNumberAsc(UUID auctionId);
    List<AuctionLot> findByAuctionIdAndStatus(UUID auctionId, LotStatus status);
    Optional<AuctionLot> findFirstByAuctionIdAndStatusOrderByLotNumberAsc(UUID auctionId, LotStatus status);
    Optional<AuctionLot> findByAuctionIdAndPlayerId(UUID auctionId, UUID playerId);
    long countByAuctionId(UUID auctionId);
    long countByAuctionIdAndStatus(UUID auctionId, LotStatus status);
    long countByStatus(LotStatus status);
}
