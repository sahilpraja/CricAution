package com.dpl.service.impl;

import com.dpl.dto.auction.AuctionStateResponse;
import com.dpl.dto.auction.PlaceBidRequest;
import com.dpl.entity.*;
import com.dpl.enums.AuctionStatus;
import com.dpl.enums.LotStatus;
import com.dpl.enums.PlayerRole;
import com.dpl.exception.BadRequestException;
import com.dpl.repository.*;
import org.junit.jupiter.api.BeforeEach;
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
class AuctionServiceImplBiddingRulesTest {

    @Mock
    private AuctionRepository auctionRepository;
    @Mock
    private AuctionLotRepository auctionLotRepository;
    @Mock
    private AuctionBidRepository auctionBidRepository;
    @Mock
    private PlayerPurchaseRepository playerPurchaseRepository;
    @Mock
    private LeagueRepository leagueRepository;
    @Mock
    private FranchiseRepository franchiseRepository;
    @Mock
    private PlayerRepository playerRepository;
    @Mock
    private AuctionSelectedPlayerRepository auctionSelectedPlayerRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private SimpMessagingTemplate messagingTemplate;

    @InjectMocks
    private AuctionServiceImpl auctionService;

    private UUID leagueId;
    private UUID lotId;
    private League league;
    private Auction auction;
    private AuctionLot lot;
    private Franchise f1, f2, f3;
    private User u1, u2, u3;

    @BeforeEach
    void setUp() {
        leagueId = UUID.randomUUID();
        lotId = UUID.randomUUID();

        league = League.builder()
                .id(leagueId)
                .name("Test League")
                .minSquadSize(1)
                .auctionTimerSeconds(20)
                .build();

        auction = Auction.builder()
                .id(UUID.randomUUID())
                .league(league)
                .status(AuctionStatus.IN_PROGRESS)
                .timerSeconds(20)
                .currentLotId(lotId)
                .build();

        Player player = Player.builder()
                .id(UUID.randomUUID())
                .fullName("Virat Kohli")
                .country("India")
                .playerRole(PlayerRole.BATTER)
                .basePriceCr(new BigDecimal("2.00"))
                .isOverseas(false)
                .isActive(true)
                .build();

        lot = AuctionLot.builder()
                .id(lotId)
                .auction(auction)
                .player(player)
                .lotNumber(1)
                .status(LotStatus.IN_AUCTION)
                .startingPriceCr(new BigDecimal("2.00"))
                .currentBidCr(new BigDecimal("2.00"))
                .timerExpiresAt(Instant.now().plusSeconds(20))
                .build();

        u1 = User.builder().id(UUID.randomUUID()).fullName("Owner 1").username("u1").build();
        u2 = User.builder().id(UUID.randomUUID()).fullName("Owner 2").username("u2").build();
        u3 = User.builder().id(UUID.randomUUID()).fullName("Owner 3").username("u3").build();

        f1 = Franchise.builder().id(UUID.randomUUID()).league(league).user(u1).name("Team 1").shortCode("T1")
                .totalBudgetCr(new BigDecimal("100.00")).remainingPurseCr(new BigDecimal("100.00")).build();
        f2 = Franchise.builder().id(UUID.randomUUID()).league(league).user(u2).name("Team 2").shortCode("T2")
                .totalBudgetCr(new BigDecimal("100.00")).remainingPurseCr(new BigDecimal("100.00")).build();
        f3 = Franchise.builder().id(UUID.randomUUID()).league(league).user(u3).name("Team 3").shortCode("T3")
                .totalBudgetCr(new BigDecimal("100.00")).remainingPurseCr(new BigDecimal("100.00")).build();

        lenient().when(auctionRepository.findByLeagueId(leagueId)).thenReturn(Optional.of(auction));
        lenient().when(auctionLotRepository.findById(lotId)).thenReturn(Optional.of(lot));
        lenient().when(franchiseRepository.findByLeagueIdAndUserId(leagueId, u1.getId())).thenReturn(Optional.of(f1));
        lenient().when(franchiseRepository.findByLeagueIdAndUserId(leagueId, u2.getId())).thenReturn(Optional.of(f2));
        lenient().when(franchiseRepository.findByLeagueIdAndUserId(leagueId, u3.getId())).thenReturn(Optional.of(f3));
        lenient().when(franchiseRepository.findByLeagueIdOrderByCreatedAtAsc(leagueId)).thenReturn(List.of(f1, f2, f3));
        lenient().when(playerPurchaseRepository.countByFranchiseId(any())).thenReturn(0L);
        lenient().when(auctionBidRepository.findByAuctionLotIdOrderByPlacedAtDesc(lotId)).thenReturn(List.of());
    }

    @Test
    void thirdBidderBlockedUntilActiveBidderDropsOut() {
        // Bidder 1 opens at 2.00
        auctionService.placeBid(leagueId, new PlaceBidRequest(lotId, new BigDecimal("2.00")), u1.getId());
        // Bidder 2 raises to 2.20
        auctionService.placeBid(leagueId, new PlaceBidRequest(lotId, new BigDecimal("2.20")), u2.getId());

        // Bidder 3 should be blocked because 2 active bidders are locked in
        BadRequestException blocked = assertThrows(BadRequestException.class, () ->
                auctionService.placeBid(leagueId, new PlaceBidRequest(lotId, new BigDecimal("2.40")), u3.getId()));
        assertTrue(blocked.getMessage().contains("Only 2 franchises can bid at a time"));

        // Bidder 1 (not highest bidder) drops out
        AuctionStateResponse afterOptOut = auctionService.optOutLot(leagueId, lotId, u1.getId());
        assertEquals(List.of(f2.getId()), afterOptOut.getCurrentLot().getActiveBidderFranchiseIds());
        assertEquals(List.of(f1.getId()), afterOptOut.getCurrentLot().getOptedOutFranchiseIds());
        assertEquals(2, afterOptOut.getCurrentLot().getMaxActiveBidders());

        // Bidder 3 can now step in and bid
        AuctionStateResponse state3 = auctionService.placeBid(leagueId, new PlaceBidRequest(lotId, new BigDecimal("2.40")), u3.getId());
        assertTrue(state3.getCurrentLot().getActiveBidderFranchiseIds().contains(f2.getId()));
        assertTrue(state3.getCurrentLot().getActiveBidderFranchiseIds().contains(f3.getId()));
        assertEquals(2, state3.getCurrentLot().getActiveBidderFranchiseIds().size());
    }

    @Test
    void optedOutBidderCanReEnterWhenSlotIsOpen() {
        auctionService.optOutLot(leagueId, lotId, u1.getId());

        // No other franchise has filled the slots yet, so u1 can re-enter by placing a bid
        AuctionStateResponse state = auctionService.placeBid(leagueId, new PlaceBidRequest(lotId, new BigDecimal("2.00")), u1.getId());
        assertTrue(state.getCurrentLot().getActiveBidderFranchiseIds().contains(f1.getId()));
        assertFalse(state.getCurrentLot().getOptedOutFranchiseIds().contains(f1.getId()));
    }

    @Test
    void optedOutBidderBlockedWhenTwoOtherFranchisesAreBidding() {
        // f1 opens, f2 raises, then f1 drops out
        auctionService.placeBid(leagueId, new PlaceBidRequest(lotId, new BigDecimal("2.00")), u1.getId());
        auctionService.placeBid(leagueId, new PlaceBidRequest(lotId, new BigDecimal("2.20")), u2.getId());
        auctionService.optOutLot(leagueId, lotId, u1.getId());

        // f3 steps in to fill the open slot -> now f2 and f3 are actively bidding
        auctionService.placeBid(leagueId, new PlaceBidRequest(lotId, new BigDecimal("2.40")), u3.getId());

        // f1 should be blocked from re-entering while both slots are filled
        BadRequestException ex = assertThrows(BadRequestException.class, () ->
                auctionService.placeBid(leagueId, new PlaceBidRequest(lotId, new BigDecimal("2.60")), u1.getId()));
        assertTrue(ex.getMessage().contains("2 other franchises are currently bidding"));
    }

    @Test
    void highestBidderCannotDropOut() {
        auctionService.placeBid(leagueId, new PlaceBidRequest(lotId, new BigDecimal("2.00")), u1.getId());

        BadRequestException ex = assertThrows(BadRequestException.class, () ->
                auctionService.optOutLot(leagueId, lotId, u1.getId()));
        assertTrue(ex.getMessage().contains("highest bid"));
    }
}
