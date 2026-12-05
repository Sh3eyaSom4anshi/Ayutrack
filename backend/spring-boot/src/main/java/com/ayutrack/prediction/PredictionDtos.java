package com.ayutrack.prediction;

import com.ayutrack.aiintegration.AiClientDtos;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public class PredictionDtos {

    public record SaeRiskPredictionRequest(
            @NotNull Long participantId,
            LocalDate predictionDate,
            @Min(1) @Max(365) Integer predictionHorizonDays,
            Boolean includeExplanation,
            @Min(1) @Max(18) Integer topNExplanations
    ) {}

    public record TrialPredictionRequest(
            @NotNull Long trialId,
            Boolean includeExplanation,
            @Min(1) @Max(6) Integer topNExplanations
    ) {}

    public record ShapExplainRequest(
            @NotBlank String recordId,
            @NotBlank String modelName,
            @NotNull Map<String, Object> features,
            @Min(1) @Max(18) Integer topN
    ) {}

    public record WhatIfRequest(
            @NotBlank String trialCode,
            double recruitmentBoostPct,
            double overdueReductionPct,
            int addTier1Sites
    ) {}

    public record FederatedSimulateRequest(
            List<String> clientSiteIds,
            @Min(1) @Max(20) Integer numRounds
    ) {}

    public record PredictionResponse(
            Long id,
            String requestId,
            Long participantId,
            String participantCode,
            Long trialId,
            String trialCode,
            PredictionType predictionType,
            String modelName,
            String modelVersion,
            Instant predictionTimestamp,
            Integer predictionHorizonDays,
            Integer predictedClass,
            BigDecimal predictedProbability,
            BigDecimal riskScore,
            String riskCategory,
            PredictionStatus predictionStatus,
            List<String> explanation,
            List<AiClientDtos.FeatureContributionDto> featureContributions,
            String actualOutputJson,
            String errorDetails,
            String disclaimer
    ) {
        public static PredictionResponse from(
                AiPrediction entity,
                List<String> explanation,
                List<AiClientDtos.FeatureContributionDto> contributions,
                String disclaimer
        ) {
            return new PredictionResponse(
                    entity.getId(),
                    entity.getRequestId(),
                    entity.getParticipant() != null ? entity.getParticipant().getId() : null,
                    entity.getParticipant() != null ? entity.getParticipant().getParticipantCode() : null,
                    entity.getTrial() != null ? entity.getTrial().getId() : null,
                    entity.getTrial() != null ? entity.getTrial().getTrialCode() : null,
                    entity.getPredictionType(),
                    entity.getModelName(),
                    entity.getModelVersion(),
                    entity.getPredictionTimestamp(),
                    entity.getPredictionHorizonDays(),
                    entity.getPredictedClass(),
                    entity.getPredictedProbability(),
                    entity.getRiskScore(),
                    entity.getRiskCategory(),
                    entity.getPredictionStatus(),
                    explanation,
                    contributions,
                    entity.getActualOutputJson(),
                    entity.getErrorDetails(),
                    disclaimer
            );
        }
    }
}
