package com.dpl.entity;

import com.dpl.enums.AuctionStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "auctions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Auction {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "league_id", nullable = false, unique = true)
    private League league;

    @Column(length = 100)
    @Builder.Default
    private String name = "CricAuction Official Auction";

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "player_limit")
    @Builder.Default
    private Integer playerLimit = 30;

    @Column(name = "min_bid_increment_cr", precision = 6, scale = 2)
    @Builder.Default
    private BigDecimal minBidIncrementCr = BigDecimal.valueOf(0.20);

    @Column(name = "scheduled_at")
    private Instant scheduledAt;

    @Column(name = "is_locked")
    @Builder.Default
    private Boolean isLocked = false;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private AuctionStatus status = AuctionStatus.NOT_STARTED;

    @Column(name = "current_lot_id")
    private UUID currentLotId;

    @Column(name = "timer_seconds", nullable = false)
    @Builder.Default
    private Integer timerSeconds = 20;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private Instant updatedAt;
}
