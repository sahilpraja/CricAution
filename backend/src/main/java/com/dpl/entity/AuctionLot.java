package com.dpl.entity;

import com.dpl.enums.LotStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
    name = "auction_lots",
    uniqueConstraints = {
        @UniqueConstraint(name = "uq_auction_player", columnNames = {"auction_id", "player_id"})
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuctionLot {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "auction_id", nullable = false)
    private Auction auction;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "player_id", nullable = false)
    private Player player;

    @Column(name = "lot_number", nullable = false)
    private Integer lotNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private LotStatus status = LotStatus.PENDING;

    @Column(name = "starting_price_cr", nullable = false, precision = 6, scale = 2)
    private BigDecimal startingPriceCr;

    @Column(name = "current_bid_cr", nullable = false, precision = 6, scale = 2)
    private BigDecimal currentBidCr;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "winning_franchise_id")
    private Franchise winningFranchise;

    @Column(name = "timer_expires_at")
    private Instant timerExpiresAt;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private Instant updatedAt;
}
