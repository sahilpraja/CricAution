package com.dpl.repository;

import com.dpl.entity.AuctionBid;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface AuctionBidRepository extends JpaRepository<AuctionBid, UUID> {
    List<AuctionBid> findByAuctionLotIdOrderByPlacedAtDesc(UUID auctionLotId);
}
