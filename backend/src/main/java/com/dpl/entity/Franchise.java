package com.dpl.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
    name = "franchises",
    uniqueConstraints = {
        @UniqueConstraint(name = "uq_league_franchise_name", columnNames = {"league_id", "name"}),
        @UniqueConstraint(name = "uq_league_user_franchise", columnNames = {"league_id", "user_id"})
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Franchise {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "league_id", nullable = false)
    private League league;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(name = "short_code", nullable = false, length = 10)
    private String shortCode;

    @Column(name = "logo_url")
    private String logoUrl;

    @Column(name = "total_budget_cr", nullable = false, precision = 6, scale = 2)
    @Builder.Default
    private BigDecimal totalBudgetCr = new BigDecimal("100.00");

    @Column(name = "remaining_purse_cr", nullable = false, precision = 6, scale = 2)
    @Builder.Default
    private BigDecimal remainingPurseCr = new BigDecimal("100.00");

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private Instant updatedAt;
}
