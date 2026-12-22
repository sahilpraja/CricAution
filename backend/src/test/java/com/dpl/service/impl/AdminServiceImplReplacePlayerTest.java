package com.dpl.service.impl;

import com.dpl.dto.admin.AddFranchisePlayerRequest;
import com.dpl.dto.admin.AdjustFranchisePurseRequest;
import com.dpl.dto.admin.FranchisePlayerItemResponse;
import com.dpl.dto.admin.ReplaceFranchisePlayerRequest;
import com.dpl.dto.league.FranchiseResponse;
import com.dpl.entity.*;
import com.dpl.enums.PlayerRole;
import com.dpl.exception.BadRequestException;
import com.dpl.repository.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminServiceImplReplacePlayerTest {

    @Mock private UserRepository userRepository;
    @Mock private LeagueRepository leagueRepository;
    @Mock private LeagueMemberRepository leagueMemberRepository;
    @Mock private FranchiseRepository franchiseRepository;
    @Mock private PlayerRepository playerRepository;
    @Mock private AuctionRepository auctionRepository;
    @Mock private AuctionSelectedPlayerRepository auctionSelectedPlayerRepository;
    @Mock private AuctionLotRepository auctionLotRepository;
    @Mock private PlayerPurchaseRepository playerPurchaseRepository;
    @Mock private PlayerDailyPointRepository playerDailyPointRepository;
    @Mock private FinalSeasonResultRepository finalSeasonResultRepository;

    @InjectMocks
    private AdminServiceImpl adminService;

    @Test
    void silentReplaceWithoutPriceUsesNewPlayerBasePriceAndAdjustsPurse() {
        UUID leagueId = UUID.randomUUID();
        UUID franchiseId = UUID.randomUUID();
        UUID purchaseId = UUID.randomUUID();

        League league = League.builder().id(leagueId).name("Test League").build();
        Franchise franchise = Franchise.builder()
                .id(franchiseId)
                .league(league)
                .name("Mumbai Masters")
                .shortCode("MM")
                .remainingPurseCr(new BigDecimal("80.00"))
                .build();

        Player oldPlayer = Player.builder().id(UUID.randomUUID()).fullName("Old Player").playerRole(PlayerRole.BATTER).build();
        Player newPlayer = Player.builder().id(UUID.randomUUID()).fullName("New Player").playerRole(PlayerRole.ALL_ROUNDER)
                .basePriceCr(new BigDecimal("12.00")).build();

        PlayerPurchase purchase = PlayerPurchase.builder()
                .id(purchaseId)
                .league(league)
                .franchise(franchise)
                .player(oldPlayer)
                .purchasePriceCr(new BigDecimal("10.00"))
                .build();

        when(franchiseRepository.findById(franchiseId)).thenReturn(Optional.of(franchise));
        when(playerPurchaseRepository.findById(purchaseId)).thenReturn(Optional.of(purchase));
        when(playerRepository.findById(newPlayer.getId())).thenReturn(Optional.of(newPlayer));
        when(playerPurchaseRepository.existsByLeagueIdAndPlayerId(leagueId, newPlayer.getId())).thenReturn(false);
        when(playerPurchaseRepository.save(any(PlayerPurchase.class))).thenAnswer(inv -> inv.getArgument(0));

        FranchisePlayerItemResponse response = adminService.replaceFranchisePlayer(
                franchiseId, purchaseId, ReplaceFranchisePlayerRequest.builder().newPlayerId(newPlayer.getId()).build());

        assertEquals(newPlayer.getId(), response.getPlayerId());
        assertEquals("New Player", response.getPlayerName());
        assertEquals(new BigDecimal("12.00"), response.getPurchasePriceCr());
        assertEquals(new BigDecimal("78.00"), franchise.getRemainingPurseCr());
        verify(franchiseRepository).save(franchise);
    }

    @Test
    void silentReplaceWithNewPriceAdjustsPurse() {
        UUID leagueId = UUID.randomUUID();
        UUID franchiseId = UUID.randomUUID();
        UUID purchaseId = UUID.randomUUID();

        League league = League.builder().id(leagueId).name("Test League").build();
        Franchise franchise = Franchise.builder()
                .id(franchiseId)
                .league(league)
                .name("Mumbai Masters")
                .shortCode("MM")
                .remainingPurseCr(new BigDecimal("80.00"))
                .build();

        Player oldPlayer = Player.builder().id(UUID.randomUUID()).fullName("Old Player").playerRole(PlayerRole.BATTER).build();
        Player newPlayer = Player.builder().id(UUID.randomUUID()).fullName("New Player").playerRole(PlayerRole.BOWLER).build();

        PlayerPurchase purchase = PlayerPurchase.builder()
                .id(purchaseId)
                .league(league)
                .franchise(franchise)
                .player(oldPlayer)
                .purchasePriceCr(new BigDecimal("10.00"))
                .build();

        when(franchiseRepository.findById(franchiseId)).thenReturn(Optional.of(franchise));
        when(playerPurchaseRepository.findById(purchaseId)).thenReturn(Optional.of(purchase));
        when(playerRepository.findById(newPlayer.getId())).thenReturn(Optional.of(newPlayer));
        when(playerPurchaseRepository.existsByLeagueIdAndPlayerId(leagueId, newPlayer.getId())).thenReturn(false);
        when(playerPurchaseRepository.save(any(PlayerPurchase.class))).thenAnswer(inv -> inv.getArgument(0));

        FranchisePlayerItemResponse response = adminService.replaceFranchisePlayer(
                franchiseId, purchaseId, ReplaceFranchisePlayerRequest.builder()
                        .newPlayerId(newPlayer.getId())
                        .newPurchasePriceCr(new BigDecimal("7.50"))
                        .deductFromPurse(true)
                        .build());

        assertEquals(new BigDecimal("7.50"), response.getPurchasePriceCr());
        assertEquals(new BigDecimal("82.50"), franchise.getRemainingPurseCr());
        verify(franchiseRepository).save(franchise);
    }

    @Test
    void replaceBlockedIfReplacementPlayerAlreadyOwnedInLeague() {
        UUID leagueId = UUID.randomUUID();
        UUID franchiseId = UUID.randomUUID();
        UUID purchaseId = UUID.randomUUID();

        League league = League.builder().id(leagueId).name("Test League").build();
        Franchise franchise = Franchise.builder().id(franchiseId).league(league).name("Team A").shortCode("TA").build();
        Player oldPlayer = Player.builder().id(UUID.randomUUID()).fullName("Old Player").build();
        Player newPlayer = Player.builder().id(UUID.randomUUID()).fullName("Taken Player").build();
        PlayerPurchase purchase = PlayerPurchase.builder()
                .id(purchaseId).league(league).franchise(franchise).player(oldPlayer)
                .purchasePriceCr(new BigDecimal("5.00")).build();

        when(franchiseRepository.findById(franchiseId)).thenReturn(Optional.of(franchise));
        when(playerPurchaseRepository.findById(purchaseId)).thenReturn(Optional.of(purchase));
        when(playerRepository.findById(newPlayer.getId())).thenReturn(Optional.of(newPlayer));
        when(playerPurchaseRepository.existsByLeagueIdAndPlayerId(leagueId, newPlayer.getId())).thenReturn(true);

        assertThrows(BadRequestException.class, () ->
                adminService.replaceFranchisePlayer(franchiseId, purchaseId,
                        ReplaceFranchisePlayerRequest.builder().newPlayerId(newPlayer.getId()).build()));
    }

    @Test
    void addFranchisePlayerSucceedsAndOptionallyDeductsPurse() {
        UUID leagueId = UUID.randomUUID();
        UUID franchiseId = UUID.randomUUID();

        League league = League.builder().id(leagueId).name("Test League").maxSquadSize(25).build();
        Franchise franchise = Franchise.builder()
                .id(franchiseId)
                .league(league)
                .name("Mumbai Masters")
                .shortCode("MM")
                .remainingPurseCr(new BigDecimal("50.00"))
                .build();

        Player player = Player.builder()
                .id(UUID.randomUUID())
                .fullName("Rinku Singh")
                .playerRole(PlayerRole.BATTER)
                .basePriceCr(new BigDecimal("2.00"))
                .build();

        when(franchiseRepository.findById(franchiseId)).thenReturn(Optional.of(franchise));
        when(playerPurchaseRepository.countByFranchiseId(franchiseId)).thenReturn(10L);
        when(playerRepository.findById(player.getId())).thenReturn(Optional.of(player));
        when(playerPurchaseRepository.existsByLeagueIdAndPlayerId(leagueId, player.getId())).thenReturn(false);
        when(playerPurchaseRepository.save(any(PlayerPurchase.class))).thenAnswer(inv -> {
            PlayerPurchase p = inv.getArgument(0);
            p.setId(UUID.randomUUID());
            return p;
        });

        FranchisePlayerItemResponse response = adminService.addFranchisePlayer(
                franchiseId,
                AddFranchisePlayerRequest.builder()
                        .playerId(player.getId())
                        .purchasePriceCr(new BigDecimal("5.00"))
                        .deductFromPurse(true)
                        .build()
        );

        assertEquals("Rinku Singh", response.getPlayerName());
        assertEquals(new BigDecimal("5.00"), response.getPurchasePriceCr());
        assertEquals(new BigDecimal("45.00"), franchise.getRemainingPurseCr());
        verify(franchiseRepository).save(franchise);
    }

    @Test
    void addFranchisePlayerBlockedWhenSquadIsFull() {
        UUID leagueId = UUID.randomUUID();
        UUID franchiseId = UUID.randomUUID();

        League league = League.builder().id(leagueId).name("Test League").maxSquadSize(25).build();
        Franchise franchise = Franchise.builder().id(franchiseId).league(league).name("Team A").shortCode("TA").build();

        when(franchiseRepository.findById(franchiseId)).thenReturn(Optional.of(franchise));
        when(playerPurchaseRepository.countByFranchiseId(franchiseId)).thenReturn(25L);

        assertThrows(BadRequestException.class, () ->
                adminService.addFranchisePlayer(franchiseId,
                        AddFranchisePlayerRequest.builder().playerId(UUID.randomUUID()).build()));
    }

    @Test
    void adjustFranchisePurseReducesFunds() {
        UUID leagueId = UUID.randomUUID();
        UUID franchiseId = UUID.randomUUID();
        League league = League.builder().id(leagueId).name("Test League").build();
        Franchise franchise = Franchise.builder()
                .id(franchiseId)
                .league(league)
                .name("Mumbai Masters")
                .shortCode("MM")
                .totalBudgetCr(new BigDecimal("100.00"))
                .remainingPurseCr(new BigDecimal("40.00"))
                .build();

        when(franchiseRepository.findById(franchiseId)).thenReturn(Optional.of(franchise));
        when(franchiseRepository.save(any(Franchise.class))).thenAnswer(inv -> inv.getArgument(0));
        when(playerPurchaseRepository.countByFranchiseId(franchiseId)).thenReturn(5L);

        FranchiseResponse res = adminService.adjustFranchisePurse(franchiseId,
                AdjustFranchisePurseRequest.builder().amountCr(new BigDecimal("7.50")).mode("REDUCE").build());

        assertEquals(new BigDecimal("32.50"), res.getRemainingPurseCr());
        verify(franchiseRepository).save(franchise);
    }

    @Test
    void adjustFranchisePurseRejectsReductionBelowZero() {
        UUID leagueId = UUID.randomUUID();
        UUID franchiseId = UUID.randomUUID();
        League league = League.builder().id(leagueId).name("Test League").build();
        Franchise franchise = Franchise.builder()
                .id(franchiseId)
                .league(league)
                .name("Mumbai Masters")
                .shortCode("MM")
                .remainingPurseCr(new BigDecimal("5.00"))
                .build();

        when(franchiseRepository.findById(franchiseId)).thenReturn(Optional.of(franchise));

        assertThrows(BadRequestException.class, () ->
                adminService.adjustFranchisePurse(franchiseId,
                        AdjustFranchisePurseRequest.builder().amountCr(new BigDecimal("10.00")).mode("REDUCE").build()));
    }
}
