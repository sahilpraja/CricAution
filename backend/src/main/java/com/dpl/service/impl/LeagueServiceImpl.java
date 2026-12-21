package com.dpl.service.impl;

import com.dpl.dto.league.*;
import com.dpl.entity.Franchise;
import com.dpl.entity.League;
import com.dpl.entity.LeagueMember;
import com.dpl.entity.PlayerPurchase;
import com.dpl.entity.User;
import com.dpl.enums.LeagueStatus;
import com.dpl.enums.PlayerRole;
import com.dpl.exception.BadRequestException;
import com.dpl.exception.ResourceNotFoundException;
import com.dpl.repository.FranchiseRepository;
import com.dpl.repository.LeagueMemberRepository;
import com.dpl.repository.LeagueRepository;
import com.dpl.repository.PlayerPurchaseRepository;
import com.dpl.repository.UserRepository;
import com.dpl.service.LeagueService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class LeagueServiceImpl implements LeagueService {

    private final LeagueRepository leagueRepository;
    private final LeagueMemberRepository leagueMemberRepository;
    private final FranchiseRepository franchiseRepository;
    private final UserRepository userRepository;
    private final PlayerPurchaseRepository playerPurchaseRepository;

    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    @Override
    @Transactional
    public LeagueResponse createLeague(CreateLeagueRequest request, UUID userId) {
        User creator = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        // Generate a clean, unique 6-character code
        String invitationCode = generateUniqueInvitationCode();

        int planned = request.getPlannedParticipants() != null && request.getPlannedParticipants() >= 2
                ? request.getPlannedParticipants() : 4;
        int max = request.getMaxTeams() != null && request.getMaxTeams() >= planned
                ? request.getMaxTeams() : planned;

        League league = League.builder()
                .name(request.getName().trim())
                .invitationCode(invitationCode)
                .season(request.getSeason())
                .plannedParticipants(planned)
                .maxTeams(max)
                .purseAmountCr(request.getPurseAmountCr())
                .minSquadSize(request.getMinSquadSize())
                .maxSquadSize(request.getMaxSquadSize())
                .auctionTimerSeconds(request.getAuctionTimerSeconds())
                .auctionPlayerCount(request.getAuctionPlayerCount())
                .status(LeagueStatus.DRAFT)
                .createdBy(creator)
                .build();

        League savedLeague = leagueRepository.save(league);

        // Add creator as member - league creator is the league Super Admin
        LeagueMember member = LeagueMember.builder()
                .league(savedLeague)
                .user(creator)
                .isAdmin(true)
                .build();
        leagueMemberRepository.save(member);

        // Create creator's custom franchise
        Franchise franchise = Franchise.builder()
                .league(savedLeague)
                .user(creator)
                .name(request.getFranchiseName().trim())
                .shortCode(request.getFranchiseShortCode().trim().toUpperCase())
                .logoUrl(request.getFranchiseLogoUrl() != null && !request.getFranchiseLogoUrl().isBlank()
                        ? request.getFranchiseLogoUrl()
                        : "https://api.dicebear.com/7.x/identicon/svg?seed=" + request.getFranchiseShortCode())
                .totalBudgetCr(request.getPurseAmountCr())
                .remainingPurseCr(request.getPurseAmountCr())
                .build();
        franchiseRepository.save(franchise);

        return buildLeagueResponse(savedLeague, userId);
    }

    @Override
    @Transactional
    public LeagueResponse joinLeague(JoinLeagueRequest request, UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        String cleanCode = request.getInvitationCode().trim().toUpperCase();
        League league = leagueRepository.findByInvitationCode(cleanCode)
                .orElseThrow(() -> new ResourceNotFoundException("No league found with invitation code: " + cleanCode));

        // 1. Strictly enforce configured max members limit
        long currentCount = leagueMemberRepository.countByLeagueId(league.getId());
        int maxAllowed = league.getMaxTeams() != null ? league.getMaxTeams() : 4;
        if (currentCount >= maxAllowed) {
            throw new BadRequestException("League is already full! Maximum member limit of " + maxAllowed + " reached.");
        }

        // 2. Prevent duplicate membership
        if (leagueMemberRepository.existsByLeagueIdAndUserId(league.getId(), userId)) {
            throw new BadRequestException("You have already joined this league.");
        }

        // 3. Ensure franchise name and shortCode uniqueness in this league
        String franchiseName = request.getFranchiseName().trim();
        String shortCode = request.getFranchiseShortCode().trim().toUpperCase();

        if (franchiseRepository.existsByLeagueIdAndNameIgnoreCase(league.getId(), franchiseName)) {
            throw new BadRequestException("A franchise named '" + franchiseName + "' already exists in this league.");
        }

        if (franchiseRepository.existsByLeagueIdAndShortCodeIgnoreCase(league.getId(), shortCode)) {
            throw new BadRequestException("Franchise code '" + shortCode + "' is already taken in this league.");
        }

        // 4. Add user as member (normal user role)
        LeagueMember member = LeagueMember.builder()
                .league(league)
                .user(user)
                .isAdmin(false)
                .build();
        leagueMemberRepository.save(member);

        // 5. Create user's franchise
        Franchise franchise = Franchise.builder()
                .league(league)
                .user(user)
                .name(franchiseName)
                .shortCode(shortCode)
                .logoUrl(request.getFranchiseLogoUrl() != null && !request.getFranchiseLogoUrl().isBlank()
                        ? request.getFranchiseLogoUrl()
                        : "https://api.dicebear.com/7.x/identicon/svg?seed=" + shortCode)
                .totalBudgetCr(league.getPurseAmountCr())
                .remainingPurseCr(league.getPurseAmountCr())
                .build();
        franchiseRepository.save(franchise);

        return buildLeagueResponse(league, userId);
    }

    @Override
    @Transactional(readOnly = true)
    public LeagueResponse getLeagueDetails(UUID leagueId, UUID currentUserId) {
        League league = leagueRepository.findById(leagueId)
                .orElseThrow(() -> new ResourceNotFoundException("League not found with ID: " + leagueId));

        return buildLeagueResponse(league, currentUserId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<LeagueResponse> getUserLeagues(UUID currentUserId) {
        List<League> leagues = leagueRepository.findLeaguesByUserId(currentUserId);
        return leagues.stream()
                .map(l -> buildLeagueResponse(l, currentUserId))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<FranchiseResponse> getLeagueFranchises(UUID leagueId) {
        return franchiseRepository.findByLeagueIdOrderByCreatedAtAsc(leagueId).stream()
                .map(this::toFranchiseResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public FranchiseResponse getFranchiseDetails(UUID franchiseId) {
        Franchise franchise = franchiseRepository.findById(franchiseId)
                .orElseThrow(() -> new ResourceNotFoundException("Franchise not found with ID: " + franchiseId));
        return toFranchiseResponse(franchise);
    }

    @Override
    @Transactional
    public LeagueResponse updateLeagueSettings(UUID leagueId, UUID userId, com.dpl.dto.league.UpdateLeagueSettingsRequest request) {
        League league = leagueRepository.findById(leagueId)
                .orElseThrow(() -> new ResourceNotFoundException("League not found with ID: " + leagueId));

        // Verify user is a member of this league (all 4 members have equal administrative rights)
        if (!leagueMemberRepository.existsByLeagueIdAndUserId(leagueId, userId)) {
            throw new BadRequestException("You must be an active league member to update settings");
        }

        if (request.getMinSquadSize() > request.getMaxSquadSize()) {
            throw new BadRequestException("Minimum squad size cannot exceed maximum squad size");
        }

        league.setName(request.getName().trim());
        league.setPurseAmountCr(request.getPurseAmountCr());
        league.setMinSquadSize(request.getMinSquadSize());
        league.setMaxSquadSize(request.getMaxSquadSize());
        league.setAuctionTimerSeconds(request.getAuctionTimerSeconds());

        leagueRepository.save(league);
        return buildLeagueResponse(league, userId);
    }

    @Override
    @Transactional
    public void deleteLeague(UUID leagueId, UUID userId) {
        League league = leagueRepository.findById(leagueId)
                .orElseThrow(() -> new ResourceNotFoundException("League not found with ID: " + leagueId));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        boolean isCreator = league.getCreatedBy() != null && league.getCreatedBy().getId().equals(userId);
        boolean isSuperAdmin = "ROLE_SUPER_ADMIN".equals(user.getRole());

        if (!isCreator && !isSuperAdmin) {
            throw new BadRequestException("Only the league creator or Super Admin can delete this league.");
        }

        leagueRepository.delete(league);
        leagueRepository.flush();
    }

    private LeagueResponse buildLeagueResponse(League league, UUID currentUserId) {
        List<LeagueMember> members = leagueMemberRepository.findByLeagueIdOrderByJoinedAtAsc(league.getId());
        List<Franchise> franchises = franchiseRepository.findByLeagueIdOrderByCreatedAtAsc(league.getId());

        List<LeagueMemberResponse> memberResponses = members.stream()
                .map(m -> LeagueMemberResponse.builder()
                        .id(m.getId())
                        .userId(m.getUser().getId())
                        .username(m.getUser().getUsername())
                        .fullName(m.getUser().getFullName())
                        .avatarUrl(m.getUser().getAvatarUrl())
                        .isAdmin(m.getIsAdmin())
                        .joinedAt(m.getJoinedAt())
                        .build())
                .collect(Collectors.toList());

        List<FranchiseResponse> franchiseResponses = franchises.stream()
                .map(this::toFranchiseResponse)
                .collect(Collectors.toList());

        FranchiseResponse myFranchise = franchises.stream()
                .filter(f -> f.getUser().getId().equals(currentUserId))
                .findFirst()
                .map(this::toFranchiseResponse)
                .orElse(null);

        return LeagueResponse.builder()
                .id(league.getId())
                .name(league.getName())
                .invitationCode(league.getInvitationCode())
                .season(league.getSeason())
                .maxTeams(league.getMaxTeams())
                .plannedParticipants(league.getPlannedParticipants())
                .currentMemberCount(members.size())
                .purseAmountCr(league.getPurseAmountCr())
                .minSquadSize(league.getMinSquadSize())
                .maxSquadSize(league.getMaxSquadSize())
                .auctionTimerSeconds(league.getAuctionTimerSeconds())
                .auctionPlayerCount(league.getAuctionPlayerCount())
                .status(league.getStatus())
                .createdById(league.getCreatedBy() != null ? league.getCreatedBy().getId() : null)
                .createdByUsername(league.getCreatedBy() != null ? league.getCreatedBy().getUsername() : null)
                .createdAt(league.getCreatedAt())
                .members(memberResponses)
                .franchises(franchiseResponses)
                .myFranchise(myFranchise)
                .build();
    }

    private FranchiseResponse toFranchiseResponse(Franchise f) {
        List<PlayerPurchase> purchases = playerPurchaseRepository.findByFranchiseIdOrderByPurchasedAtDesc(f.getId());
        int batters = (int) purchases.stream().filter(p -> p.getPlayer().getPlayerRole() == PlayerRole.BATTER).count();
        int bowlers = (int) purchases.stream().filter(p -> p.getPlayer().getPlayerRole() == PlayerRole.BOWLER).count();
        int allRounders = (int) purchases.stream().filter(p -> p.getPlayer().getPlayerRole() == PlayerRole.ALL_ROUNDER).count();
        int wicketKeepers = (int) purchases.stream().filter(p -> p.getPlayer().getPlayerRole() == PlayerRole.WICKET_KEEPER).count();

        return FranchiseResponse.builder()
                .id(f.getId())
                .leagueId(f.getLeague().getId())
                .userId(f.getUser().getId())
                .ownerName(f.getUser().getFullName())
                .ownerUsername(f.getUser().getUsername())
                .ownerAvatarUrl(f.getUser().getAvatarUrl())
                .name(f.getName())
                .shortCode(f.getShortCode())
                .logoUrl(f.getLogoUrl())
                .totalBudgetCr(f.getTotalBudgetCr())
                .remainingPurseCr(f.getRemainingPurseCr())
                .totalPlayersPurchased(purchases.size())
                .battersCount(batters)
                .bowlersCount(bowlers)
                .allRoundersCount(allRounders)
                .wicketKeepersCount(wicketKeepers)
                .createdAt(f.getCreatedAt())
                .build();
    }

    private String generateUniqueInvitationCode() {
        String code;
        do {
            StringBuilder sb = new StringBuilder(6);
            for (int i = 0; i < 6; i++) {
                sb.append(CODE_CHARS.charAt(RANDOM.nextInt(CODE_CHARS.length())));
            }
            code = sb.toString();
        } while (leagueRepository.existsByInvitationCode(code));
        return code;
    }
}
