package com.dpl.controller;

import com.dpl.dto.common.ApiResponse;
import com.dpl.entity.ScoringRule;
import com.dpl.repository.ScoringRuleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/scoring-rules")
@RequiredArgsConstructor
public class ScoringRuleController {

    private final ScoringRuleRepository scoringRuleRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<List<ScoringRule>>> getScoringRules() {
        List<ScoringRule> rules = scoringRuleRepository.findByIsActiveTrue();
        return ResponseEntity.ok(ApiResponse.success(rules));
    }
}
