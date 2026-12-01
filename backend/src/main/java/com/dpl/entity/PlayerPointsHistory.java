package com.dpl.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "player_points_history")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PlayerPointsHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "daily_point_id", nullable = false)
    private PlayerDailyPoint dailyPoint;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "player_id", nullable = false)
    private Player player;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "franchise_id", nullable = false)
    private Franchise franchise;

    @Column(name = "old_points", precision = 6, scale = 2)
    private BigDecimal oldPoints;

    @Column(name = "new_points", nullable = false, precision = 6, scale = 2)
    private BigDecimal newPoints;

    @Column(name = "points_date", nullable = false)
    private LocalDate pointsDate;

    @Column(name = "match_reference", length = 100)
    private String matchReference;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "changed_by", nullable = false)
    private User changedBy;

    @Column(name = "change_type", nullable = false, length = 30)
    private String changeType; // INITIAL_ENTRY, EDIT, ADMIN_CORRECTION

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private Instant createdAt;
}
