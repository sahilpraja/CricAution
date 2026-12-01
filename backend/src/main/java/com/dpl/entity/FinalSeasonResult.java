package com.dpl.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "final_season_results")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FinalSeasonResult {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "league_id", nullable = false, unique = true)
    private League league;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "winner_franchise_id")
    private Franchise winnerFranchise;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "runner_up_franchise_id")
    private Franchise runnerUpFranchise;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "third_place_franchise_id")
    private Franchise thirdPlaceFranchise;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "last_place_franchise_id")
    private Franchise lastPlaceFranchise;

    @Column(name = "treat_status", nullable = false, length = 20)
    @Builder.Default
    private String treatStatus = "PENDING"; // PENDING, COMPLETED

    @Column(name = "treat_date")
    private LocalDate treatDate;

    @Column(name = "treat_venue", length = 100)
    private String treatVenue;

    @Column(name = "treat_photo_url")
    private String treatPhotoUrl;

    @Column(name = "treat_notes", columnDefinition = "TEXT")
    private String treatNotes;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private Instant updatedAt;
}
