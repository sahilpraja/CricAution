package com.dpl.service.impl;

import com.dpl.dto.admin.UpdateAuctionRequest;
import com.dpl.dto.auction.AuctionResponse;
import com.dpl.entity.Auction;
import com.dpl.entity.League;
import com.dpl.enums.AuctionStatus;
import com.dpl.exception.BadRequestException;
import com.dpl.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AdminServiceImplAuctionTest {

    private AuctionRepository auctionRepository;
    private AuctionSelectedPlayerRepository auctionSelectedPlayerRepository;
    private AdminServiceImpl adminService;

    @BeforeEach
    void setUp() {
        auctionRepository = mock(AuctionRepository.class);
        auctionSelectedPlayerRepository = mock(AuctionSelectedPlayerRepository.class);
        adminService = new AdminServiceImpl(
                mock(UserRepository.class),
                mock(FranchiseRepository.class),
                mock(PlayerRepository.class),
                auctionRepository,
                mock(AuctionLotRepository.class),
                auctionSelectedPlayerRepository,
                mock(LeagueRepository.class),
                mock(LeagueMemberRepository.class),
                mock(PlayerPurchaseRepository.class),
                mock(PlayerDailyPointRepository.class),
                mock(FinalSeasonResultRepository.class)
        );
    }

    private Auction sampleAuction(AuctionStatus status) {
        League league = League.builder().id(UUID.randomUUID()).name("Test League").build();
        return Auction.builder()
                .id(UUID.randomUUID())
                .league(league)
                .name("Mega Auction")
                .description("Season 2026")
                .playerLimit(30)
                .minBidIncrementCr(BigDecimal.valueOf(0.20))
                .timerSeconds(20)
                .status(status)
                .isLocked(false)
                .build();
    }

    @Test
    void getAllAuctionsReturnsMappedList() {
        Auction a = sampleAuction(AuctionStatus.NOT_STARTED);
        when(auctionRepository.findAll()).thenReturn(List.of(a));
        when(auctionSelectedPlayerRepository.countByAuctionId(a.getId())).thenReturn(12L);

        List<AuctionResponse> results = adminService.getAllAuctions();
        assertEquals(1, results.size());
        assertEquals("Mega Auction", results.get(0).getName());
        assertEquals(12, results.get(0).getSelectedPlayersCount());
    }

    @Test
    void updateAuctionUpdatesFieldsWhenNotInProgress() {
        Auction a = sampleAuction(AuctionStatus.NOT_STARTED);
        when(auctionRepository.findById(a.getId())).thenReturn(Optional.of(a));
        when(auctionSelectedPlayerRepository.countByAuctionId(a.getId())).thenReturn(10L);
        when(auctionRepository.save(any(Auction.class))).thenAnswer(inv -> inv.getArgument(0));

        UpdateAuctionRequest req = UpdateAuctionRequest.builder()
                .name("Updated Mega Auction")
                .description("Updated desc")
                .playerLimit(25)
                .timerSeconds(30)
                .minBidIncrementCr(BigDecimal.valueOf(0.50))
                .build();

        AuctionResponse res = adminService.updateAuction(a.getId(), req);
        assertEquals("Updated Mega Auction", res.getName());
        assertEquals(25, res.getPlayerLimit());
        assertEquals(30, res.getTimerSeconds());
        assertEquals(BigDecimal.valueOf(0.50), res.getMinBidIncrementCr());
    }

    @Test
    void updateAuctionRejectsLimitBelowSelectedCount() {
        Auction a = sampleAuction(AuctionStatus.NOT_STARTED);
        when(auctionRepository.findById(a.getId())).thenReturn(Optional.of(a));
        when(auctionSelectedPlayerRepository.countByAuctionId(a.getId())).thenReturn(15L);

        UpdateAuctionRequest req = UpdateAuctionRequest.builder().playerLimit(10).build();
        assertThrows(BadRequestException.class, () -> adminService.updateAuction(a.getId(), req));
        verify(auctionRepository, never()).save(any());
    }

    @Test
    void updateAuctionRejectsWhenInProgress() {
        Auction a = sampleAuction(AuctionStatus.IN_PROGRESS);
        when(auctionRepository.findById(a.getId())).thenReturn(Optional.of(a));

        UpdateAuctionRequest req = UpdateAuctionRequest.builder().name("Should Fail").build();
        assertThrows(BadRequestException.class, () -> adminService.updateAuction(a.getId(), req));
    }

    @Test
    void deleteAuctionDeletesWhenNotInProgress() {
        Auction a = sampleAuction(AuctionStatus.PAUSED);
        a.setCurrentLotId(UUID.randomUUID());
        when(auctionRepository.findById(a.getId())).thenReturn(Optional.of(a));

        adminService.deleteAuction(a.getId());

        assertNull(a.getCurrentLotId());
        verify(auctionRepository).saveAndFlush(a);
        verify(auctionSelectedPlayerRepository).deleteByAuctionId(a.getId());
        verify(auctionRepository).delete(a);
    }

    @Test
    void deleteAuctionDeletesPermanentlyEvenWhenInProgress() {
        Auction a = sampleAuction(AuctionStatus.IN_PROGRESS);
        a.setCurrentLotId(UUID.randomUUID());
        when(auctionRepository.findById(a.getId())).thenReturn(Optional.of(a));

        adminService.deleteAuction(a.getId());

        assertNull(a.getCurrentLotId());
        verify(auctionRepository).saveAndFlush(a);
        verify(auctionSelectedPlayerRepository).deleteByAuctionId(a.getId());
        verify(auctionRepository).delete(a);
        verify(auctionRepository).flush();
    }
}
