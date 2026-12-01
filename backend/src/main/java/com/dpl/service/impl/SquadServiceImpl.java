package com.dpl.service.impl;

import com.dpl.dto.league.FranchiseResponse;
import com.dpl.dto.player.PlayerResponse;
import com.dpl.dto.squad.CaptainSelectionRequest;
import com.dpl.dto.squad.FranchiseSquadResponse;
import com.dpl.dto.squad.SquadPlayerResponse;
import com.dpl.entity.*;
import com.dpl.enums.PlayerRole;
import com.dpl.exception.BadRequestException;
import com.dpl.exception.ResourceNotFoundException;
import com.dpl.repository.*;
import com.dpl.service.SquadService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class SquadServiceImpl implements SquadService {

    private final FranchiseRepository franchiseRepository;
    private final PlayerPurchaseRepository playerPurchaseRepository;
    private final CaptainNominationRepository captainNominationRepository;
    private final PlayerRepository playerRepository;
    private final LeagueRepository leagueRepository;

    @Override
    @Transactional(readOnly = true)
    public FranchiseSquadResponse getMySquad(UUID leagueId, UUID userId) {
        Franchise franchise = franchiseRepository.findByLeagueIdAndUserId(leagueId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("No franchise found for this user in league " + leagueId));
        return buildFranchiseSquadResponse(franchise);
    }

    @Override
    @Transactional(readOnly = true)
    public FranchiseSquadResponse getFranchiseSquad(UUID franchiseId) {
        Franchise franchise = franchiseRepository.findById(franchiseId)
                .orElseThrow(() -> new ResourceNotFoundException("Franchise not found with ID: " + franchiseId));
        return buildFranchiseSquadResponse(franchise);
    }

    @Override
    @Transactional(readOnly = true)
    public List<FranchiseSquadResponse> getAllLeagueSquads(UUID leagueId) {
        List<Franchise> franchises = franchiseRepository.findByLeagueIdOrderByCreatedAtAsc(leagueId);
        return franchises.stream()
                .map(this::buildFranchiseSquadResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public FranchiseSquadResponse selectCaptainAndViceCaptain(UUID leagueId, UUID userId, CaptainSelectionRequest request) {
        Franchise franchise = franchiseRepository.findByLeagueIdAndUserId(leagueId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("No franchise found for this user in league " + leagueId));

        if (request.getCaptainPlayerId().equals(request.getViceCaptainPlayerId())) {
            throw new BadRequestException("Captain and Vice-Captain cannot be the same player!");
        }

        // Validate that both players belong to this franchise's purchased squad
        List<PlayerPurchase> purchases = playerPurchaseRepository.findByFranchiseIdOrderByPurchasedAtDesc(franchise.getId());
        Set<UUID> ownedPlayerIds = purchases.stream()
                .map(p -> p.getPlayer().getId())
                .collect(Collectors.toSet());

        if (!ownedPlayerIds.contains(request.getCaptainPlayerId())) {
            throw new BadRequestException("Captain must be a player purchased by your franchise!");
        }

        if (!ownedPlayerIds.contains(request.getViceCaptainPlayerId())) {
            throw new BadRequestException("Vice-Captain must be a player purchased by your franchise!");
        }

        Player captain = playerRepository.findById(request.getCaptainPlayerId())
                .orElseThrow(() -> new ResourceNotFoundException("Captain player not found"));

        Player viceCaptain = playerRepository.findById(request.getViceCaptainPlayerId())
                .orElseThrow(() -> new ResourceNotFoundException("Vice-Captain player not found"));

        CaptainNomination nomination = captainNominationRepository.findByFranchiseId(franchise.getId())
                .orElseGet(() -> CaptainNomination.builder().franchise(franchise).build());

        nomination.setCaptain(captain);
        nomination.setViceCaptain(viceCaptain);
        captainNominationRepository.save(nomination);

        log.info("Franchise {} updated Captain to {} and Vice-Captain to {}",
                franchise.getName(), captain.getFullName(), viceCaptain.getFullName());

        return buildFranchiseSquadResponse(franchise);
    }

    private FranchiseSquadResponse buildFranchiseSquadResponse(Franchise franchise) {
        League league = franchise.getLeague();
        List<PlayerPurchase> purchases = playerPurchaseRepository.findByFranchiseIdOrderByPurchasedAtDesc(franchise.getId());
        Optional<CaptainNomination> nominationOpt = captainNominationRepository.findByFranchiseId(franchise.getId());

        UUID captainId = nominationOpt.map(n -> n.getCaptain().getId()).orElse(null);
        UUID viceCaptainId = nominationOpt.map(n -> n.getViceCaptain().getId()).orElse(null);

        PlayerResponse captainResponse = nominationOpt.map(n -> toPlayerResponse(n.getCaptain())).orElse(null);
        PlayerResponse viceCaptainResponse = nominationOpt.map(n -> toPlayerResponse(n.getViceCaptain())).orElse(null);

        int batters = 0;
        int bowlers = 0;
        int allRounders = 0;
        int wicketKeepers = 0;
        int overseas = 0;
        BigDecimal totalSpent = BigDecimal.ZERO;

        List<SquadPlayerResponse> playerResponses = new ArrayList<>();

        for (PlayerPurchase p : purchases) {
            Player pl = p.getPlayer();
            totalSpent = totalSpent.add(p.getPurchasePriceCr());

            if (pl.getPlayerRole() == PlayerRole.BATTER) batters++;
            else if (pl.getPlayerRole() == PlayerRole.BOWLER) bowlers++;
            else if (pl.getPlayerRole() == PlayerRole.ALL_ROUNDER) allRounders++;
            else if (pl.getPlayerRole() == PlayerRole.WICKET_KEEPER) wicketKeepers++;

            if (Boolean.TRUE.equals(pl.getIsOverseas())) overseas++;

            playerResponses.add(SquadPlayerResponse.builder()
                    .purchaseId(p.getId())
                    .player(toPlayerResponse(pl))
                    .purchasePriceCr(p.getPurchasePriceCr())
                    .purchasedAt(p.getPurchasedAt())
                    .isCaptain(captainId != null && captainId.equals(pl.getId()))
                    .isViceCaptain(viceCaptainId != null && viceCaptainId.equals(pl.getId()))
                    .build());
        }

        FranchiseResponse franchiseResponse = FranchiseResponse.builder()
                .id(franchise.getId())
                .leagueId(league.getId())
                .userId(franchise.getUser().getId())
                .ownerName(franchise.getUser().getFullName())
                .ownerUsername(franchise.getUser().getUsername())
                .ownerAvatarUrl(franchise.getUser().getAvatarUrl())
                .name(franchise.getName())
                .shortCode(franchise.getShortCode())
                .logoUrl(franchise.getLogoUrl())
                .totalBudgetCr(franchise.getTotalBudgetCr())
                .remainingPurseCr(franchise.getRemainingPurseCr())
                .totalPlayersPurchased(purchases.size())
                .battersCount(batters)
                .bowlersCount(bowlers)
                .allRoundersCount(allRounders)
                .wicketKeepersCount(wicketKeepers)
                .createdAt(franchise.getCreatedAt())
                .build();

        int minSquadSize = league.getMinSquadSize() != null ? league.getMinSquadSize() : 18;
        int maxSquadSize = league.getMaxSquadSize() != null ? league.getMaxSquadSize() : 25;

        return FranchiseSquadResponse.builder()
                .franchise(franchiseResponse)
                .captain(captainResponse)
                .viceCaptain(viceCaptainResponse)
                .players(playerResponses)
                .totalPlayers(purchases.size())
                .minSquadSize(minSquadSize)
                .maxSquadSize(maxSquadSize)
                .meetsMinSquadRequirement(purchases.size() >= minSquadSize)
                .totalSpentCr(totalSpent)
                .remainingPurseCr(franchise.getRemainingPurseCr())
                .battersCount(batters)
                .bowlersCount(bowlers)
                .allRoundersCount(allRounders)
                .wicketKeepersCount(wicketKeepers)
                .overseasCount(overseas)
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
                .build();
    }
}
