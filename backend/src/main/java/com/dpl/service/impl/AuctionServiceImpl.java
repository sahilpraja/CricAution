
package com.dpl.service.impl;

import com.dpl.dto.auction.AuctionHistoryItemResponse;
import com.dpl.dto.auction.AuctionStateResponse;
import com.dpl.dto.auction.NominatePlayerRequest;
import com.dpl.dto.auction.PlaceBidRequest;
import com.dpl.dto.league.FranchiseResponse;
import com.dpl.dto.player.PlayerResponse;
import com.dpl.entity.*;
import com.dpl.enums.AuctionStatus;
import com.dpl.enums.LotStatus;
import com.dpl.exception.BadRequestException;
import com.dpl.exception.ResourceNotFoundException;
import com.dpl.repository.*;
import com.dpl.service.AuctionService;
import com.dpl.websocket.AuctionWebSocketMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuctionServiceImpl implements AuctionService {

    private final AuctionRepository auctionRepository;
    private final AuctionLotRepository auctionLotRepository;
    private final AuctionBidRepository auctionBidRepository;
    private final PlayerPurchaseRepository playerPurchaseRepository;
    private final LeagueRepository leagueRepository;
    private final FranchiseRepository franchiseRepository;
    private final PlayerRepository playerRepository;
    private final AuctionSelectedPlayerRepository auctionSelectedPlayerRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    private static final Object AUCTION_LOCK = new Object();
    private static final int MAX_ACTIVE_BIDDERS = 2;
    private static final long AUTO_NEXT_DELAY_SECONDS = 4;

    private final Map<UUID, LinkedHashSet<UUID>> activeBiddersByLot = new ConcurrentHashMap<>();
    private final Map<UUID, Set<UUID>> optedOutByLot = new ConcurrentHashMap<>();
    private final Map<UUID, List<UUID>> shuffledOrderByAuction = new ConcurrentHashMap<>();
    private final Map<UUID, Instant> nextAutoNominateAtByAuction = new ConcurrentHashMap<>();

    @Override
    @Transactional
    public AuctionStateResponse getAuctionState(UUID leagueId) {
        Auction auction = getOrCreateAuction(leagueId);
        return buildAuctionStateResponse(auction);
    }

    @Override
    @Transactional
    public AuctionStateResponse startAuction(UUID leagueId, UUID userId) {
        synchronized (AUCTION_LOCK) {
            Auction auction = getOrCreateAuction(leagueId);
            boolean firstStart = auction.getStatus() == AuctionStatus.NOT_STARTED;
            auction.setStatus(AuctionStatus.IN_PROGRESS);
            auctionRepository.save(auction);

            if (firstStart || !shuffledOrderByAuction.containsKey(auction.getId())) {
                shuffleAuctionPoolOrder(auction);
            }

            AuctionStateResponse state = buildAuctionStateResponse(auction);
            broadcastAuctionUpdate(leagueId, "AUCTION_STARTED", "Live auction has commenced! Player order shuffled.", state);
            return state;
        }
    }

    @Override
    @Transactional
    public AuctionStateResponse pauseAuction(UUID leagueId, UUID userId) {
        synchronized (AUCTION_LOCK) {
            Auction auction = getOrCreateAuction(leagueId);
            nextAutoNominateAtByAuction.remove(auction.getId());
            auction.setStatus(AuctionStatus.PAUSED);
            auctionRepository.save(auction);

            AuctionStateResponse state = buildAuctionStateResponse(auction);
            broadcastAuctionUpdate(leagueId, "AUCTION_PAUSED", "Auction paused by member", state);
            return state;
        }
    }

    @Override
    @Transactional
    public AuctionStateResponse nominatePlayer(UUID leagueId, NominatePlayerRequest request, UUID userId) {
        synchronized (AUCTION_LOCK) {
            Auction auction = getOrCreateAuction(leagueId);

            if (auction.getStatus() != AuctionStatus.IN_PROGRESS) {
                auction.setStatus(AuctionStatus.IN_PROGRESS);
            }

            // Check if there is already an active lot in auction
            if (auction.getCurrentLotId() != null) {
                Optional<AuctionLot> currentLotOpt = auctionLotRepository.findById(auction.getCurrentLotId());
                if (currentLotOpt.isPresent() && currentLotOpt.get().getStatus() == LotStatus.IN_AUCTION) {
                    throw new BadRequestException("Another player is currently on the auction block!");
                }
            }

            Player player = playerRepository.findById(request.getPlayerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Player not found"));

            // Ensure player is not already purchased in this league
            if (playerPurchaseRepository.existsByLeagueIdAndPlayerId(leagueId, player.getId())) {
                throw new BadRequestException(
                        "Player '" + player.getFullName() + "' has already been purchased in this league!");
            }

            // If Super Admin selected specific players, enforce participation
            if (auctionSelectedPlayerRepository.countByAuctionId(auction.getId()) > 0) {
                if (!auctionSelectedPlayerRepository.existsByAuctionIdAndPlayerId(auction.getId(), player.getId())) {
                    throw new BadRequestException(
                            "Player '" + player.getFullName() + "' is not in the Super-Admin-selected auction pool!");
                }
            }

            long lotCount = auctionLotRepository.countByAuctionId(auction.getId());

            AuctionLot lot = AuctionLot.builder()
                    .auction(auction)
                    .player(player)
                    .lotNumber((int) lotCount + 1)
                    .status(LotStatus.IN_AUCTION)
                    .startingPriceCr(player.getBasePriceCr())
                    .currentBidCr(player.getBasePriceCr())
                    .winningFranchise(null)
                    .timerExpiresAt(Instant.now().plusSeconds(auction.getTimerSeconds()))
                    .build();

            AuctionLot savedLot = auctionLotRepository.save(lot);
            nextAutoNominateAtByAuction.remove(auction.getId());
            auction.setCurrentLotId(savedLot.getId());
            auctionRepository.save(auction);

            AuctionStateResponse state = buildAuctionStateResponse(auction);
            broadcastAuctionUpdate(leagueId, "PLAYER_NOMINATED", "Nominated " + player.getFullName() + " for auction!",
                    state);
            return state;
        }
    }

    @Override
    @Transactional
    public AuctionStateResponse nominateNextAvailablePlayer(UUID leagueId, UUID userId) {
        synchronized (AUCTION_LOCK) {
            Auction auction = getOrCreateAuction(leagueId);

            if (completeAuctionIfAllFranchisesFull(auction)) {
                return buildAuctionStateResponse(auction);
            }

            // Find all players purchased or already auctioned in this league
            List<PlayerPurchase> purchases = playerPurchaseRepository.findByLeagueIdOrderByPurchasedAtDesc(leagueId);
            Set<UUID> excludedPlayerIds = purchases.stream().map(p -> p.getPlayer().getId())
                    .collect(Collectors.toSet());

            List<AuctionLot> lots = auctionLotRepository.findByAuctionIdOrderByLotNumberAsc(auction.getId());
            lots.forEach(l -> excludedPlayerIds.add(l.getPlayer().getId()));

            // If Super Admin has selected specific players for this auction, restrict to
            // that pool!
            List<AuctionSelectedPlayer> selectedPlayers = auctionSelectedPlayerRepository
                    .findByAuctionId(auction.getId());
            List<Player> candidatePool = selectedPlayers.isEmpty()
                    ? new ArrayList<>(playerRepository.findByIsActiveTrue())
                    : selectedPlayers.stream().map(AuctionSelectedPlayer::getPlayer).collect(Collectors.toCollection(ArrayList::new));

            Map<UUID, Player> candidateMap = candidatePool.stream()
                    .filter(p -> !excludedPlayerIds.contains(p.getId()))
                    .collect(Collectors.toMap(Player::getId, p -> p, (a, b) -> a));

            if (candidateMap.isEmpty()) {
                throw new BadRequestException(
                        "All participating players in this auction pool have been nominated!");
            }

            List<UUID> shuffledOrder = shuffledOrderByAuction.computeIfAbsent(auction.getId(), id -> {
                List<UUID> ids = new ArrayList<>(candidatePool.stream().map(Player::getId).toList());
                Collections.shuffle(ids);
                return ids;
            });

            Player nextPlayer = shuffledOrder.stream()
                    .map(candidateMap::get)
                    .filter(Objects::nonNull)
                    .findFirst()
                    .orElseGet(() -> {
                        List<Player> remaining = new ArrayList<>(candidateMap.values());
                        Collections.shuffle(remaining);
                        return remaining.get(0);
                    });

            return nominatePlayer(leagueId, new NominatePlayerRequest(nextPlayer.getId()), userId);
        }
    }

    @Override
    @Transactional
    public AuctionStateResponse placeBid(UUID leagueId, PlaceBidRequest request, UUID userId) {
        synchronized (AUCTION_LOCK) {
            Auction auction = getOrCreateAuction(leagueId);

            if (auction.getStatus() != AuctionStatus.IN_PROGRESS) {
                throw new BadRequestException("Auction is not currently in progress");
            }

            if (auction.getCurrentLotId() == null) {
                throw new BadRequestException("No player is currently on the auction block");
            }

            AuctionLot lot = auctionLotRepository.findById(request.getAuctionLotId())
                    .orElseThrow(() -> new ResourceNotFoundException("Auction lot not found"));

            if (lot.getStatus() != LotStatus.IN_AUCTION) {
                throw new BadRequestException("This player lot is no longer open for bidding");
            }

            // Verify bidder's franchise
            Franchise franchise = franchiseRepository.findByLeagueIdAndUserId(leagueId, userId)
                    .orElseThrow(() -> new BadRequestException("You do not own a franchise in this league"));

            // Validation: Cannot bid against oneself
            if (lot.getWinningFranchise() != null && lot.getWinningFranchise().getId().equals(franchise.getId())) {
                throw new BadRequestException("Your franchise already holds the highest bid!");
            }

            // Validation: Only MAX_ACTIVE_BIDDERS (2) franchises can actively bid at a time
            LinkedHashSet<UUID> activeBidders = activeBiddersByLot.getOrDefault(lot.getId(), new LinkedHashSet<>());
            Set<UUID> optedOut = optedOutByLot.getOrDefault(lot.getId(), Collections.emptySet());
            boolean isOptedOut = optedOut.contains(franchise.getId());

            if (!activeBidders.contains(franchise.getId()) && activeBidders.size() >= MAX_ACTIVE_BIDDERS) {
                throw new BadRequestException(isOptedOut
                        ? "You dropped out and 2 other franchises are currently bidding. Wait for one to drop out to re-enter."
                        : "Only 2 franchises can bid at a time! Wait for one of the active bidders to drop out.");
            }

            // Squad limit check: max 25 players
            long squadCount = playerPurchaseRepository.countByFranchiseId(franchise.getId());
            if (squadCount >= 25) {
                throw new BadRequestException("Franchise squad size limit (25 players) reached!");
            }

            // Minimum purse check
            BigDecimal bidAmount = request.getBidAmountCr();
            if (franchise.getRemainingPurseCr().compareTo(bidAmount) < 0) {
                throw new BadRequestException(
                        "Insufficient purse! Remaining purse: ₹" + franchise.getRemainingPurseCr() + " Cr");
            }

            // Purse reservation for minimum squad size (18 players):
            // Every remaining unfilled slot up to 18 needs at least 0.20 Cr base price
            int minSquad = auction.getLeague().getMinSquadSize();
            long slotsRemainingToMin = Math.max(0, minSquad - (squadCount + 1));
            BigDecimal minReserveNeeded = new BigDecimal("0.20").multiply(BigDecimal.valueOf(slotsRemainingToMin));
            BigDecimal remainingAfterBid = franchise.getRemainingPurseCr().subtract(bidAmount);

            if (remainingAfterBid.compareTo(minReserveNeeded) < 0) {
                throw new BadRequestException("Cannot bid ₹" + bidAmount + " Cr: You must reserve at least ₹" +
                        minReserveNeeded + " Cr to afford minimum squad size (" + minSquad
                        + " players) at base price!");
            }

            // Bid increment validation
            BigDecimal currentBid = lot.getCurrentBidCr();
            if (lot.getWinningFranchise() != null) {
                BigDecimal minIncrement = calculateMinimumIncrement(currentBid);
                BigDecimal minRequiredBid = currentBid.add(minIncrement);
                if (bidAmount.compareTo(minRequiredBid) < 0) {
                    throw new BadRequestException(
                            "Bid must be at least ₹" + minRequiredBid + " Cr (increment: ₹" + minIncrement + " Cr)");
                }
            } else {
                // First bid on this lot: must be at least starting price
                if (bidAmount.compareTo(lot.getStartingPriceCr()) < 0) {
                    throw new BadRequestException(
                            "Opening bid must be at least base price: ₹" + lot.getStartingPriceCr() + " Cr");
                }
            }

            // Valid bid: If previously opted out (slot was open), re-enter bidding
            Set<UUID> optedOutSet = optedOutByLot.get(lot.getId());
            boolean reEntered = optedOutSet != null && optedOutSet.remove(franchise.getId());

            // Register franchise in active bidders (max 2), update lot, and reset timer
            activeBiddersByLot.computeIfAbsent(lot.getId(), k -> new LinkedHashSet<>()).add(franchise.getId());

            lot.setCurrentBidCr(bidAmount);
            lot.setWinningFranchise(franchise);
            lot.setTimerExpiresAt(Instant.now().plusSeconds(auction.getTimerSeconds()));
            auctionLotRepository.save(lot);

            // Record audit history bid
            AuctionBid bid = AuctionBid.builder()
                    .auctionLot(lot)
                    .franchise(franchise)
                    .user(franchise.getUser())
                    .bidAmountCr(bidAmount)
                    .build();
            auctionBidRepository.save(bid);

            AuctionStateResponse state = buildAuctionStateResponse(auction);
            String message = reEntered
                    ? franchise.getName() + " (" + franchise.getShortCode() + ") re-entered bidding with ₹" + bidAmount + " Cr!"
                    : franchise.getName() + " (" + franchise.getShortCode() + ") bid ₹" + bidAmount + " Cr!";
            broadcastAuctionUpdate(leagueId, "BID_PLACED", message, state);

            return state;
        }
    }

    @Override
    @Transactional
    public AuctionStateResponse optOutLot(UUID leagueId, UUID lotId, UUID userId) {
        synchronized (AUCTION_LOCK) {
            Auction auction = getOrCreateAuction(leagueId);

            if (auction.getStatus() != AuctionStatus.IN_PROGRESS) {
                throw new BadRequestException("Auction is not currently in progress");
            }

            if (auction.getCurrentLotId() == null || !auction.getCurrentLotId().equals(lotId)) {
                throw new BadRequestException("This player lot is not currently on the auction block");
            }

            AuctionLot lot = auctionLotRepository.findById(lotId)
                    .orElseThrow(() -> new ResourceNotFoundException("Auction lot not found"));

            if (lot.getStatus() != LotStatus.IN_AUCTION) {
                throw new BadRequestException("This player lot is no longer open for bidding");
            }

            Franchise franchise = franchiseRepository.findByLeagueIdAndUserId(leagueId, userId)
                    .orElseThrow(() -> new BadRequestException("You do not own a franchise in this league"));

            if (lot.getWinningFranchise() != null && lot.getWinningFranchise().getId().equals(franchise.getId())) {
                throw new BadRequestException("You hold the highest bid and cannot drop out unless outbid.");
            }

            optedOutByLot.computeIfAbsent(lotId, k -> ConcurrentHashMap.newKeySet()).add(franchise.getId());
            LinkedHashSet<UUID> activeBidders = activeBiddersByLot.get(lotId);
            boolean freedSlot = activeBidders != null && activeBidders.remove(franchise.getId());

            AuctionStateResponse state = buildAuctionStateResponse(auction);
            String message = freedSlot
                    ? franchise.getName() + " (" + franchise.getShortCode()
                            + ") dropped out. A bidding slot is now open!"
                    : franchise.getName() + " (" + franchise.getShortCode() + ") opted out of this player.";
            broadcastAuctionUpdate(leagueId, "BIDDER_OPTED_OUT", message, state);
            return state;
        }
    }

    @Override
    @Transactional
    public AuctionStateResponse skipLot(UUID leagueId, UUID lotId, UUID userId) {
        synchronized (AUCTION_LOCK) {
            Auction auction = getOrCreateAuction(leagueId);

            if (auction.getCurrentLotId() == null || !auction.getCurrentLotId().equals(lotId)) {
                throw new BadRequestException("This player lot is not currently on the auction block");
            }

            AuctionLot lot = auctionLotRepository.findById(lotId)
                    .orElseThrow(() -> new ResourceNotFoundException("Auction lot not found"));

            if (lot.getStatus() != LotStatus.IN_AUCTION) {
                throw new BadRequestException("This player lot is no longer open");
            }

            nextAutoNominateAtByAuction.remove(auction.getId());
            activeBiddersByLot.remove(lotId);
            optedOutByLot.remove(lotId);

            lot.setStatus(LotStatus.UNSOLD);
            lot.setWinningFranchise(null);
            auctionLotRepository.save(lot);

            auction.setCurrentLotId(null);
            auctionRepository.save(auction);

            String skipMessage = lot.getPlayer().getFullName() + " skipped.";
            broadcastAuctionUpdate(leagueId, "PLAYER_UNSOLD", skipMessage, buildAuctionStateResponse(auction));

            try {
                return nominateNextAvailablePlayer(leagueId, userId);
            } catch (BadRequestException ex) {
                log.info("No more players left to nominate after skipping {}", lot.getPlayer().getFullName());
                return buildAuctionStateResponse(auction);
            }
        }
    }

    @Override
    @Transactional
    public AuctionStateResponse reAuctionLot(UUID leagueId, UUID lotId, UUID userId) {
        synchronized (AUCTION_LOCK) {
            Auction auction = getOrCreateAuction(leagueId);
            AuctionLot lot = auctionLotRepository.findById(lotId)
                    .orElseThrow(() -> new ResourceNotFoundException("Lot not found"));

            if (lot.getStatus() != LotStatus.UNSOLD && lot.getStatus() != LotStatus.SOLD) {
                throw new BadRequestException("Only sold or unsold player lots can be re-auctioned!");
            }

            if (auction.getCurrentLotId() != null && !auction.getCurrentLotId().equals(lot.getId())) {
                Optional<AuctionLot> activeLotOpt = auctionLotRepository.findById(auction.getCurrentLotId());
                if (activeLotOpt.isPresent() && activeLotOpt.get().getStatus() == LotStatus.IN_AUCTION) {
                    throw new BadRequestException(
                            "Another player is currently on the auction block! Finish that lot before re-auctioning.");
                }
            }

            String broadcastMessage = "Re-auctioning " + lot.getPlayer().getFullName() + "!";

            if (lot.getStatus() == LotStatus.SOLD) {
                Optional<PlayerPurchase> purchaseOpt = playerPurchaseRepository
                        .findByLeagueIdAndPlayerId(leagueId, lot.getPlayer().getId());

                if (purchaseOpt.isPresent()) {
                    PlayerPurchase purchase = purchaseOpt.get();
                    Franchise buyer = purchase.getFranchise();
                    BigDecimal refundAmount = purchase.getPurchasePriceCr();

                    buyer.setRemainingPurseCr(buyer.getRemainingPurseCr().add(refundAmount));
                    franchiseRepository.save(buyer);
                    playerPurchaseRepository.delete(purchase);

                    broadcastMessage = "Re-auctioning " + lot.getPlayer().getFullName()
                            + "! ₹" + refundAmount + " Cr refunded to " + buyer.getName()
                            + " (" + buyer.getShortCode() + ").";
                    log.info(broadcastMessage);
                } else if (lot.getWinningFranchise() != null) {
                    Franchise buyer = lot.getWinningFranchise();
                    BigDecimal refundAmount = lot.getCurrentBidCr();

                    buyer.setRemainingPurseCr(buyer.getRemainingPurseCr().add(refundAmount));
                    franchiseRepository.save(buyer);

                    broadcastMessage = "Re-auctioning " + lot.getPlayer().getFullName()
                            + "! ₹" + refundAmount + " Cr refunded to " + buyer.getName()
                            + " (" + buyer.getShortCode() + ").";
                    log.info(broadcastMessage);
                }
            }

            nextAutoNominateAtByAuction.remove(auction.getId());
            activeBiddersByLot.remove(lot.getId());
            optedOutByLot.remove(lot.getId());

            lot.setStatus(LotStatus.IN_AUCTION);
            lot.setCurrentBidCr(lot.getStartingPriceCr());
            lot.setWinningFranchise(null);
            lot.setTimerExpiresAt(Instant.now().plusSeconds(auction.getTimerSeconds()));
            auctionLotRepository.save(lot);

            auction.setCurrentLotId(lot.getId());
            auction.setStatus(AuctionStatus.IN_PROGRESS);
            auctionRepository.save(auction);

            AuctionStateResponse state = buildAuctionStateResponse(auction);
            broadcastAuctionUpdate(leagueId, "PLAYER_NOMINATED", broadcastMessage, state);
            return state;
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<AuctionHistoryItemResponse> getAuctionHistory(UUID leagueId) {
        Auction auction = auctionRepository.findByLeagueId(leagueId)
                .orElseThrow(() -> new ResourceNotFoundException("Auction not found"));

        List<AuctionLot> lots = auctionLotRepository.findByAuctionIdOrderByLotNumberAsc(auction.getId());

        return lots.stream()
                .filter(l -> l.getStatus() == LotStatus.SOLD || l.getStatus() == LotStatus.UNSOLD)
                .map(l -> AuctionHistoryItemResponse.builder()
                        .lotId(l.getId())
                        .lotNumber(l.getLotNumber())
                        .player(toPlayerResponse(l.getPlayer()))
                        .status(l.getStatus())
                        .finalPriceCr(l.getStatus() == LotStatus.SOLD ? l.getCurrentBidCr() : BigDecimal.ZERO)
                        .winningFranchiseId(l.getWinningFranchise() != null ? l.getWinningFranchise().getId() : null)
                        .winningFranchiseName(
                                l.getWinningFranchise() != null ? l.getWinningFranchise().getName() : null)
                        .winningFranchiseShortCode(
                                l.getWinningFranchise() != null ? l.getWinningFranchise().getShortCode() : null)
                        .winningOwnerName(
                                l.getWinningFranchise() != null ? l.getWinningFranchise().getUser().getFullName()
                                        : null)
                        .completedAt(l.getUpdatedAt())
                        .build())
                .collect(Collectors.toList());
    }

    @Scheduled(fixedRate = 1000)
    @Override
    @Transactional
    public void processTimerTick() {
        List<Auction> activeAuctions = auctionRepository.findAll().stream()
                .filter(a -> a.getStatus() == AuctionStatus.IN_PROGRESS)
                .toList();

        for (Auction auction : activeAuctions) {
            synchronized (AUCTION_LOCK) {
                Instant now = Instant.now();

                if (auction.getCurrentLotId() != null) {
                    Optional<AuctionLot> lotOpt = auctionLotRepository.findById(auction.getCurrentLotId());
                    if (lotOpt.isEmpty() || lotOpt.get().getStatus() != LotStatus.IN_AUCTION) {
                        continue;
                    }

                    AuctionLot lot = lotOpt.get();
                    if (lot.getTimerExpiresAt() != null && now.isAfter(lot.getTimerExpiresAt())) {
                        // Timer expired: Settle lot (schedules next player within 5s)
                        settleLot(auction, lot);
                    } else if (lot.getTimerExpiresAt() != null) {
                        // Send lightweight countdown tick
                        long secondsRemaining = Math.max(0, Duration.between(now, lot.getTimerExpiresAt()).getSeconds());
                        broadcastTimerTick(auction.getLeague().getId(), (int) secondsRemaining);
                    }
                } else {
                    Instant autoNextAt = nextAutoNominateAtByAuction.get(auction.getId());
                    if (autoNextAt != null) {
                        if (!now.isBefore(autoNextAt)) {
                            nextAutoNominateAtByAuction.remove(auction.getId());
                            try {
                                nominateNextAvailablePlayer(auction.getLeague().getId(), null);
                            } catch (BadRequestException ex) {
                                log.info("Auction {} pool exhausted; stopping auto-nominate", auction.getId());
                            }
                        } else {
                            long secondsLeft = Math.max(1, Duration.between(now, autoNextAt).getSeconds() + 1);
                            Map<String, Object> tick = Map.of(
                                    "eventType", "AUTO_NEXT_TICK",
                                    "secondsRemaining", (int) secondsLeft);
                            messagingTemplate.convertAndSend(
                                    "/topic/league/" + auction.getLeague().getId() + "/auction/tick", tick);
                        }
                    }
                }
            }
        }
    }

    private void settleLot(Auction auction, AuctionLot lot) {
        UUID leagueId = auction.getLeague().getId();
        activeBiddersByLot.remove(lot.getId());
        optedOutByLot.remove(lot.getId());

        if (lot.getWinningFranchise() != null) {
            // Player SOLD!
            lot.setStatus(LotStatus.SOLD);
            auctionLotRepository.save(lot);

            Franchise buyer = lot.getWinningFranchise();
            buyer.setRemainingPurseCr(buyer.getRemainingPurseCr().subtract(lot.getCurrentBidCr()));
            franchiseRepository.save(buyer);

            // Record player purchase
            PlayerPurchase purchase = PlayerPurchase.builder()
                    .league(auction.getLeague())
                    .franchise(buyer)
                    .player(lot.getPlayer())
                    .purchasePriceCr(lot.getCurrentBidCr())
                    .build();
            playerPurchaseRepository.save(purchase);

            auction.setCurrentLotId(null);
            auctionRepository.save(auction);

            String message = "SOLD! " + lot.getPlayer().getFullName() + " bought by " + buyer.getName() + " for ₹"
                    + lot.getCurrentBidCr() + " Cr!";
            log.info(message);

            if (completeAuctionIfAllFranchisesFull(auction)) {
                AuctionStateResponse completedState = buildAuctionStateResponse(auction);
                broadcastAuctionUpdate(leagueId, "PLAYER_SOLD", message, completedState);
                return;
            }

            nextAutoNominateAtByAuction.put(auction.getId(), Instant.now().plusSeconds(AUTO_NEXT_DELAY_SECONDS));

            AuctionStateResponse state = buildAuctionStateResponse(auction);
            broadcastAuctionUpdate(leagueId, "PLAYER_SOLD", message, state);
        } else {
            // Player UNSOLD!
            lot.setStatus(LotStatus.UNSOLD);
            auctionLotRepository.save(lot);

            auction.setCurrentLotId(null);
            auctionRepository.save(auction);
            nextAutoNominateAtByAuction.put(auction.getId(), Instant.now().plusSeconds(AUTO_NEXT_DELAY_SECONDS));

            AuctionStateResponse state = buildAuctionStateResponse(auction);
            String message = lot.getPlayer().getFullName() + " went UNSOLD.";
            broadcastAuctionUpdate(leagueId, "PLAYER_UNSOLD", message, state);
            log.info(message);
        }
    }

    private boolean completeAuctionIfAllFranchisesFull(Auction auction) {
        League league = auction.getLeague();
        if (league == null) return false;
        UUID leagueId = league.getId();
        int maxSquadSize = league.getMaxSquadSize() != null ? league.getMaxSquadSize() : 25;

        List<Franchise> franchises = franchiseRepository.findByLeagueIdOrderByCreatedAtAsc(leagueId);
        if (franchises.isEmpty()) return false;

        boolean allFull = franchises.stream()
                .allMatch(f -> playerPurchaseRepository.countByFranchiseId(f.getId()) >= maxSquadSize);

        if (!allFull) return false;

        nextAutoNominateAtByAuction.remove(auction.getId());
        auction.setStatus(AuctionStatus.COMPLETED);
        auction.setCurrentLotId(null);
        auctionRepository.save(auction);

        String message = "Auction completed! All franchises have reached their quota of " + maxSquadSize + " players each.";
        log.info(message);
        broadcastAuctionUpdate(leagueId, "AUCTION_COMPLETED", message, buildAuctionStateResponse(auction));
        return true;
    }

    private BigDecimal calculateMinimumIncrement(BigDecimal currentBid) {
        if (currentBid.compareTo(new BigDecimal("2.00")) < 0) {
            return new BigDecimal("0.10");
        } else if (currentBid.compareTo(new BigDecimal("5.00")) < 0) {
            return new BigDecimal("0.20");
        } else {
            return new BigDecimal("0.50");
        }
    }

    private Auction getOrCreateAuction(UUID leagueId) {
        return auctionRepository.findByLeagueId(leagueId).orElseGet(() -> {
            League league = leagueRepository.findById(leagueId)
                    .orElseThrow(() -> new ResourceNotFoundException("League not found"));

            Auction newAuction = Auction.builder()
                    .league(league)
                    .status(AuctionStatus.NOT_STARTED)
                    .timerSeconds(league.getAuctionTimerSeconds() != null ? league.getAuctionTimerSeconds() : 20)
                    .build();
            Auction savedAuction = auctionRepository.save(newAuction);
            initializeShuffledPool(savedAuction, league);
            return savedAuction;
        });
    }

    private void initializeShuffledPool(Auction auction, League league) {
        List<Player> activePlayers = new ArrayList<>(playerRepository.findByIsActiveTrue());
        if (activePlayers.isEmpty()) {
            return;
        }
        Collections.shuffle(activePlayers);

        Integer requestedCount = league.getAuctionPlayerCount();
        List<Player> poolPlayers;
        if (requestedCount != null && requestedCount > 0 && requestedCount < activePlayers.size()) {
            poolPlayers = activePlayers.subList(0, requestedCount);
            List<AuctionSelectedPlayer> selections = poolPlayers.stream()
                    .map(p -> AuctionSelectedPlayer.builder()
                            .auction(auction)
                            .player(p)
                            .build())
                    .toList();
            auctionSelectedPlayerRepository.saveAll(selections);
            log.info("Initialized shuffled auction pool of {} players (out of {}) for league {}",
                    poolPlayers.size(), activePlayers.size(), league.getId());
        } else {
            poolPlayers = activePlayers;
            log.info("Initialized shuffled full auction pool of {} players for league {}",
                    poolPlayers.size(), league.getId());
        }

        shuffledOrderByAuction.put(auction.getId(), poolPlayers.stream().map(Player::getId).toList());
    }

    private void shuffleAuctionPoolOrder(Auction auction) {
        List<AuctionSelectedPlayer> selectedPlayers = auctionSelectedPlayerRepository.findByAuctionId(auction.getId());
        List<UUID> playerIds = selectedPlayers.isEmpty()
                ? new ArrayList<>(playerRepository.findByIsActiveTrue().stream().map(Player::getId).toList())
                : new ArrayList<>(selectedPlayers.stream().map(sp -> sp.getPlayer().getId()).toList());
        Collections.shuffle(playerIds);
        shuffledOrderByAuction.put(auction.getId(), playerIds);
        log.info("Shuffled {} players for auction {}", playerIds.size(), auction.getId());
    }

    private AuctionStateResponse buildAuctionStateResponse(Auction auction) {
        UUID leagueId = auction.getLeague().getId();
        List<Franchise> franchises = franchiseRepository.findByLeagueIdOrderByCreatedAtAsc(leagueId);

        List<FranchiseResponse> franchiseResponses = franchises.stream().map(f -> {
            long totalPurchased = playerPurchaseRepository.countByFranchiseId(f.getId());
            return FranchiseResponse.builder()
                    .id(f.getId())
                    .leagueId(leagueId)
                    .userId(f.getUser().getId())
                    .ownerName(f.getUser().getFullName())
                    .ownerUsername(f.getUser().getUsername())
                    .ownerAvatarUrl(f.getUser().getAvatarUrl())
                    .name(f.getName())
                    .shortCode(f.getShortCode())
                    .logoUrl(f.getLogoUrl())
                    .totalBudgetCr(f.getTotalBudgetCr())
                    .remainingPurseCr(f.getRemainingPurseCr())
                    .totalPlayersPurchased((int) totalPurchased)
                    .build();
        }).collect(Collectors.toList());

        AuctionStateResponse.CurrentLotDTO currentLotDTO = null;
        List<AuctionStateResponse.BidDTO> recentBids = new ArrayList<>();

        if (auction.getCurrentLotId() != null) {
            Optional<AuctionLot> lotOpt = auctionLotRepository.findById(auction.getCurrentLotId());
            if (lotOpt.isPresent()) {
                AuctionLot lot = lotOpt.get();
                BigDecimal minIncrement = calculateMinimumIncrement(lot.getCurrentBidCr());
                BigDecimal nextMinBid = lot.getWinningFranchise() != null ? lot.getCurrentBidCr().add(minIncrement)
                        : lot.getStartingPriceCr();

                currentLotDTO = AuctionStateResponse.CurrentLotDTO.builder()
                        .lotId(lot.getId())
                        .lotNumber(lot.getLotNumber())
                        .player(toPlayerResponse(lot.getPlayer()))
                        .startingPriceCr(lot.getStartingPriceCr())
                        .currentBidCr(lot.getCurrentBidCr())
                        .nextMinimumBidCr(nextMinBid)
                        .winningFranchiseId(
                                lot.getWinningFranchise() != null ? lot.getWinningFranchise().getId() : null)
                        .winningFranchiseName(
                                lot.getWinningFranchise() != null ? lot.getWinningFranchise().getName() : null)
                        .winningFranchiseShortCode(
                                lot.getWinningFranchise() != null ? lot.getWinningFranchise().getShortCode() : null)
                        .winningOwnerName(
                                lot.getWinningFranchise() != null ? lot.getWinningFranchise().getUser().getFullName()
                                        : null)
                        .status(lot.getStatus())
                        .timerExpiresAt(lot.getTimerExpiresAt())
                        .activeBidderFranchiseIds(
                                new ArrayList<>(activeBiddersByLot.getOrDefault(lot.getId(), new LinkedHashSet<>())))
                        .optedOutFranchiseIds(
                                new ArrayList<>(optedOutByLot.getOrDefault(lot.getId(), Collections.emptySet())))
                        .maxActiveBidders(MAX_ACTIVE_BIDDERS)
                        .build();

                List<AuctionBid> bids = auctionBidRepository.findByAuctionLotIdOrderByPlacedAtDesc(lot.getId());
                recentBids = bids.stream().limit(10).map(b -> AuctionStateResponse.BidDTO.builder()
                        .bidId(b.getId())
                        .franchiseId(b.getFranchise().getId())
                        .franchiseName(b.getFranchise().getName())
                        .franchiseShortCode(b.getFranchise().getShortCode())
                        .ownerName(b.getFranchise().getUser().getFullName())
                        .amountCr(b.getBidAmountCr())
                        .placedAt(b.getPlacedAt())
                        .build()).collect(Collectors.toList());
            }
        }

        int secondsRemaining = 0;
        if (currentLotDTO != null && currentLotDTO.getTimerExpiresAt() != null) {
            secondsRemaining = Math.max(0,
                    (int) Duration.between(Instant.now(), currentLotDTO.getTimerExpiresAt()).getSeconds());
        }

        Integer autoNextSecondsRemaining = null;
        if (currentLotDTO == null && auction.getStatus() == AuctionStatus.IN_PROGRESS) {
            Instant autoNextAt = nextAutoNominateAtByAuction.get(auction.getId());
            if (autoNextAt != null) {
                long diff = Duration.between(Instant.now(), autoNextAt).getSeconds();
                autoNextSecondsRemaining = Math.max(0, (int) (diff + 1));
            }
        }

        long totalLots = auctionLotRepository.countByAuctionId(auction.getId());
        long soldLots = auctionLotRepository.countByAuctionIdAndStatus(auction.getId(), LotStatus.SOLD);
        long unsoldLots = auctionLotRepository.countByAuctionIdAndStatus(auction.getId(), LotStatus.UNSOLD);

        return AuctionStateResponse.builder()
                .auctionId(auction.getId())
                .leagueId(leagueId)
                .status(auction.getStatus())
                .timerSecondsRemaining(secondsRemaining)
                .autoNextSecondsRemaining(autoNextSecondsRemaining)
                .totalLots(totalLots)
                .soldLots(soldLots)
                .unsoldLots(unsoldLots)
                .currentLot(currentLotDTO)
                .recentBids(recentBids)
                .franchises(franchiseResponses)
                .build();
    }

    @Override
    @Transactional
    public void deleteAuction(UUID leagueId, UUID userId) {
        synchronized (AUCTION_LOCK) {
            League league = leagueRepository.findById(leagueId)
                    .orElseThrow(() -> new ResourceNotFoundException("League not found: " + leagueId));

            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new ResourceNotFoundException("User not found"));

            boolean isCreator = league.getCreatedBy() != null && league.getCreatedBy().getId().equals(userId);
            boolean isSuperAdmin = "ROLE_SUPER_ADMIN".equals(user.getRole());

            if (!isCreator && !isSuperAdmin) {
                throw new BadRequestException("Only the auction creator or Super Admin can delete this auction.");
            }

            Auction auction = auctionRepository.findByLeagueId(leagueId)
                    .orElseThrow(() -> new ResourceNotFoundException("Auction not found for league: " + leagueId));

            UUID auctionId = auction.getId();
            String name = auction.getName();

            auction.setCurrentLotId(null);
            auctionRepository.saveAndFlush(auction);

            auctionSelectedPlayerRepository.deleteByAuctionId(auctionId);
            auctionSelectedPlayerRepository.flush();
            shuffledOrderByAuction.remove(auctionId);
            nextAutoNominateAtByAuction.remove(auctionId);

            auctionRepository.delete(auction);
            auctionRepository.flush();

            log.info("User {} permanently deleted auction '{}' ({}) for league {}", user.getUsername(), name, auctionId, leagueId);
            broadcastAuctionUpdate(leagueId, "AUCTION_DELETED", "Auction permanently deleted by " + user.getUsername(), null);
        }
    }

    private void broadcastAuctionUpdate(UUID leagueId, String eventType, String message, AuctionStateResponse state) {
        AuctionWebSocketMessage payload = AuctionWebSocketMessage.builder()
                .eventType(eventType)
                .message(message)
                .state(state)
                .timestamp(Instant.now())
                .build();
        messagingTemplate.convertAndSend("/topic/league/" + leagueId + "/auction", payload);
    }

    private void broadcastTimerTick(UUID leagueId, int secondsRemaining) {
        Map<String, Object> tick = Map.of(
                "eventType", "TIMER_TICK",
                "secondsRemaining", secondsRemaining);
        messagingTemplate.convertAndSend("/topic/league/" + leagueId + "/auction/tick", tick);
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
