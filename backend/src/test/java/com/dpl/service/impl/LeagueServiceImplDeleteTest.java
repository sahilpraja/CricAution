package com.dpl.service.impl;

import com.dpl.entity.League;
import com.dpl.entity.User;
import com.dpl.exception.BadRequestException;
import com.dpl.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

class LeagueServiceImplDeleteTest {

    private LeagueRepository leagueRepository;
    private UserRepository userRepository;
    private LeagueServiceImpl leagueService;

    @BeforeEach
    void setUp() {
        leagueRepository = mock(LeagueRepository.class);
        userRepository = mock(UserRepository.class);
        leagueService = new LeagueServiceImpl(
                leagueRepository,
                mock(LeagueMemberRepository.class),
                mock(FranchiseRepository.class),
                userRepository,
                mock(PlayerPurchaseRepository.class)
        );
    }

    @Test
    void creatorCanPermanentlyDeleteLeague() {
        UUID creatorId = UUID.randomUUID();
        UUID leagueId = UUID.randomUUID();
        User creator = User.builder().id(creatorId).username("creator").role("ROLE_USER").build();
        League league = League.builder().id(leagueId).name("Friends League").createdBy(creator).build();

        when(leagueRepository.findById(leagueId)).thenReturn(Optional.of(league));
        when(userRepository.findById(creatorId)).thenReturn(Optional.of(creator));

        leagueService.deleteLeague(leagueId, creatorId);

        verify(leagueRepository).delete(league);
        verify(leagueRepository).flush();
    }

    @Test
    void superAdminCanPermanentlyDeleteAnyLeague() {
        UUID creatorId = UUID.randomUUID();
        UUID adminId = UUID.randomUUID();
        UUID leagueId = UUID.randomUUID();
        User creator = User.builder().id(creatorId).username("creator").role("ROLE_USER").build();
        User admin = User.builder().id(adminId).username("admin").role("ROLE_SUPER_ADMIN").build();
        League league = League.builder().id(leagueId).name("Friends League").createdBy(creator).build();

        when(leagueRepository.findById(leagueId)).thenReturn(Optional.of(league));
        when(userRepository.findById(adminId)).thenReturn(Optional.of(admin));

        leagueService.deleteLeague(leagueId, adminId);

        verify(leagueRepository).delete(league);
        verify(leagueRepository).flush();
    }

    @Test
    void nonCreatorNormalUserCannotDeleteLeague() {
        UUID creatorId = UUID.randomUUID();
        UUID otherId = UUID.randomUUID();
        UUID leagueId = UUID.randomUUID();
        User creator = User.builder().id(creatorId).username("creator").role("ROLE_USER").build();
        User other = User.builder().id(otherId).username("other").role("ROLE_USER").build();
        League league = League.builder().id(leagueId).name("Friends League").createdBy(creator).build();

        when(leagueRepository.findById(leagueId)).thenReturn(Optional.of(league));
        when(userRepository.findById(otherId)).thenReturn(Optional.of(other));

        assertThrows(BadRequestException.class, () -> leagueService.deleteLeague(leagueId, otherId));
        verify(leagueRepository, never()).delete(any());
    }
}
