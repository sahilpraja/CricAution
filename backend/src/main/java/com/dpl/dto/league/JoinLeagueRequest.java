package com.dpl.dto.league;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JoinLeagueRequest {

    @NotBlank(message = "Invitation code is required")
    @Size(min = 6, max = 16, message = "Invitation code must be between 6 and 16 characters")
    private String invitationCode;

    @NotBlank(message = "Franchise name is required")
    @Size(min = 3, max = 100, message = "Franchise name must be between 3 and 100 characters")
    private String franchiseName;

    @NotBlank(message = "Short code is required")
    @Size(min = 2, max = 6, message = "Short code must be between 2 and 6 characters")
    @Pattern(regexp = "^[A-Z0-9]+$", message = "Short code must be uppercase alphanumeric")
    private String franchiseShortCode;

    private String franchiseLogoUrl;
}
