package com.dpl.service.impl;

import com.dpl.dto.auction.AuctionStateResponse;
import com.dpl.entity.*;
import com.dpl.enums.AuctionStatus;
import com.dpl.enums.LotStatus;
import com.dpl.enums.PlayerRole;
import com.dpl.exception.BadRequestException;
import com.dpl.repository.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuctionServiceImplReAuctionTest {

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
    void reAuctioningSoldPlayerRefundsPurseAndResetsLot() {
        UUID leagueId = UUID.randomUUID();
        UUID lotId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();

        League league = League.builder().id(leagueId).name("Test League").auctionTimerSeconds(20).build();
        Auction auction = Auction.builder()
                .id(UUID.randomUUID())
                .league(league)
                .status(AuctionStatus.IN_PROGRESS)
                .timerSeconds(20)
                .currentLotId(null)
                .build();

        User owner = User.builder().id(userId).fullName("Owner").username("owner").build();
        Franchise buyer = Franchise.builder()
                .id(UUID.randomUUID())
                .league(league)
                .user(owner)
                .name("Mumbai Masters")
                .shortCode("MM")
                .totalBudgetCr(new BigDecimal("100.00"))
                .remainingPurseCr(new BigDecimal("88.00"))
                .build();

        Player player = Player.builder()
                .id(UUID.randomUUID())
                .fullName("Jasprit Bumrah")
                .country("India")
                .playerRole(PlayerRole.BOWLER)
                .basePriceCr(new BigDecimal("2.00"))
                .isOverseas(false)
                .isActive(true)
                .build();

        AuctionLot soldLot = AuctionLot.builder()
                .id(lotId)
                .auction(auction)
                .player(player)
                .lotNumber(1)
                .status(LotStatus.SOLD)
                .startingPriceCr(new BigDecimal("2.00"))
                .currentBidCr(new BigDecimal("12.00"))
                .winningFranchise(buyer)
                .build();

        PlayerPurchase purchase = PlayerPurchase.builder()
                .id(UUID.randomUUID())
                .league(league)
                .franchise(buyer)
                .player(player)
                .purchasePriceCr(new BigDecimal("12.00"))
                .build();

        when(auctionRepository.findByLeagueId(leagueId)).thenReturn(Optional.of(auction));
        when(auctionLotRepository.findById(lotId)).thenReturn(Optional.of(soldLot));
        when(playerPurchaseRepository.findByLeagueIdAndPlayerId(leagueId, player.getId()))
                .thenReturn(Optional.of(purchase));
        when(franchiseRepository.findByLeagueIdOrderByCreatedAtAsc(leagueId)).thenReturn(List.of(buyer));
        when(playerPurchaseRepository.countByFranchiseId(buyer.getId())).thenReturn(0L);
        when(auctionBidRepository.findByAuctionLotIdOrderByPlacedAtDesc(lotId)).thenReturn(List.of());

        AuctionStateResponse response = auctionService.reAuctionLot(leagueId, lotId, userId);

        assertEquals(new BigDecimal("100.00"), buyer.getRemainingPurseCr());
        verify(franchiseRepository).save(buyer);
        verify(playerPurchaseRepository).delete(purchase);

        assertEquals(LotStatus.IN_AUCTION, soldLot.getStatus());
        assertEquals(new BigDecimal("2.00"), soldLot.getCurrentBidCr());
        assertNull(soldLot.getWinningFranchise());
        assertEquals(lotId, auction.getCurrentLotId());
        assertNotNull(response.getCurrentLot());
        assertEquals(lotId, response.getCurrentLot().getLotId());
    }

    @Test
    void reAuctionBlockedWhileAnotherLotIsActive() {
        UUID leagueId = UUID.randomUUID();
        UUID soldLotId = UUID.randomUUID();
        UUID activeLotId = UUID.randomUUID();

        League league = League.builder().id(leagueId).name("Test League").auctionTimerSeconds(20).build();
        Auction auction = Auction.builder()
                .id(UUID.randomUUID())
                .league(league)
                .status(AuctionStatus.IN_PROGRESS)
                .timerSeconds(20)
                .currentLotId(activeLotId)
                .build();

        AuctionLot soldLot = AuctionLot.builder()
                .id(soldLotId)
                .auction(auction)
                .status(LotStatus.SOLD)
                .build();

        AuctionLot activeLot = AuctionLot.builder()
                .id(activeLotId)
                .auction(auction)
                .status(LotStatus.IN_AUCTION)
                .build();

        when(auctionRepository.findByLeagueId(leagueId)).thenReturn(Optional.of(auction));
        when(auctionLotRepository.findById(soldLotId)).thenReturn(Optional.of(soldLot));
        when(auctionLotRepository.findById(activeLotId)).thenReturn(Optional.of(activeLot));

        assertThrows(BadRequestException.class,
                () -> auctionService.reAuctionLot(leagueId, soldLotId, UUID.randomUUID()));
    }
}
