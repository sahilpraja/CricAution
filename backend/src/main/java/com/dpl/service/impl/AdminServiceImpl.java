package com.dpl.service.impl;

import com.dpl.dto.admin.*;
import com.dpl.dto.auction.AuctionResponse;
import com.dpl.dto.league.FranchiseResponse;
import com.dpl.dto.league.LeagueResponse;
import com.dpl.dto.player.PlayerCreateRequest;
import com.dpl.dto.player.PlayerResponse;
import com.dpl.dto.player.PlayerUpdateRequest;
import com.dpl.entity.*;
import com.dpl.enums.LotStatus;
import com.dpl.enums.AuctionStatus;
import com.dpl.exception.BadRequestException;
import com.dpl.exception.ResourceNotFoundException;
import com.dpl.repository.*;
import com.dpl.service.AdminService;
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
public class AdminServiceImpl implements AdminService {

    private final UserRepository userRepository;
    private final FranchiseRepository franchiseRepository;
    private final PlayerRepository playerRepository;
    private final AuctionRepository auctionRepository;
    private final AuctionLotRepository auctionLotRepository;
    private final AuctionSelectedPlayerRepository auctionSelectedPlayerRepository;
    private final LeagueRepository leagueRepository;
    private final LeagueMemberRepository leagueMemberRepository;
    private final PlayerPurchaseRepository playerPurchaseRepository;
    private final PlayerDailyPointRepository playerDailyPointRepository;
    private final FinalSeasonResultRepository finalSeasonResultRepository;

    @Override
    @Transactional(readOnly = true)
    public AdminOverviewStatsResponse getOverviewStats() {
        long totalUsers = userRepository.count();
        long totalFranchises = franchiseRepository.count();
        long totalPlayers = playerRepository.count();
        long totalAuctions = auctionRepository.count();

        long totalAuctionedPlayers = auctionLotRepository.count();
        long totalSold = auctionLotRepository.countByStatus(LotStatus.SOLD);
        long totalUnsold = auctionLotRepository.countByStatus(LotStatus.UNSOLD);

        Optional<League> activeLeagueOpt = leagueRepository.findAll().stream().findFirst();
        UUID activeLeagueId = activeLeagueOpt.map(League::getId).orElse(null);
        String activeLeagueName = activeLeagueOpt.map(League::getName).orElse("No League Created");

        long totalMembers = 0;
        int maxMemberCapacity = 4;
        int availableSlots = 0;
        long totalSelectedAuctionPlayers = 0;

        String auctionStatus = "NO_ACTIVE_AUCTION";
        if (activeLeagueOpt.isPresent()) {
            League activeLeague = activeLeagueOpt.get();
            totalMembers = leagueMemberRepository.countByLeagueId(activeLeague.getId());
            maxMemberCapacity = activeLeague.getMaxTeams() != null ? activeLeague.getMaxTeams() : 4;
            availableSlots = Math.max(0, maxMemberCapacity - (int) totalMembers);

            Optional<Auction> auctionOpt = auctionRepository.findByLeagueId(activeLeague.getId());
            if (auctionOpt.isPresent()) {
                auctionStatus = auctionOpt.get().getStatus().name();
                totalSelectedAuctionPlayers = auctionSelectedPlayerRepository.countByAuctionId(auctionOpt.get().getId());
            }
        }

        BigDecimal totalPoints = playerDailyPointRepository.findAll().stream()
                .map(PlayerDailyPoint::getPoints)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return AdminOverviewStatsResponse.builder()
                .totalUsers(totalUsers)
                .totalMembers(totalMembers)
                .maxMemberCapacity(maxMemberCapacity)
                .availableMemberSlots(availableSlots)
                .totalFranchises(totalFranchises)
                .totalRegisteredPlayers(totalPlayers)
                .totalAuctions(totalAuctions)
                .totalSelectedAuctionPlayers(totalSelectedAuctionPlayers)
                .totalAuctionedPlayers(totalAuctionedPlayers)
                .totalSoldPlayers(totalSold)
                .totalUnsoldPlayers(totalUnsold)
                .currentAuctionStatus(auctionStatus)
                .activeLeagueId(activeLeagueId)
                .activeLeagueName(activeLeagueName)
                .totalFantasyPointsAwarded(totalPoints)
                .build();
    }

    @Override
    @Transactional
    public PlayerResponse addPlayer(PlayerCreateRequest request) {
        Player player = Player.builder()
                .fullName(request.getFullName())
                .imageUrl(request.getImageUrl() != null && !request.getImageUrl().isBlank()
                        ? request.getImageUrl()
                        : "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=400&auto=format&fit=crop&q=60")
                .country(request.getCountry())
                .battingStyle(request.getBattingStyle())
                .bowlingStyle(request.getBowlingStyle())
                .playerRole(request.getPlayerRole())
                .iplTeam(request.getIplTeam())
                .isOverseas(request.getIsOverseas())
                .basePriceCr(request.getBasePriceCr())
                .isActive(request.getIsActive() != null ? request.getIsActive() : true)
                .build();

        Player saved = playerRepository.save(player);
        log.info("Super Admin added new player: {} ({})", saved.getFullName(), saved.getPlayerRole());
        return toPlayerResponse(saved);
    }

    @Override
    @Transactional
    public PlayerResponse updatePlayer(UUID playerId, PlayerUpdateRequest request) {
        Player player = playerRepository.findById(playerId)
                .orElseThrow(() -> new ResourceNotFoundException("Player not found: " + playerId));

        if (request.getFullName() != null) player.setFullName(request.getFullName());
        if (request.getImageUrl() != null) player.setImageUrl(request.getImageUrl());
        if (request.getCountry() != null) player.setCountry(request.getCountry());
        if (request.getBattingStyle() != null) player.setBattingStyle(request.getBattingStyle());
        if (request.getBowlingStyle() != null) player.setBowlingStyle(request.getBowlingStyle());
        if (request.getPlayerRole() != null) player.setPlayerRole(request.getPlayerRole());
        if (request.getIplTeam() != null) player.setIplTeam(request.getIplTeam());
        if (request.getIsOverseas() != null) player.setIsOverseas(request.getIsOverseas());
        if (request.getBasePriceCr() != null) player.setBasePriceCr(request.getBasePriceCr());
        if (request.getIsActive() != null) player.setIsActive(request.getIsActive());

        Player saved = playerRepository.save(player);
        log.info("Super Admin updated player: {}", saved.getFullName());
        return toPlayerResponse(saved);
    }

    @Override
    @Transactional
    public void deletePlayer(UUID playerId) {
        Player player = playerRepository.findById(playerId)
                .orElseThrow(() -> new ResourceNotFoundException("Player not found: " + playerId));

        // Validate not already purchased
        if (playerPurchaseRepository.existsByPlayerId(playerId)) {
            throw new BadRequestException("Cannot delete player '" + player.getFullName() + "' because they have already been purchased by a franchise!");
        }

        playerRepository.delete(player);
        log.info("Super Admin deleted player: {}", player.getFullName());
    }

    @Override
    @Transactional
    public PlayerResponse togglePlayerActive(UUID playerId) {
        Player player = playerRepository.findById(playerId)
                .orElseThrow(() -> new ResourceNotFoundException("Player not found: " + playerId));

        player.setIsActive(!Boolean.TRUE.equals(player.getIsActive()));
        Player saved = playerRepository.save(player);
        log.info("Super Admin toggled active status of player '{}' to {}", saved.getFullName(), saved.getIsActive());
        return toPlayerResponse(saved);
    }

    @Override
    @Transactional
    public AuctionResponse createAuction(CreateAuctionRequest request) {
        League league = leagueRepository.findById(request.getLeagueId())
                .orElseThrow(() -> new ResourceNotFoundException("League not found: " + request.getLeagueId()));

        Auction auction = auctionRepository.findByLeagueId(request.getLeagueId())
                .orElseGet(() -> Auction.builder().league(league).build());

        auction.setName(request.getName());
        auction.setDescription(request.getDescription());
        auction.setPlayerLimit(request.getPlayerLimit());
        auction.setMinBidIncrementCr(request.getMinBidIncrementCr());
        auction.setTimerSeconds(request.getTimerSeconds());
        auction.setScheduledAt(request.getScheduledAt());
        auction.setStatus(AuctionStatus.NOT_STARTED);
        auction.setIsLocked(false);

        Auction saved = auctionRepository.save(auction);
        log.info("Super Admin configured auction '{}' for league '{}'", saved.getName(), league.getName());
        return toAuctionResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AuctionResponse> getAllAuctions() {
        return auctionRepository.findAll().stream()
                .sorted(Comparator.comparing(Auction::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(this::toAuctionResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public AuctionResponse getAuction(UUID auctionId) {
        Auction auction = auctionRepository.findById(auctionId)
                .orElseThrow(() -> new ResourceNotFoundException("Auction not found: " + auctionId));
        return toAuctionResponse(auction);
    }

    @Override
    @Transactional
    public AuctionResponse updateAuction(UUID auctionId, UpdateAuctionRequest request) {
        Auction auction = auctionRepository.findById(auctionId)
                .orElseThrow(() -> new ResourceNotFoundException("Auction not found: " + auctionId));

        if (auction.getStatus() == AuctionStatus.IN_PROGRESS) {
            throw new BadRequestException("Cannot edit auction settings while auction is IN_PROGRESS. Pause it first.");
        }

        if (request.getPlayerLimit() != null) {
            long selectedCount = auctionSelectedPlayerRepository.countByAuctionId(auctionId);
            if (request.getPlayerLimit() < selectedCount) {
                throw new BadRequestException("Cannot set player limit (" + request.getPlayerLimit()
                        + ") below currently selected players (" + selectedCount + "). Deselect players first.");
            }
            auction.setPlayerLimit(request.getPlayerLimit());
        }

        if (request.getName() != null && !request.getName().isBlank()) {
            auction.setName(request.getName().trim());
        }
        if (request.getDescription() != null) {
            auction.setDescription(request.getDescription().trim());
        }
        if (request.getMinBidIncrementCr() != null) {
            auction.setMinBidIncrementCr(request.getMinBidIncrementCr());
        }
        if (request.getTimerSeconds() != null) {
            auction.setTimerSeconds(request.getTimerSeconds());
        }
        if (request.getScheduledAt() != null) {
            auction.setScheduledAt(request.getScheduledAt());
        }

        Auction saved = auctionRepository.save(auction);
        log.info("Super Admin updated auction '{}' ({})", saved.getName(), auctionId);
        return toAuctionResponse(saved);
    }

    @Override
    @Transactional
    public void deleteAuction(UUID auctionId) {
        Auction auction = auctionRepository.findById(auctionId)
                .orElseThrow(() -> new ResourceNotFoundException("Auction not found: " + auctionId));

        String name = auction.getName();
        auction.setCurrentLotId(null);
        auctionRepository.saveAndFlush(auction);

        auctionSelectedPlayerRepository.deleteByAuctionId(auctionId);
        auctionSelectedPlayerRepository.flush();

        auctionRepository.delete(auction);
        auctionRepository.flush();
        log.info("Super Admin permanently deleted auction '{}' ({})", name, auctionId);
    }

    @Override
    @Transactional
    public List<PlayerResponse> selectAuctionPlayers(UUID auctionId, SelectAuctionPlayersRequest request) {
        Auction auction = auctionRepository.findById(auctionId)
                .orElseThrow(() -> new ResourceNotFoundException("Auction not found: " + auctionId));

        if (Boolean.TRUE.equals(auction.getIsLocked()) || auction.getStatus() == AuctionStatus.IN_PROGRESS) {
            throw new BadRequestException("Auction player selection is locked while auction is active!");
        }

        if (auction.getPlayerLimit() != null && request.getPlayerIds().size() > auction.getPlayerLimit()) {
            throw new BadRequestException("Selected " + request.getPlayerIds().size() + " players, exceeding auction limit of " + auction.getPlayerLimit());
        }

        // Clear previous selections and flush immediately before saving new pool
        auctionSelectedPlayerRepository.deleteByAuctionId(auctionId);
        auctionSelectedPlayerRepository.flush();

        List<Player> players = playerRepository.findAllById(request.getPlayerIds());
        List<AuctionSelectedPlayer> selections = new ArrayList<>();

        for (Player p : players) {
            selections.add(AuctionSelectedPlayer.builder()
                    .auction(auction)
                    .player(p)
                    .build());
        }

        auctionSelectedPlayerRepository.saveAll(selections);
        log.info("Super Admin selected {} players for auction '{}'", selections.size(), auction.getName());

        return players.stream().map(this::toPlayerResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<PlayerResponse> getAuctionSelectedPlayers(UUID auctionId) {
        List<AuctionSelectedPlayer> list = auctionSelectedPlayerRepository.findByAuctionId(auctionId);
        return list.stream()
                .map(asp -> toPlayerResponse(asp.getPlayer()))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public AuctionResponse lockAuctionSelection(UUID auctionId, boolean isLocked) {
        Auction auction = auctionRepository.findById(auctionId)
                .orElseThrow(() -> new ResourceNotFoundException("Auction not found: " + auctionId));

        auction.setIsLocked(isLocked);
        Auction saved = auctionRepository.save(auction);
        log.info("Super Admin set auction '{}' locked status to {}", saved.getName(), isLocked);
        return toAuctionResponse(saved);
    }

    @Override
    @Transactional
    public FinalSeasonResultResponse updateFinalSeasonResults(UUID leagueId, UpdateFinalResultRequest request) {
        League league = leagueRepository.findById(leagueId)
                .orElseThrow(() -> new ResourceNotFoundException("League not found: " + leagueId));

        FinalSeasonResult result = finalSeasonResultRepository.findByLeagueId(leagueId)
                .orElseGet(() -> FinalSeasonResult.builder().league(league).build());

        if (request.getWinnerFranchiseId() != null) {
            result.setWinnerFranchise(franchiseRepository.findById(request.getWinnerFranchiseId()).orElse(null));
        }
        if (request.getRunnerUpFranchiseId() != null) {
            result.setRunnerUpFranchise(franchiseRepository.findById(request.getRunnerUpFranchiseId()).orElse(null));
        }
        if (request.getThirdPlaceFranchiseId() != null) {
            result.setThirdPlaceFranchise(franchiseRepository.findById(request.getThirdPlaceFranchiseId()).orElse(null));
        }
        if (request.getLastPlaceFranchiseId() != null) {
            result.setLastPlaceFranchise(franchiseRepository.findById(request.getLastPlaceFranchiseId()).orElse(null));
        }
        if (request.getTreatStatus() != null) {
            result.setTreatStatus(request.getTreatStatus());
        }
        if (request.getTreatDate() != null) {
            result.setTreatDate(request.getTreatDate());
        }
        if (request.getTreatVenue() != null) {
            result.setTreatVenue(request.getTreatVenue());
        }
        if (request.getTreatPhotoUrl() != null) {
            result.setTreatPhotoUrl(request.getTreatPhotoUrl());
        }
        if (request.getTreatNotes() != null) {
            result.setTreatNotes(request.getTreatNotes());
        }

        FinalSeasonResult saved = finalSeasonResultRepository.save(result);
        log.info("Super Admin updated final season results for league '{}': treatStatus={}", league.getName(), saved.getTreatStatus());
        return toFinalSeasonResultResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public FinalSeasonResultResponse getFinalSeasonResults(UUID leagueId) {
        FinalSeasonResult result = finalSeasonResultRepository.findByLeagueId(leagueId)
                .orElseThrow(() -> new ResourceNotFoundException("Final season results not yet initialized for league: " + leagueId));
        return toFinalSeasonResultResponse(result);
    }

    @Override
    @Transactional(readOnly = true)
    public List<LeagueResponse> getAllLeagues() {
        return leagueRepository.findAll().stream()
                .sorted(Comparator.comparing(League::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(l -> LeagueResponse.builder()
                        .id(l.getId())
                        .name(l.getName())
                        .invitationCode(l.getInvitationCode())
                        .season(l.getSeason())
                        .maxTeams(l.getMaxTeams())
                        .plannedParticipants(l.getPlannedParticipants())
                        .currentMemberCount((int) leagueMemberRepository.countByLeagueId(l.getId()))
                        .purseAmountCr(l.getPurseAmountCr())
                        .minSquadSize(l.getMinSquadSize())
                        .maxSquadSize(l.getMaxSquadSize())
                        .auctionTimerSeconds(l.getAuctionTimerSeconds())
                        .status(l.getStatus())
                        .createdById(l.getCreatedBy() != null ? l.getCreatedBy().getId() : null)
                        .createdByUsername(l.getCreatedBy() != null ? l.getCreatedBy().getUsername() : null)
                        .createdAt(l.getCreatedAt())
                        .build())
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void deleteLeague(UUID leagueId) {
        League league = leagueRepository.findById(leagueId)
                .orElseThrow(() -> new ResourceNotFoundException("League not found: " + leagueId));

        String name = league.getName();
        auctionRepository.findByLeagueId(leagueId).ifPresent(auction -> {
            auction.setCurrentLotId(null);
            auctionRepository.saveAndFlush(auction);
        });

        leagueRepository.delete(league);
        leagueRepository.flush();
        log.info("Super Admin permanently deleted league '{}' ({})", name, leagueId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PlayerResponse> getAllPlayersForAdmin() {
        return playerRepository.findAll().stream()
                .sorted(Comparator.comparing(Player::getFullName, Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)))
                .map(this::toPlayerResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<FranchisePlayerItemResponse> getFranchisePlayers(UUID franchiseId) {
        Franchise franchise = franchiseRepository.findById(franchiseId)
                .orElseThrow(() -> new ResourceNotFoundException("Franchise not found: " + franchiseId));

        return playerPurchaseRepository.findByFranchiseIdOrderByPurchasedAtDesc(franchise.getId()).stream()
                .map(this::toFranchisePlayerItemResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public FranchisePlayerItemResponse addFranchisePlayer(UUID franchiseId, AddFranchisePlayerRequest request) {
        Franchise franchise = franchiseRepository.findById(franchiseId)
                .orElseThrow(() -> new ResourceNotFoundException("Franchise not found: " + franchiseId));

        League league = franchise.getLeague();
        int maxSquadSize = league.getMaxSquadSize() != null ? league.getMaxSquadSize() : 25;
        long currentSquadCount = playerPurchaseRepository.countByFranchiseId(franchise.getId());
        if (currentSquadCount >= maxSquadSize) {
            throw new BadRequestException(
                    "Franchise squad is already full (" + currentSquadCount + "/" + maxSquadSize + " players).");
        }

        Player player = playerRepository.findById(request.getPlayerId())
                .orElseThrow(() -> new ResourceNotFoundException("Player not found: " + request.getPlayerId()));

        if (playerPurchaseRepository.existsByLeagueIdAndPlayerId(league.getId(), player.getId())) {
            throw new BadRequestException(
                    "Player '" + player.getFullName() + "' is already owned by a franchise in this league.");
        }

        java.math.BigDecimal price = request.getPurchasePriceCr() != null
                ? request.getPurchasePriceCr()
                : (player.getBasePriceCr() != null ? player.getBasePriceCr() : java.math.BigDecimal.ZERO);

        boolean shouldDeduct = !Boolean.FALSE.equals(request.getDeductFromPurse());
        if (shouldDeduct) {
            if (franchise.getRemainingPurseCr().compareTo(price) < 0) {
                throw new BadRequestException(
                        "Insufficient purse! Remaining purse: ₹" + franchise.getRemainingPurseCr() + " Cr");
            }
            franchise.setRemainingPurseCr(franchise.getRemainingPurseCr().subtract(price));
            franchiseRepository.save(franchise);
        }

        PlayerPurchase purchase = PlayerPurchase.builder()
                .league(league)
                .franchise(franchise)
                .player(player)
                .purchasePriceCr(price)
                .build();

        PlayerPurchase saved = playerPurchaseRepository.save(purchase);
        syncAdminAddToAuctionHistory(league, franchise, player, price, maxSquadSize);
        log.info("Super Admin silently added '{}' to franchise '{}' ({}) at ₹{} Cr (deductPurse={})",
                player.getFullName(), franchise.getName(), franchise.getShortCode(), price, shouldDeduct);

        return toFranchisePlayerItemResponse(saved);
    }

    @Override
    @Transactional
    public FranchisePlayerItemResponse replaceFranchisePlayer(
            UUID franchiseId,
            UUID purchaseId,
            ReplaceFranchisePlayerRequest request
    ) {
        Franchise franchise = franchiseRepository.findById(franchiseId)
                .orElseThrow(() -> new ResourceNotFoundException("Franchise not found: " + franchiseId));

        PlayerPurchase purchase = playerPurchaseRepository.findById(purchaseId)
                .orElseThrow(() -> new ResourceNotFoundException("Player purchase not found: " + purchaseId));

        if (!purchase.getFranchise().getId().equals(franchise.getId())) {
            throw new BadRequestException("This player purchase does not belong to the specified franchise.");
        }

        Player oldPlayer = purchase.getPlayer();
        if (oldPlayer.getId().equals(request.getNewPlayerId())) {
            throw new BadRequestException("Replacement player must be different from the current player.");
        }

        Player newPlayer = playerRepository.findById(request.getNewPlayerId())
                .orElseThrow(() -> new ResourceNotFoundException("Replacement player not found: " + request.getNewPlayerId()));

        UUID leagueId = franchise.getLeague().getId();
        if (playerPurchaseRepository.existsByLeagueIdAndPlayerId(leagueId, newPlayer.getId())) {
            throw new BadRequestException(
                    "Player '" + newPlayer.getFullName() + "' is already owned by another franchise in this league.");
        }

        // Silent update: no WebSocket broadcast or user notification emitted
        java.math.BigDecimal oldPrice = purchase.getPurchasePriceCr() != null
                ? purchase.getPurchasePriceCr()
                : java.math.BigDecimal.ZERO;
        java.math.BigDecimal newPrice = request.getNewPurchasePriceCr() != null
                ? request.getNewPurchasePriceCr()
                : (newPlayer.getBasePriceCr() != null ? newPlayer.getBasePriceCr() : oldPrice);

        boolean shouldAdjustPurse = !Boolean.FALSE.equals(request.getDeductFromPurse());
        if (shouldAdjustPurse) {
            java.math.BigDecimal updatedPurse = franchise.getRemainingPurseCr().add(oldPrice).subtract(newPrice);
            if (updatedPurse.compareTo(java.math.BigDecimal.ZERO) < 0) {
                throw new BadRequestException(
                        "Insufficient purse for replacement! Available after refunding ₹" + oldPrice
                                + " Cr: ₹" + franchise.getRemainingPurseCr().add(oldPrice) + " Cr, needed: ₹" + newPrice + " Cr");
            }
            franchise.setRemainingPurseCr(updatedPurse);
            franchiseRepository.save(franchise);
        }

        purchase.setPlayer(newPlayer);
        purchase.setPurchasePriceCr(newPrice);

        PlayerPurchase saved = playerPurchaseRepository.save(purchase);
        syncAdminReplaceToAuctionHistory(franchise.getLeague(), franchise, oldPlayer, newPlayer, newPrice);
        log.info("Super Admin silently replaced '{}' (₹{} Cr) with '{}' (₹{} Cr) in franchise '{}' ({}) (adjustPurse={})",
                oldPlayer.getFullName(), oldPrice, newPlayer.getFullName(), newPrice,
                franchise.getName(), franchise.getShortCode(), shouldAdjustPurse);

        return toFranchisePlayerItemResponse(saved);
    }

    private Auction getOrCreateLeagueAuctionForAdmin(League league) {
        return auctionRepository.findByLeagueId(league.getId()).orElseGet(() -> {
            Auction created = Auction.builder()
                    .league(league)
                    .name(league.getName() + " Auction")
                    .status(AuctionStatus.IN_PROGRESS)
                    .timerSeconds(league.getAuctionTimerSeconds() != null ? league.getAuctionTimerSeconds() : 20)
                    .build();
            return auctionRepository.save(created);
        });
    }

    private void syncAdminAddToAuctionHistory(League league, Franchise franchise, Player player,
                                              java.math.BigDecimal price, int maxSquadSize) {
        Auction auction = getOrCreateLeagueAuctionForAdmin(league);
        Optional<AuctionLot> existingLotOpt = auctionLotRepository.findByAuctionIdAndPlayerId(auction.getId(), player.getId());

        if (existingLotOpt.isPresent()) {
            AuctionLot lot = existingLotOpt.get();
            lot.setStatus(LotStatus.SOLD);
            lot.setCurrentBidCr(price);
            lot.setWinningFranchise(franchise);
            auctionLotRepository.save(lot);
        } else {
            long lotCount = auctionLotRepository.countByAuctionId(auction.getId());
            AuctionLot lot = AuctionLot.builder()
                    .auction(auction)
                    .player(player)
                    .lotNumber((int) lotCount + 1)
                    .status(LotStatus.SOLD)
                    .startingPriceCr(player.getBasePriceCr() != null ? player.getBasePriceCr() : price)
                    .currentBidCr(price)
                    .winningFranchise(franchise)
                    .build();
            auctionLotRepository.save(lot);
        }

        // Auto-complete auction if every franchise has now filled its quota
        List<Franchise> leagueFranchises = franchiseRepository.findByLeagueIdOrderByCreatedAtAsc(league.getId());
        if (!leagueFranchises.isEmpty()) {
            boolean allFull = leagueFranchises.stream()
                    .allMatch(f -> playerPurchaseRepository.countByFranchiseId(f.getId()) >= maxSquadSize);
            if (allFull && auction.getStatus() != AuctionStatus.COMPLETED) {
                auction.setStatus(AuctionStatus.COMPLETED);
                auction.setCurrentLotId(null);
                auctionRepository.save(auction);
                log.info("Auction {} auto-completed: all franchises reached squad quota of {}", auction.getId(), maxSquadSize);
            }
        }
    }

    private void syncAdminReplaceToAuctionHistory(League league, Franchise franchise, Player oldPlayer,
                                                  Player newPlayer, java.math.BigDecimal newPrice) {
        Auction auction = getOrCreateLeagueAuctionForAdmin(league);
        Optional<AuctionLot> oldLotOpt = auctionLotRepository.findByAuctionIdAndPlayerId(auction.getId(), oldPlayer.getId());

        if (oldLotOpt.isPresent()) {
            AuctionLot lot = oldLotOpt.get();
            lot.setPlayer(newPlayer);
            lot.setStatus(LotStatus.SOLD);
            lot.setCurrentBidCr(newPrice);
            lot.setWinningFranchise(franchise);
            auctionLotRepository.save(lot);
        } else {
            long lotCount = auctionLotRepository.countByAuctionId(auction.getId());
            AuctionLot lot = AuctionLot.builder()
                    .auction(auction)
                    .player(newPlayer)
                    .lotNumber((int) lotCount + 1)
                    .status(LotStatus.SOLD)
                    .startingPriceCr(newPlayer.getBasePriceCr() != null ? newPlayer.getBasePriceCr() : newPrice)
                    .currentBidCr(newPrice)
                    .winningFranchise(franchise)
                    .build();
            auctionLotRepository.save(lot);
        }
    }

    @Override
    @Transactional
    public FranchiseResponse adjustFranchisePurse(UUID franchiseId, AdjustFranchisePurseRequest request) {
        Franchise franchise = franchiseRepository.findById(franchiseId)
                .orElseThrow(() -> new ResourceNotFoundException("Franchise not found: " + franchiseId));

        java.math.BigDecimal currentPurse = franchise.getRemainingPurseCr() != null
                ? franchise.getRemainingPurseCr()
                : java.math.BigDecimal.ZERO;
        java.math.BigDecimal amount = request.getAmountCr();
        String mode = request.getMode() != null ? request.getMode().trim().toUpperCase() : "REDUCE";

        java.math.BigDecimal newPurse;
        switch (mode) {
            case "REDUCE" -> {
                if (currentPurse.compareTo(amount) < 0) {
                    throw new BadRequestException(
                            "Cannot reduce by ₹" + amount + " Cr: franchise only has ₹" + currentPurse + " Cr remaining.");
                }
                newPurse = currentPurse.subtract(amount);
            }
            case "ADD" -> newPurse = currentPurse.add(amount);
            case "SET" -> {
                if (amount.compareTo(java.math.BigDecimal.ZERO) < 0) {
                    throw new BadRequestException("Purse cannot be negative.");
                }
                newPurse = amount;
            }
            default -> throw new BadRequestException("Invalid purse adjustment mode: " + mode + ". Use REDUCE, ADD, or SET.");
        }

        franchise.setRemainingPurseCr(newPurse);
        Franchise saved = franchiseRepository.save(franchise);
        log.info("Super Admin adjusted purse for franchise '{}' ({}) via {}: ₹{} Cr -> ₹{} Cr",
                saved.getName(), saved.getShortCode(), mode, currentPurse, newPurse);

        return FranchiseResponse.builder()
                .id(saved.getId())
                .leagueId(saved.getLeague().getId())
                .userId(saved.getUser() != null ? saved.getUser().getId() : null)
                .ownerName(saved.getUser() != null ? saved.getUser().getFullName() : null)
                .ownerUsername(saved.getUser() != null ? saved.getUser().getUsername() : null)
                .name(saved.getName())
                .shortCode(saved.getShortCode())
                .logoUrl(saved.getLogoUrl())
                .totalBudgetCr(saved.getTotalBudgetCr())
                .remainingPurseCr(saved.getRemainingPurseCr())
                .totalPlayersPurchased((int) playerPurchaseRepository.countByFranchiseId(saved.getId()))
                .createdAt(saved.getCreatedAt())
                .build();
    }

    private FranchisePlayerItemResponse toFranchisePlayerItemResponse(PlayerPurchase p) {
        return FranchisePlayerItemResponse.builder()
                .purchaseId(p.getId())
                .franchiseId(p.getFranchise().getId())
                .franchiseName(p.getFranchise().getName())
                .franchiseShortCode(p.getFranchise().getShortCode())
                .playerId(p.getPlayer().getId())
                .playerName(p.getPlayer().getFullName())
                .playerRole(p.getPlayer().getPlayerRole() != null ? p.getPlayer().getPlayerRole().name() : null)
                .iplTeam(p.getPlayer().getIplTeam())
                .country(p.getPlayer().getCountry())
                .purchasePriceCr(p.getPurchasePriceCr())
                .imageUrl(p.getPlayer().getImageUrl())
                .build();
    }

    private FinalSeasonResultResponse toFinalSeasonResultResponse(FinalSeasonResult r) {
        return FinalSeasonResultResponse.builder()
                .id(r.getId())
                .leagueId(r.getLeague().getId())
                .leagueName(r.getLeague().getName())
                .winnerFranchiseId(r.getWinnerFranchise() != null ? r.getWinnerFranchise().getId() : null)
                .winnerFranchiseName(r.getWinnerFranchise() != null ? r.getWinnerFranchise().getName() : null)
                .runnerUpFranchiseId(r.getRunnerUpFranchise() != null ? r.getRunnerUpFranchise().getId() : null)
                .runnerUpFranchiseName(r.getRunnerUpFranchise() != null ? r.getRunnerUpFranchise().getName() : null)
                .thirdPlaceFranchiseId(r.getThirdPlaceFranchise() != null ? r.getThirdPlaceFranchise().getId() : null)
                .thirdPlaceFranchiseName(r.getThirdPlaceFranchise() != null ? r.getThirdPlaceFranchise().getName() : null)
                .lastPlaceFranchiseId(r.getLastPlaceFranchise() != null ? r.getLastPlaceFranchise().getId() : null)
                .lastPlaceFranchiseName(r.getLastPlaceFranchise() != null ? r.getLastPlaceFranchise().getName() : null)
                .treatStatus(r.getTreatStatus())
                .treatDate(r.getTreatDate())
                .treatVenue(r.getTreatVenue())
                .treatPhotoUrl(r.getTreatPhotoUrl())
                .treatNotes(r.getTreatNotes())
                .createdAt(r.getCreatedAt())
                .updatedAt(r.getUpdatedAt())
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

    private AuctionResponse toAuctionResponse(Auction a) {
        int selectedCount = (int) auctionSelectedPlayerRepository.countByAuctionId(a.getId());
        return AuctionResponse.builder()
                .id(a.getId())
                .leagueId(a.getLeague().getId())
                .leagueName(a.getLeague().getName())
                .name(a.getName())
                .description(a.getDescription())
                .playerLimit(a.getPlayerLimit())
                .minBidIncrementCr(a.getMinBidIncrementCr())
                .timerSeconds(a.getTimerSeconds())
                .scheduledAt(a.getScheduledAt())
                .isLocked(a.getIsLocked())
                .status(a.getStatus())
                .selectedPlayersCount(selectedCount)
                .createdAt(a.getCreatedAt())
                .updatedAt(a.getUpdatedAt())
                .build();
    }
}
