package com.dpl.service;

import com.dpl.dto.match.MatchPerformanceDto;
import com.dpl.entity.MatchPlayerPerformance;
import com.dpl.entity.ScoringRule;
import com.dpl.repository.ScoringRuleRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.LinkedHashMap;
import java.util.Map;

@Slf4j
@Component
@RequiredArgsConstructor
public class FantasyScoringEngine {

    private final ScoringRuleRepository scoringRuleRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public record CalculationResult(BigDecimal totalPoints, Map<String, BigDecimal> breakdown, String breakdownJson) {}

    public CalculationResult calculatePoints(MatchPerformanceDto perf) {
        Map<String, BigDecimal> breakdown = new LinkedHashMap<>();
        BigDecimal total = BigDecimal.ZERO;

        Map<String, BigDecimal> rules = loadRulesMap();

        // 1. Batting Runs
        if (perf.getRunsScored() > 0) {
            BigDecimal runPts = BigDecimal.valueOf(perf.getRunsScored()).multiply(getRuleVal(rules, "RUN", 1.0));
            breakdown.put("Runs (" + perf.getRunsScored() + ")", runPts);
            total = total.add(runPts);
        }

        // 2. Boundaries (4s)
        if (perf.getFours() > 0) {
            BigDecimal fourPts = BigDecimal.valueOf(perf.getFours()).multiply(getRuleVal(rules, "BOUNDARY_FOUR", 1.0));
            breakdown.put("Boundaries (" + perf.getFours() + "x4)", fourPts);
            total = total.add(fourPts);
        }

        // 3. Sixes (6s)
        if (perf.getSixes() > 0) {
            BigDecimal sixPts = BigDecimal.valueOf(perf.getSixes()).multiply(getRuleVal(rules, "BOUNDARY_SIX", 2.0));
            breakdown.put("Sixes (" + perf.getSixes() + "x6)", sixPts);
            total = total.add(sixPts);
        }

        // 4. Batting Milestones (Mutually exclusive: Century > Half-Century > 30 Runs)
        if (perf.getRunsScored() >= 100) {
            BigDecimal centBonus = getRuleVal(rules, "CENTURY_BONUS", 16.0);
            breakdown.put("Century Bonus (100+ Runs)", centBonus);
            total = total.add(centBonus);
        } else if (perf.getRunsScored() >= 50) {
            BigDecimal fiftyBonus = getRuleVal(rules, "HALF_CENTURY_BONUS", 8.0);
            breakdown.put("Half-Century Bonus (50+ Runs)", fiftyBonus);
            total = total.add(fiftyBonus);
        } else if (perf.getRunsScored() >= 30) {
            BigDecimal thirtyBonus = getRuleVal(rules, "THIRTY_RUNS_BONUS", 4.0);
            breakdown.put("30-Runs Bonus", thirtyBonus);
            total = total.add(thirtyBonus);
        }

        // 5. Duck Penalty (dismissed for 0)
        if (Boolean.TRUE.equals(perf.getIsOut()) && perf.getRunsScored() == 0 && perf.getBallsFaced() > 0) {
            BigDecimal duckPenalty = getRuleVal(rules, "DUCK_PENALTY", -2.0);
            breakdown.put("Duck Penalty", duckPenalty);
            total = total.add(duckPenalty);
        }

        // 6. Strike Rate (min 10 balls faced)
        if (perf.getBallsFaced() >= 10) {
            double sr = ((double) perf.getRunsScored() / perf.getBallsFaced()) * 100.0;
            if (sr > 170.0) {
                BigDecimal srPts = getRuleVal(rules, "SR_ABOVE_170", 6.0);
                breakdown.put("Strike Rate > 170 (" + String.format("%.1f", sr) + ")", srPts);
                total = total.add(srPts);
            } else if (sr >= 150.0) {
                BigDecimal srPts = getRuleVal(rules, "SR_150_TO_170", 4.0);
                breakdown.put("Strike Rate 150-170 (" + String.format("%.1f", sr) + ")", srPts);
                total = total.add(srPts);
            } else if (sr >= 130.0) {
                BigDecimal srPts = getRuleVal(rules, "SR_130_TO_149", 2.0);
                breakdown.put("Strike Rate 130-149.9 (" + String.format("%.1f", sr) + ")", srPts);
                total = total.add(srPts);
            } else if (sr <= 50.0) {
                BigDecimal srPts = getRuleVal(rules, "SR_BELOW_50", -6.0);
                breakdown.put("Strike Rate < 50 (" + String.format("%.1f", sr) + ")", srPts);
                total = total.add(srPts);
            } else if (sr < 60.0) {
                BigDecimal srPts = getRuleVal(rules, "SR_50_TO_59", -4.0);
                breakdown.put("Strike Rate 50-59.9 (" + String.format("%.1f", sr) + ")", srPts);
                total = total.add(srPts);
            } else if (sr <= 70.0) {
                BigDecimal srPts = getRuleVal(rules, "SR_60_TO_70", -2.0);
                breakdown.put("Strike Rate 60-70 (" + String.format("%.1f", sr) + ")", srPts);
                total = total.add(srPts);
            }
        }

        // 7. Bowling Wickets
        if (perf.getWickets() > 0) {
            BigDecimal wktPts = BigDecimal.valueOf(perf.getWickets()).multiply(getRuleVal(rules, "WICKET", 25.0));
            breakdown.put("Wickets (" + perf.getWickets() + ")", wktPts);
            total = total.add(wktPts);
        }

        // 8. LBW / Bowled bonus
        if (perf.getLbwBowledCount() > 0) {
            BigDecimal lbwPts = BigDecimal.valueOf(perf.getLbwBowledCount()).multiply(getRuleVal(rules, "LBW_BOWLED_BONUS", 8.0));
            breakdown.put("LBW/Bowled Bonus (" + perf.getLbwBowledCount() + ")", lbwPts);
            total = total.add(lbwPts);
        }

        // 9. Bowling Haul Bonuses
        if (perf.getWickets() >= 5) {
            BigDecimal fiveWkts = getRuleVal(rules, "FIVE_WICKET_BONUS", 16.0);
            breakdown.put("5-Wicket Haul Bonus", fiveWkts);
            total = total.add(fiveWkts);
        } else if (perf.getWickets() == 4) {
            BigDecimal fourWkts = getRuleVal(rules, "FOUR_WICKET_BONUS", 8.0);
            breakdown.put("4-Wicket Haul Bonus", fourWkts);
            total = total.add(fourWkts);
        } else if (perf.getWickets() == 3) {
            BigDecimal threeWkts = getRuleVal(rules, "THREE_WICKET_BONUS", 4.0);
            breakdown.put("3-Wicket Haul Bonus", threeWkts);
            total = total.add(threeWkts);
        }

        // 10. Maiden Overs
        if (perf.getMaidens() > 0) {
            BigDecimal maidenPts = BigDecimal.valueOf(perf.getMaidens()).multiply(getRuleVal(rules, "MAIDEN_OVER", 12.0));
            breakdown.put("Maiden Overs (" + perf.getMaidens() + ")", maidenPts);
            total = total.add(maidenPts);
        }

        // 11. Economy Rate (min 2 overs bowled)
        if (perf.getOversBowled() != null && perf.getOversBowled().compareTo(BigDecimal.valueOf(2.0)) >= 0) {
            double overs = perf.getOversBowled().doubleValue();
            double econ = perf.getRunsConceded() / overs;
            if (econ < 5.0) {
                BigDecimal econPts = getRuleVal(rules, "ECONOMY_BELOW_5", 6.0);
                breakdown.put("Economy < 5.0 (" + String.format("%.2f", econ) + ")", econPts);
                total = total.add(econPts);
            } else if (econ < 6.0) {
                BigDecimal econPts = getRuleVal(rules, "ECONOMY_5_TO_6", 4.0);
                breakdown.put("Economy 5.0-5.99 (" + String.format("%.2f", econ) + ")", econPts);
                total = total.add(econPts);
            } else if (econ <= 7.0) {
                BigDecimal econPts = getRuleVal(rules, "ECONOMY_6_TO_7", 2.0);
                breakdown.put("Economy 6.0-7.0 (" + String.format("%.2f", econ) + ")", econPts);
                total = total.add(econPts);
            } else if (econ > 12.0) {
                BigDecimal econPts = getRuleVal(rules, "ECONOMY_ABOVE_12", -6.0);
                breakdown.put("Economy > 12.0 (" + String.format("%.2f", econ) + ")", econPts);
                total = total.add(econPts);
            } else if (econ >= 11.1) {
                BigDecimal econPts = getRuleVal(rules, "ECONOMY_11_TO_12", -4.0);
                breakdown.put("Economy 11.1-12.0 (" + String.format("%.2f", econ) + ")", econPts);
                total = total.add(econPts);
            } else if (econ >= 10.0) {
                BigDecimal econPts = getRuleVal(rules, "ECONOMY_10_TO_11", -2.0);
                breakdown.put("Economy 10.0-11.0 (" + String.format("%.2f", econ) + ")", econPts);
                total = total.add(econPts);
            }
        }

        // 12. Fielding Catches
        if (perf.getCatches() > 0) {
            BigDecimal catchPts = BigDecimal.valueOf(perf.getCatches()).multiply(getRuleVal(rules, "CATCH", 8.0));
            breakdown.put("Catches (" + perf.getCatches() + ")", catchPts);
            total = total.add(catchPts);

            if (perf.getCatches() >= 3) {
                BigDecimal threeCatch = getRuleVal(rules, "THREE_CATCH_BONUS", 4.0);
                breakdown.put("3-Catch Bonus", threeCatch);
                total = total.add(threeCatch);
            }
        }

        // 13. Stumpings
        if (perf.getStumpings() > 0) {
            BigDecimal stumpingPts = BigDecimal.valueOf(perf.getStumpings()).multiply(getRuleVal(rules, "STUMPING", 12.0));
            breakdown.put("Stumpings (" + perf.getStumpings() + ")", stumpingPts);
            total = total.add(stumpingPts);
        }

        // 14. Run Outs
        if (perf.getRunOuts() > 0) {
            BigDecimal runOutPts = BigDecimal.valueOf(perf.getRunOuts()).multiply(getRuleVal(rules, "RUN_OUT", 12.0));
            breakdown.put("Run Outs (" + perf.getRunOuts() + ")", runOutPts);
            total = total.add(runOutPts);
        }

        String json = "{}";
        try {
            json = objectMapper.writeValueAsString(breakdown);
        } catch (JsonProcessingException e) {
            log.error("Failed to serialize breakdown json", e);
        }

        return new CalculationResult(total.setScale(2, RoundingMode.HALF_UP), breakdown, json);
    }

    private Map<String, BigDecimal> loadRulesMap() {
        Map<String, BigDecimal> map = new LinkedHashMap<>();
        for (ScoringRule r : scoringRuleRepository.findByIsActiveTrue()) {
            map.put(r.getRuleCode(), r.getPoints());
        }
        return map;
    }

    private BigDecimal getRuleVal(Map<String, BigDecimal> rules, String key, double defaultVal) {
        return rules.getOrDefault(key, BigDecimal.valueOf(defaultVal));
    }
}
