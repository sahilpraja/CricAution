package com.dpl.service.impl;

import com.dpl.dto.common.PagedResponse;
import com.dpl.dto.player.FilterOptionsResponse;
import com.dpl.dto.player.PlayerFilterRequest;
import com.dpl.dto.player.PlayerResponse;
import com.dpl.entity.Player;
import com.dpl.enums.PlayerRole;
import com.dpl.exception.BadRequestException;
import com.dpl.exception.ResourceNotFoundException;
import com.dpl.repository.PlayerRepository;
import com.dpl.service.PlayerService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class PlayerServiceImpl implements PlayerService {

    private final PlayerRepository playerRepository;

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<PlayerResponse> getPlayers(PlayerFilterRequest filter) {
        Sort sort = Sort.by(
                "desc".equalsIgnoreCase(filter.getSortDir()) ? Sort.Direction.DESC : Sort.Direction.ASC,
                filter.getSortBy() != null ? filter.getSortBy() : "basePriceCr"
        );

        Pageable pageable = PageRequest.of(
                filter.getPage() != null ? Math.max(0, filter.getPage()) : 0,
                filter.getSize() != null ? Math.min(100, Math.max(1, filter.getSize())) : 20,
                sort
        );

        Page<Player> playerPage = playerRepository.findAll(
                com.dpl.repository.specification.PlayerSpecification.filterBy(filter),
                pageable
        );

        List<PlayerResponse> responses = playerPage.getContent().stream()
                .map(this::toPlayerResponse)
                .collect(Collectors.toList());

        return PagedResponse.<PlayerResponse>builder()
                .content(responses)
                .page(playerPage.getNumber())
                .size(playerPage.getSize())
                .totalElements(playerPage.getTotalElements())
                .totalPages(playerPage.getTotalPages())
                .last(playerPage.isLast())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public PlayerResponse getPlayerById(UUID id) {
        Player player = playerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Player not found with ID: " + id));
        return toPlayerResponse(player);
    }

    @Override
    @Transactional(readOnly = true)
    public FilterOptionsResponse getFilterOptions() {
        return FilterOptionsResponse.builder()
                .roles(Arrays.asList(PlayerRole.values()))
                .iplTeams(playerRepository.findDistinctIplTeams())
                .countries(playerRepository.findDistinctCountries())
                .build();
    }

    @Override
    @Transactional
    public int importPlayersFromCsv(InputStream inputStream) {
        List<Player> playersToSave = new ArrayList<>();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(inputStream, StandardCharsets.UTF_8))) {
            String line;
            boolean isFirstLine = true;
            while ((line = reader.readLine()) != null) {
                if (line.trim().isEmpty()) continue;
                if (isFirstLine && (line.toLowerCase().contains("fullname") || line.toLowerCase().contains("name"))) {
                    isFirstLine = false;
                    continue;
                }
                isFirstLine = false;

                String[] tokens = line.split(",");
                if (tokens.length >= 6) {
                    String fullName = tokens[0].trim();
                    String country = tokens[1].trim();
                    PlayerRole role = PlayerRole.valueOf(tokens[2].trim().toUpperCase().replace("-", "_").replace(" ", "_"));
                    String iplTeam = tokens[3].trim();
                    boolean isOverseas = Boolean.parseBoolean(tokens[4].trim()) || !country.equalsIgnoreCase("India");
                    BigDecimal basePrice = new BigDecimal(tokens[5].trim());

                    String battingStyle = tokens.length > 6 ? tokens[6].trim() : "Right-hand bat";
                    String bowlingStyle = tokens.length > 7 ? tokens[7].trim() : "Right-arm medium";

                    String externalId = "IPL-" + fullName.toLowerCase().replaceAll("[^a-z0-9]", "-");

                    Player player = playerRepository.findByExternalApiId(externalId)
                            .orElseGet(() -> Player.builder().externalApiId(externalId).build());

                    player.setFullName(fullName);
                    player.setCountry(country);
                    player.setPlayerRole(role);
                    player.setIplTeam(iplTeam);
                    player.setIsOverseas(isOverseas);
                    player.setBasePriceCr(basePrice);
                    player.setBattingStyle(battingStyle);
                    player.setBowlingStyle(bowlingStyle);
                    player.setImageUrl("https://api.dicebear.com/7.x/micah/svg?seed=" + fullName.replaceAll(" ", "+"));
                    player.setIsActive(true);

                    playersToSave.add(player);
                }
            }
        } catch (Exception e) {
            log.error("Failed to parse player CSV", e);
            throw new BadRequestException("Failed to process CSV file: " + e.getMessage());
        }

        if (!playersToSave.isEmpty()) {
            playerRepository.saveAll(playersToSave);
        }
        return playersToSave.size();
    }

    @Override
    @Transactional
    public int seedInitialPlayers() {
        if (playerRepository.count() > 0) {
            return (int) playerRepository.count();
        }

        List<Player> seedList = Arrays.asList(
            // Batters (₹2.00 Cr / ₹1.50 Cr / ₹1.00 Cr)
            createSeedPlayer("Virat Kohli", "India", PlayerRole.BATTER, "RCB", false, "2.00", "Right-hand bat", "Right-arm medium"),
            createSeedPlayer("Rohit Sharma", "India", PlayerRole.BATTER, "MI", false, "2.00", "Right-hand bat", "Right-arm offbreak"),
            createSeedPlayer("Shubman Gill", "India", PlayerRole.BATTER, "GT", false, "2.00", "Right-hand bat", "Right-arm offbreak"),
            createSeedPlayer("Yashasvi Jaiswal", "India", PlayerRole.BATTER, "RR", false, "2.00", "Left-hand bat", "Right-arm legbreak"),
            createSeedPlayer("Ruturaj Gaikwad", "India", PlayerRole.BATTER, "CSK", false, "2.00", "Right-hand bat", "Right-arm offbreak"),
            createSeedPlayer("Suryakumar Yadav", "India", PlayerRole.BATTER, "MI", false, "2.00", "Right-hand bat", "Right-arm medium"),
            createSeedPlayer("Rinku Singh", "India", PlayerRole.BATTER, "KKR", false, "1.50", "Left-hand bat", "Right-arm offbreak"),
            createSeedPlayer("Travis Head", "Australia", PlayerRole.BATTER, "SRH", true, "2.00", "Left-hand bat", "Right-arm offbreak"),
            createSeedPlayer("David Warner", "Australia", PlayerRole.BATTER, "DC", true, "2.00", "Left-hand bat", "Right-arm legbreak"),
            createSeedPlayer("Faf du Plessis", "South Africa", PlayerRole.BATTER, "RCB", true, "1.50", "Right-hand bat", "Right-arm legbreak"),
            createSeedPlayer("Sai Sudharsan", "India", PlayerRole.BATTER, "GT", false, "0.50", "Left-hand bat", "Right-arm legbreak"),

            // All-Rounders
            createSeedPlayer("Hardik Pandya", "India", PlayerRole.ALL_ROUNDER, "MI", false, "2.00", "Right-hand bat", "Right-arm fast-medium"),
            createSeedPlayer("Ravindra Jadeja", "India", PlayerRole.ALL_ROUNDER, "CSK", false, "2.00", "Left-hand bat", "Slow left-arm orthodox"),
            createSeedPlayer("Axar Patel", "India", PlayerRole.ALL_ROUNDER, "DC", false, "2.00", "Left-hand bat", "Slow left-arm orthodox"),
            createSeedPlayer("Andre Russell", "West Indies", PlayerRole.ALL_ROUNDER, "KKR", true, "2.00", "Right-hand bat", "Right-arm fast"),
            createSeedPlayer("Glenn Maxwell", "Australia", PlayerRole.ALL_ROUNDER, "RCB", true, "2.00", "Right-hand bat", "Right-arm offbreak"),
            createSeedPlayer("Sunil Narine", "West Indies", PlayerRole.ALL_ROUNDER, "KKR", true, "2.00", "Left-hand bat", "Right-arm offbreak"),
            createSeedPlayer("Liam Livingstone", "England", PlayerRole.ALL_ROUNDER, "PBKS", true, "1.50", "Right-hand bat", "Right-arm legbreak"),
            createSeedPlayer("Shivam Dube", "India", PlayerRole.ALL_ROUNDER, "CSK", false, "1.50", "Left-hand bat", "Right-arm medium"),
            createSeedPlayer("Marcus Stoinis", "Australia", PlayerRole.ALL_ROUNDER, "LSG", true, "1.50", "Right-hand bat", "Right-arm medium-fast"),

            // Bowlers
            createSeedPlayer("Jasprit Bumrah", "India", PlayerRole.BOWLER, "MI", false, "2.00", "Right-hand bat", "Right-arm fast"),
            createSeedPlayer("Mohammed Shami", "India", PlayerRole.BOWLER, "GT", false, "2.00", "Right-hand bat", "Right-arm fast"),
            createSeedPlayer("Mitchell Starc", "Australia", PlayerRole.BOWLER, "KKR", true, "2.00", "Left-hand bat", "Left-arm fast"),
            createSeedPlayer("Pat Cummins", "Australia", PlayerRole.BOWLER, "SRH", true, "2.00", "Right-hand bat", "Right-arm fast"),
            createSeedPlayer("Rashid Khan", "Afghanistan", PlayerRole.BOWLER, "GT", true, "2.00", "Right-hand bat", "Right-arm legbreak"),
            createSeedPlayer("Kuldeep Yadav", "India", PlayerRole.BOWLER, "DC", false, "2.00", "Left-hand bat", "Left-arm wrist-spin"),
            createSeedPlayer("Yuzvendra Chahal", "India", PlayerRole.BOWLER, "RR", false, "2.00", "Right-hand bat", "Right-arm legbreak"),
            createSeedPlayer("Mohammed Siraj", "India", PlayerRole.BOWLER, "RCB", false, "2.00", "Right-hand bat", "Right-arm fast-medium"),
            createSeedPlayer("Trent Boult", "New Zealand", PlayerRole.BOWLER, "RR", true, "1.50", "Right-hand bat", "Left-arm fast-medium"),
            createSeedPlayer("Arshdeep Singh", "India", PlayerRole.BOWLER, "PBKS", false, "1.50", "Left-hand bat", "Left-arm medium-fast"),
            createSeedPlayer("Kagiso Rabada", "South Africa", PlayerRole.BOWLER, "PBKS", true, "1.50", "Left-hand bat", "Right-arm fast"),
            createSeedPlayer("Harshit Rana", "India", PlayerRole.BOWLER, "KKR", false, "0.50", "Right-hand bat", "Right-arm fast-medium"),
            createSeedPlayer("Mayank Yadav", "India", PlayerRole.BOWLER, "LSG", false, "0.50", "Right-hand bat", "Right-arm fast"),

            // Wicket-Keepers
            createSeedPlayer("MS Dhoni", "India", PlayerRole.WICKET_KEEPER, "CSK", false, "2.00", "Right-hand bat", null),
            createSeedPlayer("Rishabh Pant", "India", PlayerRole.WICKET_KEEPER, "DC", false, "2.00", "Left-hand bat", null),
            createSeedPlayer("Sanju Samson", "India", PlayerRole.WICKET_KEEPER, "RR", false, "2.00", "Right-hand bat", null),
            createSeedPlayer("KL Rahul", "India", PlayerRole.WICKET_KEEPER, "LSG", false, "2.00", "Right-hand bat", null),
            createSeedPlayer("Heinrich Klaasen", "South Africa", PlayerRole.WICKET_KEEPER, "SRH", true, "2.00", "Right-hand bat", "Right-arm offbreak"),
            createSeedPlayer("Nicholas Pooran", "West Indies", PlayerRole.WICKET_KEEPER, "LSG", true, "2.00", "Left-hand bat", "Right-arm offbreak"),
            createSeedPlayer("Jos Buttler", "England", PlayerRole.WICKET_KEEPER, "RR", true, "2.00", "Right-hand bat", null),
            createSeedPlayer("Ishan Kishan", "India", PlayerRole.WICKET_KEEPER, "MI", false, "1.50", "Left-hand bat", null),
            createSeedPlayer("Quinton de Kock", "South Africa", PlayerRole.WICKET_KEEPER, "LSG", true, "1.50", "Left-hand bat", null),
            createSeedPlayer("Phil Salt", "England", PlayerRole.WICKET_KEEPER, "KKR", true, "1.50", "Right-hand bat", null)
        );

        playerRepository.saveAll(seedList);
        return seedList.size();
    }

    private Player createSeedPlayer(String name, String country, PlayerRole role, String team, boolean isOverseas, String priceCr, String bat, String bowl) {
        return Player.builder()
                .externalApiId("IPL-" + name.toLowerCase().replaceAll("[^a-z0-9]", "-"))
                .fullName(name)
                .country(country)
                .playerRole(role)
                .iplTeam(team)
                .isOverseas(isOverseas)
                .basePriceCr(new BigDecimal(priceCr))
                .battingStyle(bat)
                .bowlingStyle(bowl)
                .imageUrl("https://api.dicebear.com/7.x/micah/svg?seed=" + name.replaceAll(" ", "+"))
                .isActive(true)
                .build();
    }

    private PlayerResponse toPlayerResponse(Player p) {
        return PlayerResponse.builder()
                .id(p.getId())
                .externalApiId(p.getExternalApiId())
                .fullName(p.getFullName())
                .imageUrl(p.getImageUrl())
                .country(p.getCountry())
                .battingStyle(p.getBattingStyle())
                .bowlingStyle(p.getBowlingStyle())
                .playerRole(p.getPlayerRole())
                .iplTeam(p.getIplTeam())
                .isOverseas(p.getIsOverseas())
                .basePriceCr(p.getBasePriceCr())
                .isActive(p.getIsActive())
                .createdAt(p.getCreatedAt())
                .build();
    }
}
