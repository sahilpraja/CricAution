package com.dpl.service.impl;

import com.dpl.dto.player.PlayerResponse;
import com.dpl.dto.points.*;
import com.dpl.entity.*;
import com.dpl.exception.BadRequestException;
import com.dpl.exception.ResourceNotFoundException;
import com.dpl.repository.*;
import com.dpl.service.DailyPointsService;
import com.dpl.service.LeaderboardService;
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
public class DailyPointsServiceImpl implements DailyPointsService {

    private final FranchiseRepository franchiseRepository;
    private final PlayerPurchaseRepository playerPurchaseRepository;
    private final PlayerDailyPointRepository playerDailyPointRepository;
    private final PlayerPointsHistoryRepository playerPointsHistoryRepository;
    private final PlayerRepository playerRepository;
    private final UserRepository userRepository;
    private final LeagueRepository leagueRepository;
    private final CaptainNominationRepository captainNominationRepository;
    private final LeaderboardService leaderboardService;

    @Override
    @Transactional(readOnly = true)
    public List<MyFranchisePointsPlayerDto> getMyPurchasedPlayersForPoints(UUID userId, UUID leagueId) {
        Franchise franchise = franchiseRepository.findByLeagueIdAndUserId(leagueId, userId)
                .orElseThrow(() -> new BadRequestException("User does not own a franchise in this league"));

        List<PlayerPurchase> purchases = playerPurchaseRepository.findByFranchiseIdOrderByPurchasedAtDesc(franchise.getId());
        Optional<CaptainNomination> nominationOpt = captainNominationRepository.findByFranchiseId(franchise.getId());

        List<MyFranchisePointsPlayerDto> dtos = new ArrayList<>();

        for (PlayerPurchase purchase : purchases) {
            Player p = purchase.getPlayer();
            boolean isCap = nominationOpt.map(n -> n.getCaptain().getId().equals(p.getId())).orElse(false);
            boolean isVc = nominationOpt.map(n -> n.getViceCaptain().getId().equals(p.getId())).orElse(false);

            BigDecimal totalPts = playerDailyPointRepository.getTotalPointsByPlayerId(p.getId());

            // Latest entry
            List<PlayerDailyPoint> history = playerDailyPointRepository.findByPlayerIdOrderByPointsDateDesc(p.getId());
            PlayerDailyPoint latest = history.isEmpty() ? null : history.get(0);

            dtos.add(MyFranchisePointsPlayerDto.builder()
                    .player(toPlayerResponse(p))
                    .purchasePriceCr(purchase.getPurchasePriceCr())
                    .totalPoints(totalPts)
                    .latestDailyPoints(latest != null ? latest.getPoints() : BigDecimal.ZERO)
                    .latestPointsDate(latest != null ? latest.getPointsDate() : null)
                    .latestMatchReference(latest != null ? latest.getMatchReference() : null)
                    .isCaptain(isCap)
                    .isViceCaptain(isVc)
                    .build());
        }

        return dtos;
    }

    @Override
    @Transactional
    public List<PlayerDailyPointResponse> submitDailyPoints(UUID userId, SubmitDailyPointsRequest request) {
        League league = leagueRepository.findById(request.getLeagueId())
                .orElseThrow(() -> new ResourceNotFoundException("League not found: " + request.getLeagueId()));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));

        Franchise franchise = franchiseRepository.findByLeagueIdAndUserId(league.getId(), userId)
                .orElseThrow(() -> new BadRequestException("User does not own a franchise in this league"));

        // Get owned players to validate ownership strictly on backend
        List<PlayerPurchase> purchases = playerPurchaseRepository.findByFranchiseIdOrderByPurchasedAtDesc(franchise.getId());
        Set<UUID> ownedPlayerIds = purchases.stream().map(p -> p.getPlayer().getId()).collect(Collectors.toSet());

        List<PlayerDailyPointResponse> responses = new ArrayList<>();

        for (DailyPointEntryDto entry : request.getEntries()) {
            // Strictly enforce that normal franchise owner can ONLY enter points for their own squad!
            if (!ownedPlayerIds.contains(entry.getPlayerId())) {
                throw new BadRequestException("You cannot update points for a player not owned by your franchise!");
            }

            Player player = playerRepository.findById(entry.getPlayerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Player not found: " + entry.getPlayerId()));

            Optional<PlayerDailyPoint> existingOpt = playerDailyPointRepository
                    .findByFranchiseIdAndPlayerIdAndPointsDate(franchise.getId(), player.getId(), request.getPointsDate());

            PlayerDailyPoint point;
            BigDecimal oldPoints = null;
            String changeType;

            if (existingOpt.isPresent()) {
                point = existingOpt.get();
                oldPoints = point.getPoints();
                point.setPoints(entry.getPoints());
                if (entry.getMatchReference() != null) {
                    point.setMatchReference(entry.getMatchReference());
                }
                point.setEnteredBy(user);
                changeType = "EDIT";
            } else {
                point = PlayerDailyPoint.builder()
                        .league(league)
                        .franchise(franchise)
                        .player(player)
                        .pointsDate(request.getPointsDate())
                        .matchReference(entry.getMatchReference())
                        .points(entry.getPoints())
                        .enteredBy(user)
                        .build();
                changeType = "INITIAL_ENTRY";
            }

            PlayerDailyPoint saved = playerDailyPointRepository.save(point);

            // Audit history
            PlayerPointsHistory history = PlayerPointsHistory.builder()
                    .dailyPoint(saved)
                    .player(player)
                    .franchise(franchise)
                    .oldPoints(oldPoints)
                    .newPoints(entry.getPoints())
                    .pointsDate(request.getPointsDate())
                    .matchReference(entry.getMatchReference())
                    .changedBy(user)
                    .changeType(changeType)
                    .build();
            playerPointsHistoryRepository.save(history);

            responses.add(toResponse(saved));
        }

        // Real-time broadcast of leaderboard
        leaderboardService.broadcastLeaderboardUpdate(league.getId());

        log.info("Saved daily points for {} players in franchise '{}' by user '{}'",
                responses.size(), franchise.getName(), user.getUsername());

        return responses;
    }

    @Override
    @Transactional(readOnly = true)
    public List<PlayerPointsHistoryResponse> getPointsHistory(UUID leagueId, UUID franchiseId, UUID playerId) {
        List<PlayerPointsHistory> list;
        if (playerId != null) {
            list = playerPointsHistoryRepository.findByPlayerIdOrderByCreatedAtDesc(playerId);
        } else if (franchiseId != null) {
            list = playerPointsHistoryRepository.findByFranchiseIdOrderByCreatedAtDesc(franchiseId);
        } else {
            list = playerPointsHistoryRepository.findAllByOrderByCreatedAtDesc();
        }

        return list.stream().map(h -> PlayerPointsHistoryResponse.builder()
                .id(h.getId())
                .dailyPointId(h.getDailyPoint().getId())
                .playerId(h.getPlayer().getId())
                .playerName(h.getPlayer().getFullName())
                .franchiseId(h.getFranchise().getId())
                .franchiseName(h.getFranchise().getName())
                .ownerName(h.getFranchise().getUser().getFullName())
                .oldPoints(h.getOldPoints())
                .newPoints(h.getNewPoints())
                .pointsDate(h.getPointsDate())
                .matchReference(h.getMatchReference())
                .changedByUsername(h.getChangedBy().getUsername())
                .changeType(h.getChangeType())
                .createdAt(h.getCreatedAt())
                .build()
        ).collect(Collectors.toList());
    }

    @Override
    @Transactional
    public PlayerDailyPointResponse adminCorrectPoints(UUID adminUserId, UUID dailyPointId, BigDecimal newPoints, String reason) {
        User admin = userRepository.findById(adminUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin user not found"));

        if (!"ROLE_SUPER_ADMIN".equals(admin.getRole())) {
            throw new BadRequestException("Only the Super Admin can perform corrections on player points!");
        }

        PlayerDailyPoint point = playerDailyPointRepository.findById(dailyPointId)
                .orElseThrow(() -> new ResourceNotFoundException("Daily point record not found: " + dailyPointId));

        BigDecimal oldPoints = point.getPoints();
        point.setPoints(newPoints);
        point.setEnteredBy(admin);
        if (reason != null && !reason.isBlank()) {
            point.setMatchReference(point.getMatchReference() != null ? point.getMatchReference() + " (" + reason + ")" : reason);
        }
        PlayerDailyPoint saved = playerDailyPointRepository.save(point);

        // Audit log
        PlayerPointsHistory history = PlayerPointsHistory.builder()
                .dailyPoint(saved)
                .player(saved.getPlayer())
                .franchise(saved.getFranchise())
                .oldPoints(oldPoints)
                .newPoints(newPoints)
                .pointsDate(saved.getPointsDate())
                .matchReference(saved.getMatchReference())
                .changedBy(admin)
                .changeType("ADMIN_CORRECTION")
                .build();
        playerPointsHistoryRepository.save(history);

        leaderboardService.broadcastLeaderboardUpdate(saved.getLeague().getId());
        return toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PlayerDailyPointResponse> getAllPointsForLeague(UUID leagueId) {
        return playerDailyPointRepository.findByLeagueIdOrderByPointsDateDesc(leagueId)
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    private PlayerDailyPointResponse toResponse(PlayerDailyPoint p) {
        return PlayerDailyPointResponse.builder()
                .id(p.getId())
                .leagueId(p.getLeague().getId())
                .franchiseId(p.getFranchise().getId())
                .franchiseName(p.getFranchise().getName())
                .player(toPlayerResponse(p.getPlayer()))
                .pointsDate(p.getPointsDate())
                .matchReference(p.getMatchReference())
                .points(p.getPoints())
                .enteredByUsername(p.getEnteredBy().getUsername())
                .createdAt(p.getCreatedAt())
                .updatedAt(p.getUpdatedAt())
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
