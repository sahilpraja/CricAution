package com.dpl.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
    name = "franchise_match_points",
    uniqueConstraints = {
        @UniqueConstraint(name = "uq_league_match_player", columnNames = {"league_id", "match_id", "player_id"})
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FranchiseMatchPoint {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "league_id", nullable = false)
    private League league;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "franchise_id", nullable = false)
    private Franchise franchise;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "match_id", nullable = false)
    private IplMatch match;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "player_id", nullable = false)
    private Player player;

    @Column(name = "base_points", nullable = false, precision = 8, scale = 2)
    private BigDecimal basePoints;

    @Column(nullable = false, precision = 3, scale = 1)
    @Builder.Default
    private BigDecimal multiplier = BigDecimal.ONE;

    @Column(name = "total_points", nullable = false, precision = 8, scale = 2)
    private BigDecimal totalPoints;

    @Column(name = "is_captain", nullable = false)
    @Builder.Default
    private Boolean isCaptain = false;

    @Column(name = "is_vice_captain", nullable = false)
    @Builder.Default
    private Boolean isViceCaptain = false;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private Instant createdAt;
}
