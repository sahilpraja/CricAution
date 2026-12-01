package com.dpl.service.impl;

import com.dpl.dto.leaderboard.*;
import com.dpl.dto.league.FranchiseResponse;
import com.dpl.dto.player.PlayerResponse;
import com.dpl.entity.*;
import com.dpl.exception.ResourceNotFoundException;
import com.dpl.repository.*;
import com.dpl.service.LeaderboardService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class LeaderboardServiceImpl implements LeaderboardService {

    private final LeagueRepository leagueRepository;
    private final FranchiseRepository franchiseRepository;
    private final FranchiseMatchPointRepository franchiseMatchPointRepository;
    private final MatchPlayerPerformanceRepository performanceRepository;
    private final IplMatchRepository iplMatchRepository;
    private final PlayerDailyPointRepository playerDailyPointRepository;
    private final SimpMessagingTemplate messagingTemplate;

    @Override
    @Transactional(readOnly = true)
    public LeagueLeaderboardResponse getLeaderboard(UUID leagueId) {
        League league = leagueRepository.findById(leagueId)
                .orElseThrow(() -> new ResourceNotFoundException("League not found with ID: " + leagueId));

        List<Franchise> franchises = franchiseRepository.findByLeagueIdOrderByCreatedAtAsc(leagueId);

        List<LeaderboardEntryResponse> entries = new ArrayList<>();

        for (Franchise f : franchises) {
            List<FranchiseMatchPoint> fmpList = franchiseMatchPointRepository.findByFranchiseIdOrderByCreatedAtDesc(f.getId());

            BigDecimal fmpPoints = fmpList.stream()
                    .map(FranchiseMatchPoint::getTotalPoints)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            BigDecimal manualPoints = playerDailyPointRepository.getTotalPointsByFranchiseId(f.getId());
            BigDecimal totalPoints = fmpPoints.add(manualPoints != null ? manualPoints : BigDecimal.ZERO);

            long matchesPlayed = fmpList.stream()
                    .map(p -> p.getMatch().getId())
                    .distinct()
                    .count();

            BigDecimal avgPts = matchesPlayed > 0
                    ? totalPoints.divide(BigDecimal.valueOf(matchesPlayed), 2, RoundingMode.HALF_UP)
                    : totalPoints;

            // Last match points
            BigDecimal lastMatchPts = BigDecimal.ZERO;
            if (!fmpList.isEmpty()) {
                UUID lastMatchId = fmpList.get(0).getMatch().getId();
                lastMatchPts = fmpList.stream()
                        .filter(p -> p.getMatch().getId().equals(lastMatchId))
                        .map(FranchiseMatchPoint::getTotalPoints)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);
            }

            // Top Scorer
            Map<UUID, BigDecimal> playerPointsMap = new HashMap<>();
            Map<UUID, Player> playerMap = new HashMap<>();
            for (FranchiseMatchPoint p : fmpList) {
                playerPointsMap.merge(p.getPlayer().getId(), p.getTotalPoints(), BigDecimal::add);
                playerMap.putIfAbsent(p.getPlayer().getId(), p.getPlayer());
            }

            // Also merge manual points for player
            List<PlayerDailyPoint> dailyPoints = playerDailyPointRepository.findByFranchiseIdOrderByPointsDateDesc(f.getId());
            for (PlayerDailyPoint pdp : dailyPoints) {
                playerPointsMap.merge(pdp.getPlayer().getId(), pdp.getPoints(), BigDecimal::add);
                playerMap.putIfAbsent(pdp.getPlayer().getId(), pdp.getPlayer());
            }

            Player topPlayer = null;
            BigDecimal topPoints = BigDecimal.ZERO;
            for (Map.Entry<UUID, BigDecimal> entry : playerPointsMap.entrySet()) {
                if (entry.getValue().compareTo(topPoints) > 0) {
                    topPoints = entry.getValue();
                    topPlayer = playerMap.get(entry.getKey());
                }
            }

            PlayerResponse topScorerResponse = topPlayer != null ? toPlayerResponse(topPlayer) : null;

            entries.add(LeaderboardEntryResponse.builder()
                    .franchise(toFranchiseResponse(f))
                    .totalPoints(totalPoints)
                    .matchesPlayed(matchesPlayed)
                    .averagePointsPerMatch(avgPts)
                    .lastMatchPoints(lastMatchPts)
                    .topScorer(topScorerResponse)
                    .topScorerPoints(topPoints)
                    .isLeader(false)
                    .isLastPlace(false)
                    .build());
        }

        // Sort descending by totalPoints
        entries.sort((a, b) -> b.getTotalPoints().compareTo(a.getTotalPoints()));

        for (int i = 0; i < entries.size(); i++) {
            LeaderboardEntryResponse e = entries.get(i);
            e.setRank(i + 1);
            if (i == 0) e.setIsLeader(true);
            if (i == entries.size() - 1 && entries.size() >= 2) e.setIsLastPlace(true);
        }

        // Treat Tracker (4th place / Last place)
        TreatTrackerResponse treatTracker = null;
        if (!entries.isEmpty()) {
            LeaderboardEntryResponse last = entries.get(entries.size() - 1);
            BigDecimal deficit = BigDecimal.ZERO;
            if (entries.size() >= 3) {
                LeaderboardEntryResponse third = entries.get(Math.min(2, entries.size() - 2));
                deficit = third.getTotalPoints().subtract(last.getTotalPoints()).max(BigDecimal.ZERO);
            }

            treatTracker = TreatTrackerResponse.builder()
                    .franchiseId(last.getFranchise().getId())
                    .franchiseName(last.getFranchise().getName())
                    .shortCode(last.getFranchise().getShortCode())
                    .ownerName(last.getFranchise().getOwnerName())
                    .ownerAvatarUrl(last.getFranchise().getOwnerAvatarUrl())
                    .pointsDeficitToThird(deficit)
                    .warningMessage(last.getFranchise().getOwnerName() + " is currently on the hook to treat the whole league!")
                    .penaltyTitle("Last-Rank Treat Tracker")
                    .penaltyDescription("CricAuction League Rule: Lowest-ranked franchise owner hosts the post-season victory treat for the league.")
                    .build();
        }

        return LeagueLeaderboardResponse.builder()
                .leagueId(league.getId())
                .leagueName(league.getName())
                .season(league.getSeason())
                .totalTeams(entries.size())
                .standings(entries)
                .treatTracker(treatTracker)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public TreatTrackerResponse getTreatTracker(UUID leagueId) {
        LeagueLeaderboardResponse leaderboard = getLeaderboard(leagueId);
        return leaderboard.getTreatTracker();
    }

    @Override
    public void broadcastLeaderboardUpdate(UUID leagueId) {
        try {
            LeagueLeaderboardResponse leaderboard = getLeaderboard(leagueId);
            messagingTemplate.convertAndSend("/topic/league/" + leagueId + "/leaderboard", leaderboard);
            messagingTemplate.convertAndSend("/topic/leagues/" + leagueId + "/leaderboard", leaderboard);
            log.info("Successfully broadcasted real-time leaderboard update for league {}", leagueId);
        } catch (Exception e) {
            log.error("Failed to broadcast leaderboard update for league {}: {}", leagueId, e.getMessage());
        }
    }

    @Override
    @Transactional(readOnly = true)
    public SeasonStatisticsResponse getSeasonStatistics(UUID leagueId) {
        League league = leagueRepository.findById(leagueId)
                .orElseThrow(() -> new ResourceNotFoundException("League not found with ID: " + leagueId));

        LeagueLeaderboardResponse lb = getLeaderboard(leagueId);
        List<LeaderboardEntryResponse> standings = lb.getStandings();

        List<FranchiseMatchPoint> allFmp = franchiseMatchPointRepository.findByLeagueId(leagueId);

        Set<UUID> matchIds = allFmp.stream().map(f -> f.getMatch().getId()).collect(Collectors.toSet());
        int totalMatchesScored = matchIds.size();

        // Get player performances for these matches
        List<MatchPlayerPerformance> allPerfs = matchIds.isEmpty() ? Collections.emptyList()
                : performanceRepository.findByMatchIdIn(matchIds);

        // Player aggregate stats
        Map<UUID, PlayerStatsAccumulator> playerStats = new HashMap<>();

        for (FranchiseMatchPoint fmp : allFmp) {
            UUID pId = fmp.getPlayer().getId();
            PlayerStatsAccumulator acc = playerStats.computeIfAbsent(pId, k -> new PlayerStatsAccumulator(fmp.getPlayer(), fmp.getFranchise()));
            acc.totalFantasyPoints = acc.totalFantasyPoints.add(fmp.getTotalPoints());
        }

        for (MatchPlayerPerformance perf : allPerfs) {
            UUID pId = perf.getPlayer().getId();
            PlayerStatsAccumulator acc = playerStats.get(pId);
            if (acc != null) {
                acc.matchesPlayed++;
                acc.totalRuns += (perf.getRunsScored() != null ? perf.getRunsScored() : 0);
                acc.totalBallsFaced += (perf.getBallsFaced() != null ? perf.getBallsFaced() : 0);
                acc.totalWickets += (perf.getWickets() != null ? perf.getWickets() : 0);
                acc.totalSixes += (perf.getSixes() != null ? perf.getSixes() : 0);
                acc.totalFours += (perf.getFours() != null ? perf.getFours() : 0);
                acc.totalMaidens += (perf.getMaidens() != null ? perf.getMaidens() : 0);
                if (perf.getOversBowled() != null) {
                    acc.totalOvers = acc.totalOvers.add(perf.getOversBowled());
                }
                acc.totalRunsConceded += (perf.getRunsConceded() != null ? perf.getRunsConceded() : 0);
                if (perf.getRunsScored() != null && perf.getRunsScored() >= 50 && perf.getRunsScored() < 100) acc.fifties++;
                if (perf.getRunsScored() != null && perf.getRunsScored() >= 100) acc.hundreds++;
            }
        }

        // 1. MVP Player (highest fantasy points)
        PlayerCapStat mvp = null;
        PlayerStatsAccumulator topMvp = playerStats.values().stream()
                .max(Comparator.comparing(a -> a.totalFantasyPoints))
                .orElse(null);
        if (topMvp != null && topMvp.totalFantasyPoints.compareTo(BigDecimal.ZERO) > 0) {
            mvp = toCapStat(topMvp, "MVP", topMvp.totalFantasyPoints);
        }

        // 2. Orange Cap (most runs)
        PlayerCapStat orangeCap = null;
        PlayerStatsAccumulator topRun = playerStats.values().stream()
                .filter(a -> a.totalRuns > 0)
                .max(Comparator.comparingInt(a -> a.totalRuns))
                .orElse(null);
        if (topRun != null) {
            orangeCap = toCapStat(topRun, "ORANGE", topRun.totalFantasyPoints);
        }

        // 3. Purple Cap (most wickets)
        PlayerCapStat purpleCap = null;
        PlayerStatsAccumulator topWicket = playerStats.values().stream()
                .filter(a -> a.totalWickets > 0)
                .max(Comparator.comparingInt(a -> a.totalWickets))
                .orElse(null);
        if (topWicket != null) {
            purpleCap = toCapStat(topWicket, "PURPLE", topWicket.totalFantasyPoints);
        }

        // 4. Maximum Sixes Award
        PlayerCapStat maxSixes = null;
        PlayerStatsAccumulator topSixes = playerStats.values().stream()
                .filter(a -> a.totalSixes > 0)
                .max(Comparator.comparingInt(a -> a.totalSixes))
                .orElse(null);
        if (topSixes != null) {
            maxSixes = toCapStat(topSixes, "SIXES", topSixes.totalFantasyPoints);
        }

        // Best Single Match Franchise & Player
        MatchRecordStat bestFranchiseMatch = null;
        MatchRecordStat bestPlayerMatch = null;

        // Group FMP by (franchiseId, matchId)
        Map<String, BigDecimal> franchiseMatchSum = new HashMap<>();
        Map<String, FranchiseMatchPoint> sampleFmp = new HashMap<>();
        for (FranchiseMatchPoint fmp : allFmp) {
            String key = fmp.getFranchise().getId() + "_" + fmp.getMatch().getId();
            franchiseMatchSum.merge(key, fmp.getTotalPoints(), BigDecimal::add);
            sampleFmp.putIfAbsent(key, fmp);

            if (bestPlayerMatch == null || fmp.getTotalPoints().compareTo(bestPlayerMatch.getPoints()) > 0) {
                bestPlayerMatch = MatchRecordStat.builder()
                        .title("Highest Individual Match Score")
                        .franchiseName(fmp.getFranchise().getName())
                        .franchiseShortCode(fmp.getFranchise().getShortCode())
                        .playerName(fmp.getPlayer().getFullName())
                        .matchNumber(fmp.getMatch().getMatchNumber())
                        .vsTeams(fmp.getMatch().getTeam1() + " vs " + fmp.getMatch().getTeam2())
                        .points(fmp.getTotalPoints())
                        .details(fmp.getIsCaptain() ? "Captain (2.0x Multiplier)" : (fmp.getIsViceCaptain() ? "Vice-Captain (1.5x Multiplier)" : "Base Points"))
                        .build();
            }
        }

        for (Map.Entry<String, BigDecimal> entry : franchiseMatchSum.entrySet()) {
            FranchiseMatchPoint sample = sampleFmp.get(entry.getKey());
            if (bestFranchiseMatch == null || entry.getValue().compareTo(bestFranchiseMatch.getPoints()) > 0) {
                bestFranchiseMatch = MatchRecordStat.builder()
                        .title("Highest Team Match Total")
                        .franchiseName(sample.getFranchise().getName())
                        .franchiseShortCode(sample.getFranchise().getShortCode())
                        .matchNumber(sample.getMatch().getMatchNumber())
                        .vsTeams(sample.getMatch().getTeam1() + " vs " + sample.getMatch().getTeam2())
                        .points(entry.getValue())
                        .details("Single match fantasy haul")
                        .build();
            }
        }

        // Totals
        int totalLeagueRuns = playerStats.values().stream().mapToInt(a -> a.totalRuns).sum();
        int totalLeagueWickets = playerStats.values().stream().mapToInt(a -> a.totalWickets).sum();
        int totalLeagueSixes = playerStats.values().stream().mapToInt(a -> a.totalSixes).sum();
        int totalLeagueFours = playerStats.values().stream().mapToInt(a -> a.totalFours).sum();
        BigDecimal totalLeaguePoints = allFmp.stream().map(FranchiseMatchPoint::getTotalPoints).reduce(BigDecimal.ZERO, BigDecimal::add);

        // Franchise stats
        List<FranchiseSeasonStat> franchiseSeasonStats = new ArrayList<>();
        for (LeaderboardEntryResponse entry : standings) {
            FranchiseResponse f = entry.getFranchise();
            List<FranchiseMatchPoint> fList = allFmp.stream()
                    .filter(p -> p.getFranchise().getId().equals(f.getId()))
                    .collect(Collectors.toList());

            // Captain contribution
            BigDecimal capPts = fList.stream()
                    .filter(p -> Boolean.TRUE.equals(p.getIsCaptain()) || Boolean.TRUE.equals(p.getIsViceCaptain()))
                    .map(FranchiseMatchPoint::getTotalPoints)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            // Recent match scores
            Map<UUID, BigDecimal> matchScoreMap = new LinkedHashMap<>();
            for (FranchiseMatchPoint p : fList) {
                matchScoreMap.merge(p.getMatch().getId(), p.getTotalPoints(), BigDecimal::add);
            }
            List<BigDecimal> recentScores = new ArrayList<>(matchScoreMap.values());
            BigDecimal highestMatchScore = recentScores.stream().max(BigDecimal::compareTo).orElse(BigDecimal.ZERO);

            // Runs, wickets, boundaries for players of this franchise
            Set<UUID> playerIds = fList.stream().map(p -> p.getPlayer().getId()).collect(Collectors.toSet());
            int fRuns = 0;
            int fWickets = 0;
            int fSixes = 0;
            int fFours = 0;
            for (UUID pId : playerIds) {
                PlayerStatsAccumulator acc = playerStats.get(pId);
                if (acc != null) {
                    fRuns += acc.totalRuns;
                    fWickets += acc.totalWickets;
                    fSixes += acc.totalSixes;
                    fFours += acc.totalFours;
                }
            }

            String threatLevel = "SAFE";
            if (entry.getRank() == 4) threatLevel = "CRITICAL";
            else if (entry.getRank() == 3) threatLevel = "HIGH";
            else if (entry.getRank() == 2) threatLevel = "MEDIUM";

            franchiseSeasonStats.add(FranchiseSeasonStat.builder()
                    .franchiseId(f.getId())
                    .franchiseName(f.getName())
                    .shortCode(f.getShortCode())
                    .ownerName(f.getOwnerName())
                    .logoUrl(f.getLogoUrl())
                    .rank(entry.getRank())
                    .totalPoints(entry.getTotalPoints())
                    .matchesPlayed(entry.getMatchesPlayed())
                    .totalRuns(fRuns)
                    .totalWickets(fWickets)
                    .totalSixes(fSixes)
                    .totalFours(fFours)
                    .captainPointsContribution(capPts)
                    .highestMatchScore(highestMatchScore)
                    .recentMatchScores(recentScores)
                    .treatThreatLevel(threatLevel)
                    .build());
        }

        // Head-to-Head matchups
        List<HeadToHeadMatchup> headToHead = new ArrayList<>();
        for (int i = 0; i < standings.size(); i++) {
            for (int j = i + 1; j < standings.size(); j++) {
                LeaderboardEntryResponse t1 = standings.get(i);
                LeaderboardEntryResponse t2 = standings.get(j);
                BigDecimal diff = t1.getTotalPoints().subtract(t2.getTotalPoints());

                headToHead.add(HeadToHeadMatchup.builder()
                        .team1Name(t1.getFranchise().getName())
                        .team1ShortCode(t1.getFranchise().getShortCode())
                        .team1Points(t1.getTotalPoints())
                        .team2Name(t2.getFranchise().getName())
                        .team2ShortCode(t2.getFranchise().getShortCode())
                        .team2Points(t2.getTotalPoints())
                        .leaderShortCode(diff.compareTo(BigDecimal.ZERO) >= 0 ? t1.getFranchise().getShortCode() : t2.getFranchise().getShortCode())
                        .leadPoints(diff.abs())
                        .build());
            }
        }

        return SeasonStatisticsResponse.builder()
                .leagueId(league.getId())
                .leagueName(league.getName())
                .season(league.getSeason())
                .totalMatchesScored(totalMatchesScored)
                .mvpPlayer(mvp)
                .orangeCap(orangeCap)
                .purpleCap(purpleCap)
                .maxSixes(maxSixes)
                .bestFranchiseMatch(bestFranchiseMatch)
                .bestPlayerMatch(bestPlayerMatch)
                .totalLeagueRuns(totalLeagueRuns)
                .totalLeagueWickets(totalLeagueWickets)
                .totalLeagueSixes(totalLeagueSixes)
                .totalLeagueFours(totalLeagueFours)
                .totalLeagueFantasyPoints(totalLeaguePoints)
                .franchiseStats(franchiseSeasonStats)
                .headToHead(headToHead)
                .build();
    }

    private PlayerCapStat toCapStat(PlayerStatsAccumulator acc, String type, BigDecimal totalPoints) {
        BigDecimal sr = acc.totalBallsFaced > 0
                ? BigDecimal.valueOf(((double) acc.totalRuns / acc.totalBallsFaced) * 100.0).setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        BigDecimal econ = acc.totalOvers.compareTo(BigDecimal.ZERO) > 0
                ? BigDecimal.valueOf((double) acc.totalRunsConceded).divide(acc.totalOvers, 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        return PlayerCapStat.builder()
                .player(toPlayerResponse(acc.player))
                .franchiseName(acc.franchise.getName())
                .franchiseShortCode(acc.franchise.getShortCode())
                .totalPoints(totalPoints)
                .totalRuns(acc.totalRuns)
                .totalWickets(acc.totalWickets)
                .totalSixes(acc.totalSixes)
                .totalFours(acc.totalFours)
                .strikeRate(sr)
                .economyRate(econ)
                .matchesPlayed(acc.matchesPlayed)
                .fifties(acc.fifties)
                .hundreds(acc.hundreds)
                .capType(type)
                .build();
    }

    private FranchiseResponse toFranchiseResponse(Franchise f) {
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
                .createdAt(f.getCreatedAt())
                .build();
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

    private static class PlayerStatsAccumulator {
        final Player player;
        final Franchise franchise;
        BigDecimal totalFantasyPoints = BigDecimal.ZERO;
        int matchesPlayed = 0;
        int totalRuns = 0;
        int totalBallsFaced = 0;
        int totalWickets = 0;
        int totalSixes = 0;
        int totalFours = 0;
        int totalMaidens = 0;
        BigDecimal totalOvers = BigDecimal.ZERO;
        int totalRunsConceded = 0;
        int fifties = 0;
        int hundreds = 0;

        PlayerStatsAccumulator(Player player, Franchise franchise) {
            this.player = player;
            this.franchise = franchise;
        }
    }
}
