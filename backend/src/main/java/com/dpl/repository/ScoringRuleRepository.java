package com.dpl.repository;

import com.dpl.entity.ScoringRule;
import com.dpl.enums.RuleCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ScoringRuleRepository extends JpaRepository<ScoringRule, String> {
    List<ScoringRule> findByIsActiveTrue();
    List<ScoringRule> findByCategoryAndIsActiveTrue(RuleCategory category);
}
