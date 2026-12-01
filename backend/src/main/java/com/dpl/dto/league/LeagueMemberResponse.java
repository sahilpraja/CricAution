package com.dpl.dto.league;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LeagueMemberResponse {
    private UUID id;
    private UUID userId;
    private String username;
    private String fullName;
    private String avatarUrl;
    private Boolean isAdmin; // Equal admin rights
    private Instant joinedAt;
}
