package com.dpl.repository;

import com.dpl.entity.IplMatch;
import com.dpl.enums.MatchStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface IplMatchRepository extends JpaRepository<IplMatch, UUID> {
    List<IplMatch> findBySeasonOrderByMatchNumberAsc(String season);
    List<IplMatch> findByStatusOrderByMatchDateAsc(MatchStatus status);
    Optional<IplMatch> findByMatchNumberAndSeason(Integer matchNumber, String season);
}
