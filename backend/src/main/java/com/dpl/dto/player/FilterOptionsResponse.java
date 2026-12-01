package com.dpl.dto.player;

import com.dpl.enums.PlayerRole;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FilterOptionsResponse {
    private List<PlayerRole> roles;
    private List<String> iplTeams;
    private List<String> countries;
}
