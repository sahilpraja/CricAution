package com.dpl.service;

import com.dpl.dto.common.PagedResponse;
import com.dpl.dto.player.FilterOptionsResponse;
import com.dpl.dto.player.PlayerFilterRequest;
import com.dpl.dto.player.PlayerResponse;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.util.UUID;

public interface PlayerService {
    PagedResponse<PlayerResponse> getPlayers(PlayerFilterRequest filter);
    PlayerResponse getPlayerById(UUID id);
    FilterOptionsResponse getFilterOptions();
    int importPlayersFromCsv(InputStream inputStream);
    int seedInitialPlayers();
}
