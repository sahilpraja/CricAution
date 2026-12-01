package com.dpl.entity;

import com.dpl.enums.PlayerRole;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "players")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Player {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "external_api_id", unique = true, length = 100)
    private String externalApiId;

    @Column(name = "full_name", nullable = false, length = 100)
    private String fullName;

    @Column(name = "image_url")
    private String imageUrl;

    @Column(nullable = false, length = 60)
    private String country;

    @Column(name = "batting_style", length = 50)
    private String battingStyle;

    @Column(name = "bowling_style", length = 50)
    private String bowlingStyle;

    @Enumerated(EnumType.STRING)
    @Column(name = "player_role", nullable = false, length = 30)
    private PlayerRole playerRole;

    @Column(name = "ipl_team", length = 50)
    private String iplTeam;

    @Column(name = "is_overseas", nullable = false)
    @Builder.Default
    private Boolean isOverseas = false;

    @Column(name = "base_price_cr", nullable = false, precision = 6, scale = 2)
    @Builder.Default
    private BigDecimal basePriceCr = new BigDecimal("0.20");

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private Instant updatedAt;
}
