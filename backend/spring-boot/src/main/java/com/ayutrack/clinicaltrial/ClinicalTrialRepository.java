package com.ayutrack.clinicaltrial;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ClinicalTrialRepository extends JpaRepository<ClinicalTrial, Long> {

    Optional<ClinicalTrial> findByIdAndDeletedFalse(Long id);
    Optional<ClinicalTrial> findByTrialCodeAndDeletedFalse(String trialCode);
    boolean existsByTrialCode(String trialCode);
    boolean existsByProtocolNumber(String protocolNumber);

    @Query("""
            SELECT t FROM ClinicalTrial t
            WHERE t.deleted = false
              AND (:status IS NULL OR t.status = :status)
              AND (:phase IS NULL OR LOWER(t.phase) = LOWER(:phase))
              AND (:search IS NULL OR LOWER(t.trialTitle) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(t.trialCode) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(t.protocolNumber) LIKE LOWER(CONCAT('%', :search, '%')))
              AND (:trialScoped = false OR t.id IN :trialIds OR t.createdByUserId = :userId)
            """)
    Page<ClinicalTrial> searchTrials(
            @Param("search") String search,
            @Param("status") TrialStatus status,
            @Param("phase") String phase,
            @Param("trialScoped") boolean trialScoped,
            @Param("trialIds") List<Long> trialIds,
            @Param("userId") Long userId,
            Pageable pageable
    );
}
