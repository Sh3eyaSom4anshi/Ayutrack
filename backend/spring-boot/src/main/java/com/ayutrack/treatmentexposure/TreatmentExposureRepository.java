package com.ayutrack.treatmentexposure;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface TreatmentExposureRepository extends JpaRepository<TreatmentExposure, Long> {
    Optional<TreatmentExposure> findByExposureCode(String exposureCode);
    boolean existsByExposureCode(String exposureCode);
    boolean existsByProductId(Long productId);
    List<TreatmentExposure> findByParticipantIdOrderByStartDateDesc(Long participantId);
    Page<TreatmentExposure> findByParticipantId(Long participantId, Pageable pageable);
    Page<TreatmentExposure> findByTrialId(Long trialId, Pageable pageable);

    @Query("""
            SELECT e FROM TreatmentExposure e
            WHERE (:trialId IS NULL OR e.trial.id = :trialId)
              AND (:participantId IS NULL OR e.participant.id = :participantId)
              AND (:status IS NULL OR e.exposureStatus = :status)
            """)
    Page<TreatmentExposure> searchExposures(
            @Param("trialId") Long trialId,
            @Param("participantId") Long participantId,
            @Param("status") ExposureStatus status,
            Pageable pageable
    );
}
