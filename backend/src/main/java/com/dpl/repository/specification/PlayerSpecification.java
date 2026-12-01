package com.dpl.repository.specification;

import com.dpl.dto.player.PlayerFilterRequest;
import com.dpl.entity.Player;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

public class PlayerSpecification {

    public static Specification<Player> filterBy(PlayerFilterRequest filter) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (filter.getQuery() != null && !filter.getQuery().trim().isEmpty()) {
                String searchPattern = "%" + filter.getQuery().trim().toLowerCase() + "%";
                Predicate nameMatch = cb.like(cb.lower(root.get("fullName")), searchPattern);
                Predicate countryMatch = cb.like(cb.lower(root.get("country")), searchPattern);
                predicates.add(cb.or(nameMatch, countryMatch));
            }

            if (filter.getRole() != null) {
                predicates.add(cb.equal(root.get("playerRole"), filter.getRole()));
            }

            if (filter.getIplTeam() != null && !filter.getIplTeam().trim().isEmpty() && !filter.getIplTeam().equalsIgnoreCase("ALL")) {
                predicates.add(cb.equal(cb.upper(root.get("iplTeam")), filter.getIplTeam().trim().toUpperCase()));
            }

            if (filter.getCountry() != null && !filter.getCountry().trim().isEmpty() && !filter.getCountry().equalsIgnoreCase("ALL")) {
                predicates.add(cb.equal(cb.lower(root.get("country")), filter.getCountry().trim().toLowerCase()));
            }

            if (filter.getIsOverseas() != null) {
                predicates.add(cb.equal(root.get("isOverseas"), filter.getIsOverseas()));
            }

            if (filter.getMinPrice() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("basePriceCr"), filter.getMinPrice()));
            }

            if (filter.getMaxPrice() != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("basePriceCr"), filter.getMaxPrice()));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
