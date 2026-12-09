package com.ayutrack.prediction;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AiPredictionRepository extends JpaRepository<AiPrediction, Long> {

    Optional<AiPrediction> findByRequestId(String requestId);

    Page<AiPrediction> findByParticipantId(Long participantId, Pageable pageable);

    Page<AiPrediction> findByTrialId(Long trialId, Pageable pageable);

    @Query("""
            SELECT p FROM AiPrediction p
            LEFT JOIN p.participant part
            LEFT JOIN p.trial tr
            WHERE (:participantId IS NULL OR part.id = :participantId)
              AND (:trialId IS NULL OR tr.id = :trialId)
              AND (:predictionType IS NULL OR p.predictionType = :predictionType)
              AND (:status IS NULL OR p.predictionStatus = :status)
              AND (:trialScoped = false OR (tr IS NOT NULL AND (tr.id IN :trialIds OR tr.createdByUserId = :userId)))
              AND (:siteScoped = false OR (part IS NOT NULL AND part.site.id IN :siteIds))
            """)
    Page<AiPrediction> search(
            @Param("participantId") Long participantId,
            @Param("trialId") Long trialId,
            @Param("predictionType") PredictionType predictionType,
            @Param("status") PredictionStatus status,
            @Param("trialScoped") boolean trialScoped,
            @Param("trialIds") List<Long> trialIds,
            @Param("userId") Long userId,
            @Param("siteScoped") boolean siteScoped,
            @Param("siteIds") List<Long> siteIds,
            Pageable pageable
    );
}
