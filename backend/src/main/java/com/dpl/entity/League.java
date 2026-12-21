package com.dpl.entity;

import com.dpl.enums.LeagueStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "leagues")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class League {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(name = "invitation_code", nullable = false, unique = true, length = 16)
    private String invitationCode;

    @Column(nullable = false, length = 10)
    @Builder.Default
    private String season = "2025";

    @Column(name = "max_teams", nullable = false)
    @Builder.Default
    private Integer maxTeams = 4;

    @Column(name = "planned_participants")
    @Builder.Default
    private Integer plannedParticipants = 4;

    @Column(name = "purse_amount_cr", nullable = false, precision = 6, scale = 2)
    @Builder.Default
    private BigDecimal purseAmountCr = new BigDecimal("100.00");

    @Column(name = "min_squad_size", nullable = false)
    @Builder.Default
    private Integer minSquadSize = 18;

    @Column(name = "max_squad_size", nullable = false)
    @Builder.Default
    private Integer maxSquadSize = 25;

    @Column(name = "auction_timer_seconds", nullable = false)
    @Builder.Default
    private Integer auctionTimerSeconds = 20;

    @Column(name = "auction_player_count")
    private Integer auctionPlayerCount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private LeagueStatus status = LeagueStatus.DRAFT;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by")
    private User createdBy;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private Instant updatedAt;
}
