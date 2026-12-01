package com.dpl.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "treat_venues")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TreatVenue {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 50)
    private String category;

    @Column(nullable = false)
    private String description;

    @Column(nullable = false, length = 30)
    @Builder.Default
    private String icon = "Utensils";

    @Column(name = "estimated_cost_tier", nullable = false, length = 20)
    @Builder.Default
    private String estimatedCostTier = "HIGH";

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private Instant createdAt;
}
