package com.dpl.repository;

import com.dpl.entity.CaptainNomination;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface CaptainNominationRepository extends JpaRepository<CaptainNomination, UUID> {
    Optional<CaptainNomination> findByFranchiseId(UUID franchiseId);
    boolean existsByFranchiseId(UUID franchiseId);
    void deleteByFranchiseId(UUID franchiseId);
}
