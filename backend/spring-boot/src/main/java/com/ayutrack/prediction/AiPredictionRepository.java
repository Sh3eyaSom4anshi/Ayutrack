package com.ayutrack.prediction;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface AiPredictionRepository extends JpaRepository<AiPrediction, Long> {

    Optional<AiPrediction> findByRequestId(String requestId);

    Page<AiPrediction> findByParticipantId(Long participantId, Pageable pageable);

    Page<AiPrediction> findByTrialId(Long trialId, Pageable pageable);

    @Query("""
            SELECT p FROM AiPrediction p
            WHERE (:participantId IS NULL OR p.participant.id = :participantId)
              AND (:trialId IS NULL OR p.trial.id = :trialId)
              AND (:predictionType IS NULL OR p.predictionType = :predictionType)
              AND (:status IS NULL OR p.predictionStatus = :status)
            """)
    Page<AiPrediction> search(
            @Param("participantId") Long participantId,
            @Param("trialId") Long trialId,
            @Param("predictionType") PredictionType predictionType,
            @Param("status") PredictionStatus status,
            Pageable pageable
    );
}
