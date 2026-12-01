package com.dpl.controller;

import com.dpl.dto.common.ApiResponse;
import com.dpl.dto.common.PagedResponse;
import com.dpl.dto.player.FilterOptionsResponse;
import com.dpl.dto.player.PlayerFilterRequest;
import com.dpl.dto.player.PlayerResponse;
import com.dpl.enums.PlayerRole;
import com.dpl.service.PlayerService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

@RestController
@RequestMapping("/api/players")
@RequiredArgsConstructor
public class PlayerController {

    private final PlayerService playerService;

    @GetMapping
    public ResponseEntity<ApiResponse<PagedResponse<PlayerResponse>>> getPlayers(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) PlayerRole role,
            @RequestParam(required = false) String iplTeam,
            @RequestParam(required = false) String country,
            @RequestParam(required = false) Boolean isOverseas,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(defaultValue = "0") Integer page,
            @RequestParam(defaultValue = "20") Integer size,
            @RequestParam(defaultValue = "basePriceCr") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        PlayerFilterRequest filter = PlayerFilterRequest.builder()
                .query(query)
                .role(role)
                .iplTeam(iplTeam)
                .country(country)
                .isOverseas(isOverseas)
                .minPrice(minPrice)
                .maxPrice(maxPrice)
                .page(page)
                .size(size)
                .sortBy(sortBy)
                .sortDir(sortDir)
                .build();

        PagedResponse<PlayerResponse> players = playerService.getPlayers(filter);
        return ResponseEntity.ok(ApiResponse.success("Players retrieved successfully", players));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<PlayerResponse>> getPlayerById(@PathVariable UUID id) {
        PlayerResponse player = playerService.getPlayerById(id);
        return ResponseEntity.ok(ApiResponse.success("Player details retrieved", player));
    }

    @GetMapping("/filter-options")
    public ResponseEntity<ApiResponse<FilterOptionsResponse>> getFilterOptions() {
        FilterOptionsResponse options = playerService.getFilterOptions();
        return ResponseEntity.ok(ApiResponse.success("Filter options retrieved", options));
    }

    @PostMapping("/seed")
    public ResponseEntity<ApiResponse<Integer>> seedPlayers() {
        int count = playerService.seedInitialPlayers();
        return ResponseEntity.ok(ApiResponse.success("Seeded " + count + " IPL players into catalogue", count));
    }

    @PostMapping(value = "/import-csv", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<Integer>> importCsvFile(@RequestParam("file") MultipartFile file) throws Exception {
        int count = playerService.importPlayersFromCsv(file.getInputStream());
        return ResponseEntity.ok(ApiResponse.success("Imported " + count + " players successfully", count));
    }

    @PostMapping(value = "/import-csv-text", consumes = MediaType.TEXT_PLAIN_VALUE)
    public ResponseEntity<ApiResponse<Integer>> importCsvText(@RequestBody String csvText) {
        InputStream stream = new ByteArrayInputStream(csvText.getBytes(StandardCharsets.UTF_8));
        int count = playerService.importPlayersFromCsv(stream);
        return ResponseEntity.ok(ApiResponse.success("Imported " + count + " players successfully", count));
    }
}
