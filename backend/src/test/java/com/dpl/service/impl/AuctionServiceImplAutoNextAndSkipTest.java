package com.dpl.service.impl;

import com.dpl.dto.auction.AuctionStateResponse;
import com.dpl.entity.*;
import com.dpl.enums.AuctionStatus;
import com.dpl.enums.LotStatus;
import com.dpl.enums.PlayerRole;
import com.dpl.repository.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuctionServiceImplAutoNextAndSkipTest {

    @Mock private AuctionRepository auctionRepository;
    @Mock private AuctionLotRepository auctionLotRepository;
    @Mock private AuctionBidRepository auctionBidRepository;
    @Mock private PlayerPurchaseRepository playerPurchaseRepository;
    @Mock private LeagueRepository leagueRepository;
    @Mock private FranchiseRepository franchiseRepository;
    @Mock private PlayerRepository playerRepository;
    @Mock private AuctionSelectedPlayerRepository auctionSelectedPlayerRepository;
    @Mock private UserRepository userRepository;
    @Mock private SimpMessagingTemplate messagingTemplate;

    @InjectMocks
    private AuctionServiceImpl auctionService;

    @Test
    void settlingLotSchedulesAutoNextWithinFiveSeconds() {
        UUID leagueId = UUID.randomUUID();
        UUID lotId = UUID.randomUUID();

        League league = League.builder().id(leagueId).name("Test League").auctionTimerSeconds(20).build();
        Auction auction = Auction.builder()
                .id(UUID.randomUUID())
                .league(league)
                .status(AuctionStatus.IN_PROGRESS)
                .timerSeconds(20)
                .currentLotId(lotId)
                .build();

        Player player = Player.builder()
                .id(UUID.randomUUID())
                .fullName("Player One")
                .country("India")
                .playerRole(PlayerRole.BATTER)
                .basePriceCr(new BigDecimal("1.00"))
                .isOverseas(false)
                .isActive(true)
                .build();

        AuctionLot expiredLot = AuctionLot.builder()
                .id(lotId)
                .auction(auction)
                .player(player)
                .lotNumber(1)
                .status(LotStatus.IN_AUCTION)
                .startingPriceCr(new BigDecimal("1.00"))
                .currentBidCr(new BigDecimal("1.00"))
                .timerExpiresAt(Instant.now().minusSeconds(1))
                .build();

        when(auctionRepository.findAll()).thenReturn(List.of(auction));
        when(auctionRepository.findByLeagueId(leagueId)).thenReturn(Optional.of(auction));
        when(auctionLotRepository.findById(lotId)).thenReturn(Optional.of(expiredLot));
        when(franchiseRepository.findByLeagueIdOrderByCreatedAtAsc(leagueId)).thenReturn(List.of());

        auctionService.processTimerTick();

        assertEquals(LotStatus.UNSOLD, expiredLot.getStatus());
        assertNull(auction.getCurrentLotId());

        AuctionStateResponse state = auctionService.getAuctionState(leagueId);
        assertNotNull(state.getAutoNextSecondsRemaining());
        assertTrue(state.getAutoNextSecondsRemaining() >= 1 && state.getAutoNextSecondsRemaining() <= 5,
                "Expected auto-next countdown within 1..5s but got " + state.getAutoNextSecondsRemaining());
    }

    @Test
    void skippingLotMarksUnsoldAndNominatesNextPlayer() {
        UUID leagueId = UUID.randomUUID();
        UUID lotId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();

        League league = League.builder().id(leagueId).name("Test League").auctionTimerSeconds(20).build();
        Auction auction = Auction.builder()
                .id(UUID.randomUUID())
                .league(league)
                .status(AuctionStatus.IN_PROGRESS)
                .timerSeconds(20)
                .currentLotId(lotId)
                .build();

        Player p1 = Player.builder().id(UUID.randomUUID()).fullName("Skip Me").country("India")
                .playerRole(PlayerRole.BATTER).basePriceCr(new BigDecimal("1.00")).isOverseas(false).isActive(true).build();
        Player p2 = Player.builder().id(UUID.randomUUID()).fullName("Next Player").country("India")
                .playerRole(PlayerRole.BOWLER).basePriceCr(new BigDecimal("2.00")).isOverseas(false).isActive(true).build();

        AuctionLot lot1 = AuctionLot.builder()
                .id(lotId).auction(auction).player(p1).lotNumber(1).status(LotStatus.IN_AUCTION)
                .startingPriceCr(new BigDecimal("1.00")).currentBidCr(new BigDecimal("1.00")).build();

        java.util.Map<UUID, AuctionLot> lotStore = new java.util.HashMap<>();
        lotStore.put(lotId, lot1);

        when(auctionRepository.findByLeagueId(leagueId)).thenReturn(Optional.of(auction));
        when(auctionLotRepository.findById(any(UUID.class))).thenAnswer(inv -> Optional.ofNullable(lotStore.get(inv.getArgument(0))));
        when(playerPurchaseRepository.findByLeagueIdOrderByPurchasedAtDesc(leagueId)).thenReturn(List.of());
        when(auctionLotRepository.findByAuctionIdOrderByLotNumberAsc(auction.getId())).thenReturn(List.of(lot1));
        when(auctionSelectedPlayerRepository.findByAuctionId(auction.getId())).thenReturn(List.of());
        when(playerRepository.findByIsActiveTrue()).thenReturn(List.of(p1, p2));
        when(playerRepository.findById(p2.getId())).thenReturn(Optional.of(p2));
        when(playerPurchaseRepository.existsByLeagueIdAndPlayerId(leagueId, p2.getId())).thenReturn(false);
        when(auctionSelectedPlayerRepository.countByAuctionId(auction.getId())).thenReturn(0L);
        when(auctionLotRepository.countByAuctionId(auction.getId())).thenReturn(1L);
        when(auctionLotRepository.save(any(AuctionLot.class))).thenAnswer(inv -> {
            AuctionLot saved = inv.getArgument(0);
            if (saved.getId() == null) saved.setId(UUID.randomUUID());
            lotStore.put(saved.getId(), saved);
            return saved;
        });
        when(franchiseRepository.findByLeagueIdOrderByCreatedAtAsc(leagueId)).thenReturn(List.of());

        AuctionStateResponse response = auctionService.skipLot(leagueId, lotId, userId);

        assertEquals(LotStatus.UNSOLD, lot1.getStatus());
        assertNotNull(response.getCurrentLot());
        assertEquals(p2.getId(), response.getCurrentLot().getPlayer().getId());
    }

    @Test
    void auctionCompletesAutomaticallyWhenAllFranchisesReachQuota() {
        UUID leagueId = UUID.randomUUID();
        UUID lotId = UUID.randomUUID();

        League league = League.builder().id(leagueId).name("Full League").maxSquadSize(25).auctionTimerSeconds(20).build();
        Auction auction = Auction.builder()
                .id(UUID.randomUUID())
                .league(league)
                .status(AuctionStatus.IN_PROGRESS)
                .timerSeconds(20)
                .currentLotId(lotId)
                .build();

        User u1 = User.builder().id(UUID.randomUUID()).fullName("O1").username("o1").build();
        Franchise f1 = Franchise.builder().id(UUID.randomUUID()).league(league).user(u1)
                .name("Team 1").shortCode("T1").remainingPurseCr(new BigDecimal("10.00")).build();
        Player p1 = Player.builder().id(UUID.randomUUID()).fullName("Final Pick").country("India")
                .playerRole(PlayerRole.BATTER).basePriceCr(new BigDecimal("2.00")).isOverseas(false).isActive(true).build();

        AuctionLot expiredLot = AuctionLot.builder()
                .id(lotId)
                .auction(auction)
                .player(p1)
                .lotNumber(25)
                .status(LotStatus.IN_AUCTION)
                .startingPriceCr(new BigDecimal("2.00"))
                .currentBidCr(new BigDecimal("2.00"))
                .winningFranchise(f1)
                .timerExpiresAt(Instant.now().minusSeconds(1))
                .build();

        when(auctionRepository.findAll()).thenReturn(List.of(auction));
        when(auctionLotRepository.findById(lotId)).thenReturn(Optional.of(expiredLot));
        when(franchiseRepository.findByLeagueIdOrderByCreatedAtAsc(leagueId)).thenReturn(List.of(f1));
        when(playerPurchaseRepository.countByFranchiseId(f1.getId())).thenReturn(25L);

        auctionService.processTimerTick();

        assertEquals(LotStatus.SOLD, expiredLot.getStatus());
        assertEquals(AuctionStatus.COMPLETED, auction.getStatus());
        assertNull(auction.getCurrentLotId());
    }
}
