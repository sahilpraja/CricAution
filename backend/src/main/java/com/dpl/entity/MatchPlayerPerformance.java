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
    name = "match_player_performances",
    uniqueConstraints = {
        @UniqueConstraint(name = "uq_match_player", columnNames = {"match_id", "player_id"})
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MatchPlayerPerformance {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "match_id", nullable = false)
    private IplMatch match;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "player_id", nullable = false)
    private Player player;

    @Column(name = "runs_scored", nullable = false)
    @Builder.Default
    private Integer runsScored = 0;

    @Column(name = "balls_faced", nullable = false)
    @Builder.Default
    private Integer ballsFaced = 0;

    @Column(nullable = false)
    @Builder.Default
    private Integer fours = 0;

    @Column(nullable = false)
    @Builder.Default
    private Integer sixes = 0;

    @Column(name = "is_out", nullable = false)
    @Builder.Default
    private Boolean isOut = false;

    @Column(nullable = false)
    @Builder.Default
    private Boolean duck = false;

    @Column(name = "strike_rate", nullable = false, precision = 6, scale = 2)
    @Builder.Default
    private BigDecimal strikeRate = BigDecimal.ZERO;

    @Column(name = "overs_bowled", nullable = false, precision = 4, scale = 1)
    @Builder.Default
    private BigDecimal oversBowled = BigDecimal.ZERO;

    @Column(nullable = false)
    @Builder.Default
    private Integer maidens = 0;

    @Column(name = "runs_conceded", nullable = false)
    @Builder.Default
    private Integer runsConceded = 0;

    @Column(nullable = false)
    @Builder.Default
    private Integer wickets = 0;

    @Column(name = "lbw_bowled_count", nullable = false)
    @Builder.Default
    private Integer lbwBowledCount = 0;

    @Column(name = "economy_rate", nullable = false, precision = 6, scale = 2)
    @Builder.Default
    private BigDecimal economyRate = BigDecimal.ZERO;

    @Column(nullable = false)
    @Builder.Default
    private Integer catches = 0;

    @Column(nullable = false)
    @Builder.Default
    private Integer stumpings = 0;

    @Column(name = "run_outs", nullable = false)
    @Builder.Default
    private Integer runOuts = 0;

    @Column(name = "base_fantasy_points", nullable = false, precision = 8, scale = 2)
    @Builder.Default
    private BigDecimal baseFantasyPoints = BigDecimal.ZERO;

    @Column(name = "breakdown_json", columnDefinition = "TEXT")
    private String breakdownJson;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private Instant updatedAt;
}
