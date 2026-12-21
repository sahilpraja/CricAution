package com.dpl.service.impl;

import com.dpl.dto.auction.AuctionStateResponse;
import com.dpl.entity.*;
import com.dpl.enums.AuctionStatus;
import com.dpl.enums.PlayerRole;
import com.dpl.repository.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.math.BigDecimal;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuctionServiceImplShufflePoolTest {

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

    private List<Player> createPlayers(int count) {
        List<Player> players = new ArrayList<>();
        for (int i = 1; i <= count; i++) {
            players.add(Player.builder()
                    .id(UUID.randomUUID())
                    .fullName("Player " + i)
                    .country("India")
                    .playerRole(PlayerRole.BATTER)
                    .basePriceCr(new BigDecimal("1.00"))
                    .isOverseas(false)
                    .isActive(true)
                    .build());
        }
        return players;
    }

    @Test
    @SuppressWarnings("unchecked")
    void creatingAuctionWithPlayerCountSelectsLimitedShuffledPool() {
        UUID leagueId = UUID.randomUUID();
        League league = League.builder()
                .id(leagueId)
                .name("Limited Pool League")
                .auctionTimerSeconds(20)
                .auctionPlayerCount(100)
                .build();

        List<Player> allPlayers = createPlayers(249);
        Auction savedAuction = Auction.builder()
                .id(UUID.randomUUID())
                .league(league)
                .status(AuctionStatus.NOT_STARTED)
                .timerSeconds(20)
                .build();

        when(auctionRepository.findByLeagueId(leagueId)).thenReturn(Optional.empty());
        when(leagueRepository.findById(leagueId)).thenReturn(Optional.of(league));
        when(auctionRepository.save(any(Auction.class))).thenReturn(savedAuction);
        when(playerRepository.findByIsActiveTrue()).thenReturn(allPlayers);
        when(franchiseRepository.findByLeagueIdOrderByCreatedAtAsc(leagueId)).thenReturn(List.of());

        AuctionStateResponse response = auctionService.getAuctionState(leagueId);
        assertNotNull(response);

        ArgumentCaptor<List<AuctionSelectedPlayer>> captor = ArgumentCaptor.forClass(List.class);
        verify(auctionSelectedPlayerRepository).saveAll(captor.capture());

        List<AuctionSelectedPlayer> savedSelections = captor.getValue();
        assertEquals(100, savedSelections.size());
        Set<UUID> uniqueIds = new HashSet<>();
        savedSelections.forEach(s -> uniqueIds.add(s.getPlayer().getId()));
        assertEquals(100, uniqueIds.size());
    }

    @Test
    void creatingAuctionWithNullPlayerCountIncludesAllPlayers() {
        UUID leagueId = UUID.randomUUID();
        League league = League.builder()
                .id(leagueId)
                .name("Full Pool League")
                .auctionTimerSeconds(20)
                .auctionPlayerCount(null)
                .build();

        List<Player> allPlayers = createPlayers(249);
        Auction savedAuction = Auction.builder()
                .id(UUID.randomUUID())
                .league(league)
                .status(AuctionStatus.NOT_STARTED)
                .timerSeconds(20)
                .build();

        when(auctionRepository.findByLeagueId(leagueId)).thenReturn(Optional.empty());
        when(leagueRepository.findById(leagueId)).thenReturn(Optional.of(league));
        when(auctionRepository.save(any(Auction.class))).thenReturn(savedAuction);
        when(playerRepository.findByIsActiveTrue()).thenReturn(allPlayers);
        when(franchiseRepository.findByLeagueIdOrderByCreatedAtAsc(leagueId)).thenReturn(List.of());

        auctionService.getAuctionState(leagueId);

        // When auctionPlayerCount is null (All), all active players remain available without needing a subset table copy
        verify(auctionSelectedPlayerRepository, never()).saveAll(any());
    }
}
