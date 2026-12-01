package com.dpl.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
    name = "captain_nominations",
    uniqueConstraints = {
        @UniqueConstraint(name = "uq_franchise_captain", columnNames = {"franchise_id"})
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CaptainNomination {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "franchise_id", nullable = false)
    private Franchise franchise;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "captain_player_id", nullable = false)
    private Player captain;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "vice_captain_player_id", nullable = false)
    private Player viceCaptain;

    @UpdateTimestamp
    @Column(name = "nominated_at")
    private Instant nominatedAt;
}
