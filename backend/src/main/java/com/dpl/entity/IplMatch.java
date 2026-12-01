package com.dpl.entity;

import com.dpl.enums.MatchStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
    name = "ipl_matches",
    uniqueConstraints = {
        @UniqueConstraint(name = "uq_match_number_season", columnNames = {"match_number", "season"})
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class IplMatch {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "match_number", nullable = false)
    private Integer matchNumber;

    @Column(nullable = false, length = 10)
    @Builder.Default
    private String season = "2025";

    @Column(nullable = false, length = 50)
    private String team1;

    @Column(nullable = false, length = 50)
    private String team2;

    @Column(length = 100)
    private String venue;

    @Column(name = "match_date", nullable = false)
    private Instant matchDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private MatchStatus status = MatchStatus.UPCOMING;

    @Column(name = "result_summary")
    private String resultSummary;

    @Column(name = "is_points_calculated", nullable = false)
    @Builder.Default
    private Boolean isPointsCalculated = false;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private Instant updatedAt;
}
