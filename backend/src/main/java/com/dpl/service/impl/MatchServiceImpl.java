package com.dpl.service.impl;

import com.dpl.dto.match.IplMatchResponse;
import com.dpl.dto.match.MatchPerformanceDto;
import com.dpl.dto.match.MatchScorecardResponse;
import com.dpl.dto.match.PlayerScorecardResponse;
import com.dpl.dto.player.PlayerResponse;
import com.dpl.entity.*;
import com.dpl.enums.MatchStatus;
import com.dpl.enums.PlayerRole;
import com.dpl.exception.ResourceNotFoundException;
import com.dpl.repository.*;
import com.dpl.service.FantasyScoringEngine;
import com.dpl.service.LeaderboardService;
import com.dpl.service.MatchService;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class MatchServiceImpl implements MatchService {

    private final IplMatchRepository iplMatchRepository;
    private final MatchPlayerPerformanceRepository performanceRepository;
    private final PlayerRepository playerRepository;
    private final LeagueRepository leagueRepository;
    private final PlayerPurchaseRepository playerPurchaseRepository;
    private final CaptainNominationRepository captainNominationRepository;
    private final FranchiseMatchPointRepository franchiseMatchPointRepository;
    private final FantasyScoringEngine fantasyScoringEngine;
    private final LeaderboardService leaderboardService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    @Transactional(readOnly = true)
    public List<IplMatchResponse> getAllMatches() {
        return iplMatchRepository.findAll().stream()
                .sorted(Comparator.comparing(IplMatch::getMatchNumber))
                .map(this::toIplMatchResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public IplMatchResponse getMatchById(UUID matchId) {
        IplMatch match = iplMatchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found with ID: " + matchId));
        return toIplMatchResponse(match);
    }

    @Override
    @Transactional(readOnly = true)
    public MatchScorecardResponse getMatchScorecard(UUID matchId) {
        IplMatch match = iplMatchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found with ID: " + matchId));

        List<MatchPlayerPerformance> perfs = performanceRepository.findByMatchIdOrderByBaseFantasyPointsDesc(matchId);

        List<PlayerScorecardResponse> playerResponses = perfs.stream()
                .map(this::toPlayerScorecardResponse)
                .collect(Collectors.toList());

        return MatchScorecardResponse.builder()
                .match(toIplMatchResponse(match))
                .performances(playerResponses)
                .totalPlayersScored(playerResponses.size())
                .build();
    }

    @Override
    @Transactional
    public MatchScorecardResponse submitMatchScorecard(UUID matchId, List<MatchPerformanceDto> performances) {
        IplMatch match = iplMatchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found with ID: " + matchId));

        for (MatchPerformanceDto dto : performances) {
            Player player = playerRepository.findById(dto.getPlayerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Player not found: " + dto.getPlayerId()));

            FantasyScoringEngine.CalculationResult calc = fantasyScoringEngine.calculatePoints(dto);

            MatchPlayerPerformance perf = performanceRepository.findByMatchIdAndPlayerId(matchId, dto.getPlayerId())
                    .orElseGet(() -> MatchPlayerPerformance.builder().match(match).player(player).build());

            perf.setRunsScored(dto.getRunsScored());
            perf.setBallsFaced(dto.getBallsFaced());
            perf.setFours(dto.getFours());
            perf.setSixes(dto.getSixes());
            perf.setIsOut(dto.getIsOut());
            perf.setDuck(Boolean.TRUE.equals(dto.getIsOut()) && dto.getRunsScored() == 0 && dto.getBallsFaced() > 0);
            if (dto.getBallsFaced() > 0) {
                perf.setStrikeRate(BigDecimal.valueOf(((double) dto.getRunsScored() / dto.getBallsFaced()) * 100.0)
                        .setScale(2, RoundingMode.HALF_UP));
            } else {
                perf.setStrikeRate(BigDecimal.ZERO);
            }
            perf.setOversBowled(dto.getOversBowled());
            perf.setMaidens(dto.getMaidens());
            perf.setRunsConceded(dto.getRunsConceded());
            perf.setWickets(dto.getWickets());
            perf.setLbwBowledCount(dto.getLbwBowledCount());
            if (dto.getOversBowled() != null && dto.getOversBowled().compareTo(BigDecimal.ZERO) > 0) {
                perf.setEconomyRate(BigDecimal.valueOf(dto.getRunsConceded() / dto.getOversBowled().doubleValue())
                        .setScale(2, RoundingMode.HALF_UP));
            } else {
                perf.setEconomyRate(BigDecimal.ZERO);
            }
            perf.setCatches(dto.getCatches());
            perf.setStumpings(dto.getStumpings());
            perf.setRunOuts(dto.getRunOuts());
            perf.setBaseFantasyPoints(calc.totalPoints());
            perf.setBreakdownJson(calc.breakdownJson());

            performanceRepository.save(perf);
        }

        match.setStatus(MatchStatus.COMPLETED);
        iplMatchRepository.save(match);

        // Distribute fantasy points to all active leagues
        calculateLeagueFantasyPoints(matchId);

        return getMatchScorecard(matchId);
    }

    @Override
    @Transactional
    public void calculateLeagueFantasyPoints(UUID matchId) {
        IplMatch match = iplMatchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found with ID: " + matchId));

        List<MatchPlayerPerformance> perfs = performanceRepository.findByMatchIdOrderByBaseFantasyPointsDesc(matchId);
        if (perfs.isEmpty()) return;

        Map<UUID, MatchPlayerPerformance> perfMap = perfs.stream()
                .collect(Collectors.toMap(p -> p.getPlayer().getId(), p -> p));

        List<League> allLeagues = leagueRepository.findAll();

        for (League league : allLeagues) {
            // Delete previous calculations for this match in this league (idempotent / recalculation support)
            franchiseMatchPointRepository.deleteByLeagueIdAndMatchId(league.getId(), matchId);

            List<PlayerPurchase> purchases = playerPurchaseRepository.findByLeagueIdOrderByPurchasedAtDesc(league.getId());

            for (PlayerPurchase purchase : purchases) {
                Player player = purchase.getPlayer();
                MatchPlayerPerformance perf = perfMap.get(player.getId());

                if (perf != null) {
                    // Check if player is captain or vice-captain of this franchise
                    Optional<CaptainNomination> nomOpt = captainNominationRepository.findByFranchiseId(purchase.getFranchise().getId());
                    boolean isCap = nomOpt.map(n -> n.getCaptain().getId().equals(player.getId())).orElse(false);
                    boolean isVc = nomOpt.map(n -> n.getViceCaptain().getId().equals(player.getId())).orElse(false);

                    BigDecimal multiplier = BigDecimal.ONE;
                    if (isCap) multiplier = BigDecimal.valueOf(2.0);
                    else if (isVc) multiplier = BigDecimal.valueOf(1.5);

                    BigDecimal totalPts = perf.getBaseFantasyPoints().multiply(multiplier).setScale(2, RoundingMode.HALF_UP);

                    FranchiseMatchPoint fmp = FranchiseMatchPoint.builder()
                            .league(league)
                            .franchise(purchase.getFranchise())
                            .match(match)
                            .player(player)
                            .basePoints(perf.getBaseFantasyPoints())
                            .multiplier(multiplier)
                            .totalPoints(totalPts)
                            .isCaptain(isCap)
                            .isViceCaptain(isVc)
                            .build();

                    franchiseMatchPointRepository.save(fmp);
                }
            }
            leaderboardService.broadcastLeaderboardUpdate(league.getId());
        }

        match.setIsPointsCalculated(true);
        iplMatchRepository.save(match);
        log.info("Calculated fantasy points for match #{} ({}) across {} leagues",
                match.getMatchNumber(), match.getTeam1() + " vs " + match.getTeam2(), allLeagues.size());
    }

    @Override
    @Transactional
    public IplMatchResponse simulateMatch(UUID matchId) {
        IplMatch match = iplMatchRepository.findById(matchId)
                .orElseThrow(() -> new ResourceNotFoundException("Match not found with ID: " + matchId));

        // Find players belonging to team1 and team2, or general pool
        List<Player> team1Players = playerRepository.findByIplTeamIgnoreCase(match.getTeam1());
        List<Player> team2Players = playerRepository.findByIplTeamIgnoreCase(match.getTeam2());

        List<Player> allMatchPlayers = new ArrayList<>();
        allMatchPlayers.addAll(team1Players);
        allMatchPlayers.addAll(team2Players);

        // If team player pool is small, take top active players
        if (allMatchPlayers.size() < 10) {
            allMatchPlayers.addAll(playerRepository.findByIsActiveTrue());
        }

        Random random = new Random(match.getMatchNumber() * 31L);
        List<MatchPerformanceDto> perfs = new ArrayList<>();

        for (Player p : allMatchPlayers.stream().distinct().limit(22).toList()) {
            MatchPerformanceDto.MatchPerformanceDtoBuilder b = MatchPerformanceDto.builder().playerId(p.getId());

            if (p.getPlayerRole() == PlayerRole.BATTER || p.getPlayerRole() == PlayerRole.WICKET_KEEPER) {
                int runs = 15 + random.nextInt(75);
                int balls = (int) (runs * (0.6 + random.nextDouble() * 0.4)) + 5;
                int fours = Math.max(1, runs / 12);
                int sixes = Math.max(0, runs / 22);
                b.runsScored(runs).ballsFaced(balls).fours(fours).sixes(sixes).isOut(random.nextBoolean());
                if (p.getPlayerRole() == PlayerRole.WICKET_KEEPER) {
                    b.catches(random.nextInt(3)).stumpings(random.nextInt(2));
                } else {
                    b.catches(random.nextInt(2));
                }
            } else if (p.getPlayerRole() == PlayerRole.BOWLER) {
                int wkts = random.nextInt(4);
                int overs = 3 + random.nextInt(2);
                int runsConceded = 18 + random.nextInt(32);
                b.oversBowled(BigDecimal.valueOf(overs)).wickets(wkts).runsConceded(runsConceded)
                        .lbwBowledCount(wkts > 0 ? random.nextInt(wkts + 1) : 0)
                        .maidens(random.nextInt(10) > 8 ? 1 : 0)
                        .runsScored(random.nextInt(15)).ballsFaced(random.nextInt(10)).isOut(true)
                        .catches(random.nextInt(2));
            } else { // ALL_ROUNDER
                int runs = 10 + random.nextInt(45);
                int balls = Math.max(5, (int) (runs * 0.7));
                int wkts = random.nextInt(3);
                int overs = 2 + random.nextInt(3);
                b.runsScored(runs).ballsFaced(balls).fours(runs / 10).sixes(runs / 18).isOut(random.nextBoolean())
                        .oversBowled(BigDecimal.valueOf(overs)).wickets(wkts).runsConceded(15 + random.nextInt(25))
                        .lbwBowledCount(wkts > 0 ? 1 : 0).catches(random.nextInt(2));
            }

            perfs.add(b.build());
        }

        match.setResultSummary(match.getTeam1() + " won by " + (random.nextInt(30) + 5) + " runs");
        submitMatchScorecard(matchId, perfs);

        return toIplMatchResponse(match);
    }

    private IplMatchResponse toIplMatchResponse(IplMatch m) {
        return IplMatchResponse.builder()
                .id(m.getId())
                .matchNumber(m.getMatchNumber())
                .season(m.getSeason())
                .team1(m.getTeam1())
                .team2(m.getTeam2())
                .venue(m.getVenue())
                .matchDate(m.getMatchDate())
                .status(m.getStatus())
                .resultSummary(m.getResultSummary())
                .isPointsCalculated(m.getIsPointsCalculated())
                .build();
    }

    private PlayerScorecardResponse toPlayerScorecardResponse(MatchPlayerPerformance p) {
        Map<String, BigDecimal> breakdown = new LinkedHashMap<>();
        if (p.getBreakdownJson() != null && !p.getBreakdownJson().isBlank()) {
            try {
                breakdown = objectMapper.readValue(p.getBreakdownJson(), new TypeReference<>() {});
            } catch (Exception e) {
                log.error("Failed to parse breakdown json", e);
            }
        }

        Player pl = p.getPlayer();
        PlayerResponse pr = PlayerResponse.builder()
                .id(pl.getId())
                .externalApiId(pl.getExternalApiId())
                .fullName(pl.getFullName())
                .imageUrl(pl.getImageUrl())
                .country(pl.getCountry())
                .battingStyle(pl.getBattingStyle())
                .bowlingStyle(pl.getBowlingStyle())
                .playerRole(pl.getPlayerRole())
                .iplTeam(pl.getIplTeam())
                .isOverseas(pl.getIsOverseas())
                .basePriceCr(pl.getBasePriceCr())
                .isActive(pl.getIsActive())
                .build();

        return PlayerScorecardResponse.builder()
                .performanceId(p.getId())
                .player(pr)
                .runsScored(p.getRunsScored())
                .ballsFaced(p.getBallsFaced())
                .fours(p.getFours())
                .sixes(p.getSixes())
                .isOut(p.getIsOut())
                .duck(p.getDuck())
                .strikeRate(p.getStrikeRate())
                .oversBowled(p.getOversBowled())
                .maidens(p.getMaidens())
                .runsConceded(p.getRunsConceded())
                .wickets(p.getWickets())
                .lbwBowledCount(p.getLbwBowledCount())
                .economyRate(p.getEconomyRate())
                .catches(p.getCatches())
                .stumpings(p.getStumpings())
                .runOuts(p.getRunOuts())
                .baseFantasyPoints(p.getBaseFantasyPoints())
                .breakdown(breakdown)
                .build();
    }
}
