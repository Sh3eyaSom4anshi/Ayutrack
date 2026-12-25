package com.ayutrack.aiintegration;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;
import java.util.Map;

public class AiClientDtos {

    public record SaeRiskV3AiRequest(
            @JsonProperty("record_id") String recordId,
            Integer age,
            @JsonProperty("medical_history_score") Integer medicalHistoryScore,
            @JsonProperty("previous_adverse_events") Integer previousAdverseEvents,
            @JsonProperty("previous_serious_events") Integer previousSeriousEvents,
            @JsonProperty("visit_missed_count") Integer visitMissedCount,
            @JsonProperty("days_since_last_visit") Integer daysSinceLastVisit,
            @JsonProperty("current_medication_risk") Integer currentMedicationRisk,
            @JsonProperty("is_exposed_at_pred_date") Integer isExposedAtPredDate,
            @JsonProperty("actual_dose") Double actualDose,
            @JsonProperty("exposure_duration_days") Integer exposureDurationDays,
            @JsonProperty("prior_dose_modification") Integer priorDoseModification,
            @JsonProperty("prior_treatment_interruption") Integer priorTreatmentInterruption,
            @JsonProperty("concomitant_medication_count") Integer concomitantMedicationCount,
            @JsonProperty("is_control_or_placebo") Integer isControlOrPlacebo,
            @JsonProperty("product_category") String productCategory,
            @JsonProperty("formulation_type") String formulationType,
            @JsonProperty("administration_route") String administrationRoute,
            String frequency,
            @JsonProperty("prediction_horizon_days") Integer predictionHorizonDays,
            @JsonProperty("include_explanation") boolean includeExplanation,
            @JsonProperty("top_n_explanations") int topNExplanations
    ) {}

    public record SaeRiskV1AiRequest(
            @JsonProperty("record_id") String recordId,
            Integer age,
            @JsonProperty("medical_history_score") Integer medicalHistoryScore,
            @JsonProperty("previous_adverse_events") Integer previousAdverseEvents,
            @JsonProperty("previous_serious_events") Integer previousSeriousEvents,
            @JsonProperty("visit_missed_count") Integer visitMissedCount,
            @JsonProperty("days_since_last_visit") Integer daysSinceLastVisit,
            @JsonProperty("current_medication_risk") Integer currentMedicationRisk,
            @JsonProperty("include_explanation") boolean includeExplanation,
            @JsonProperty("top_n_explanations") int topNExplanations
    ) {}

    public record TrialDelayAiRequest(
            @JsonProperty("record_id") String recordId,
            @JsonProperty("recruitment_rate") Double recruitmentRate,
            @JsonProperty("number_of_sites") Integer numberOfSites,
            @JsonProperty("mean_site_activation_delay") Double meanSiteActivationDelay,
            @JsonProperty("protocol_deviations") Integer protocolDeviations,
            @JsonProperty("visit_completion_rate") Double visitCompletionRate,
            @JsonProperty("overdue_visits") Integer overdueVisits,
            @JsonProperty("include_explanation") boolean includeExplanation,
            @JsonProperty("top_n_explanations") int topNExplanations
    ) {}

    public record RecruitmentAiRequest(
            @JsonProperty("record_id") String recordId,
            @JsonProperty("recruitment_rate") Double recruitmentRate,
            @JsonProperty("number_of_sites") Integer numberOfSites,
            @JsonProperty("mean_site_activation_delay") Double meanSiteActivationDelay,
            @JsonProperty("include_explanation") boolean includeExplanation,
            @JsonProperty("top_n_explanations") int topNExplanations
    ) {}

    public record ShapExplainAiRequest(
            @JsonProperty("record_id") String recordId,
            @JsonProperty("model_name") String modelName,
            Map<String, Object> features,
            @JsonProperty("top_n") int topN
    ) {}

    public record FeatureContributionDto(
            String feature,
            String description,
            Object value,
            @JsonProperty("shap_value") Double shapValue,
            String direction
    ) {}

    public record AiPredictionClientResponse(
            @JsonProperty("request_id") String requestId,
            @JsonProperty("record_id") String recordId,
            @JsonProperty("model_name") String modelName,
            @JsonProperty("model_version") String modelVersion,
            @JsonProperty("prediction_type") String predictionType,
            @JsonProperty("prediction_horizon_days") Integer predictionHorizonDays,
            @JsonProperty("predicted_class") Integer predictedClass,
            @JsonProperty("predicted_probability") Double predictedProbability,
            @JsonProperty("risk_score") Double riskScore,
            @JsonProperty("risk_category") String riskCategory,
            @JsonProperty("shap_available") boolean shapAvailable,
            List<String> explanation,
            @JsonProperty("feature_contributions") List<FeatureContributionDto> featureContributions,
            String disclaimer,
            String timestamp
    ) {}

    public record ShapExplainClientResponse(
            @JsonProperty("request_id") String requestId,
            @JsonProperty("record_id") String recordId,
            @JsonProperty("model_name") String modelName,
            @JsonProperty("model_version") String modelVersion,
            List<String> explanation,
            @JsonProperty("feature_contributions") List<FeatureContributionDto> featureContributions,
            @JsonProperty("explanation_method") String explanationMethod,
            String disclaimer,
            String timestamp
    ) {}

    public record LiveDigitalTwinComputeRequest(
            @JsonProperty("trial_code") String trialCode,
            @JsonProperty("trial_title") String trialTitle,
            @JsonProperty("planned_participants") int plannedParticipants,
            @JsonProperty("enrolled_participants") int enrolledParticipants,
            @JsonProperty("recruitment_rate") double recruitmentRate,
            @JsonProperty("active_sites") int activeSites,
            @JsonProperty("visit_completion_rate") double visitCompletionRate,
            @JsonProperty("total_visits") int totalVisits,
            @JsonProperty("overdue_visits") int overdueVisits,
            @JsonProperty("protocol_deviations") int protocolDeviations,
            @JsonProperty("mean_site_activation_delay") double meanSiteActivationDelay,
            @JsonProperty("adverse_events_count") int adverseEventsCount,
            @JsonProperty("serious_adverse_events") int seriousAdverseEvents
    ) {}

    public record WhatIfSimulationAiRequest(
            @JsonProperty("trial_id") String trialId,
            @JsonProperty("recruitment_boost_pct") double recruitmentBoostPct,
            @JsonProperty("overdue_reduction_pct") double overdueReductionPct,
            @JsonProperty("add_tier1_sites") int addTier1Sites,
            @JsonProperty("live_metrics") LiveDigitalTwinComputeRequest liveMetrics
    ) {}

    public record FederatedSimulateAiRequest(
            @JsonProperty("client_site_ids") List<String> clientSiteIds,
            @JsonProperty("num_rounds") int numRounds
    ) {}
}
