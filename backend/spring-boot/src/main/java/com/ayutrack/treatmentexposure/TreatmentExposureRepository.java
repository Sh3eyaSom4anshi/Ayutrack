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
    List<TreatmentExposure> findByParticipantIdOrderByStartDateDesc(Long participantId);
    Page<TreatmentExposure> findByParticipantId(Long participantId, Pageable pageable);
    Page<TreatmentExposure> findByTrialId(Long trialId, Pageable pageable);

    @Query("""
            SELECT e FROM TreatmentExposure e
            WHERE (:trialId IS NULL OR e.trial.id = :trialId)
              AND (:participantId IS NULL OR e.participant.id = :participantId)
              AND (:trialScoped = false OR e.trial.id IN :trialIds OR e.trial.createdByUserId = :userId)
              AND (:siteScoped = false OR e.participant.site.id IN :siteIds)
            """)
    Page<TreatmentExposure> searchExposures(
            @Param("trialId") Long trialId,
            @Param("participantId") Long participantId,
            @Param("trialScoped") boolean trialScoped,
            @Param("trialIds") List<Long> trialIds,
            @Param("userId") Long userId,
            @Param("siteScoped") boolean siteScoped,
            @Param("siteIds") List<Long> siteIds,
            Pageable pageable
    );
}
