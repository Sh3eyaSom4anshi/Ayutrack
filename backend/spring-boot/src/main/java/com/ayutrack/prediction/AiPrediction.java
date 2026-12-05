package com.ayutrack.prediction;

import com.ayutrack.clinicaltrial.ClinicalTrial;
import com.ayutrack.participant.Participant;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "ai_predictions")
public class AiPrediction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "request_id", nullable = false, unique = true, length = 100)
    private String requestId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "participant_id")
    private Participant participant;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "trial_id")
    private ClinicalTrial trial;

    @Enumerated(EnumType.STRING)
    @Column(name = "prediction_type", nullable = false, length = 60)
    private PredictionType predictionType;

    @Column(name = "model_name", nullable = false, length = 100)
    private String modelName;

    @Column(name = "model_version", length = 60)
    private String modelVersion;

    @Column(name = "prediction_timestamp", nullable = false)
    private Instant predictionTimestamp = Instant.now();

    @Column(name = "prediction_horizon_days")
    private Integer predictionHorizonDays;

    @Column(name = "predicted_class")
    private Integer predictedClass;

    @Column(name = "predicted_probability", precision = 7, scale = 4)
    private BigDecimal predictedProbability;

    @Column(name = "risk_score", precision = 6, scale = 2)
    private BigDecimal riskScore;

    @Column(name = "risk_category", length = 40)
    private String riskCategory;

    @Column(name = "actual_output_json", columnDefinition = "LONGTEXT")
    private String actualOutputJson;

    @Column(name = "explanation_json", columnDefinition = "LONGTEXT")
    private String explanationJson;

    @Column(name = "input_snapshot_json", columnDefinition = "LONGTEXT")
    private String inputSnapshotJson;

    @Enumerated(EnumType.STRING)
    @Column(name = "prediction_status", nullable = false, length = 30)
    private PredictionStatus predictionStatus;

    @Column(name = "error_details", columnDefinition = "TEXT")
    private String errorDetails;

    @Column(name = "requested_by_user_id")
    private Long requestedByUserId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public String getRequestId() { return requestId; }
    public void setRequestId(String requestId) { this.requestId = requestId; }
    public Participant getParticipant() { return participant; }
    public void setParticipant(Participant participant) { this.participant = participant; }
    public ClinicalTrial getTrial() { return trial; }
    public void setTrial(ClinicalTrial trial) { this.trial = trial; }
    public PredictionType getPredictionType() { return predictionType; }
    public void setPredictionType(PredictionType predictionType) { this.predictionType = predictionType; }
    public String getModelName() { return modelName; }
    public void setModelName(String modelName) { this.modelName = modelName; }
    public String getModelVersion() { return modelVersion; }
    public void setModelVersion(String modelVersion) { this.modelVersion = modelVersion; }
    public Instant getPredictionTimestamp() { return predictionTimestamp; }
    public void setPredictionTimestamp(Instant predictionTimestamp) { this.predictionTimestamp = predictionTimestamp; }
    public Integer getPredictionHorizonDays() { return predictionHorizonDays; }
    public void setPredictionHorizonDays(Integer predictionHorizonDays) { this.predictionHorizonDays = predictionHorizonDays; }
    public Integer getPredictedClass() { return predictedClass; }
    public void setPredictedClass(Integer predictedClass) { this.predictedClass = predictedClass; }
    public BigDecimal getPredictedProbability() { return predictedProbability; }
    public void setPredictedProbability(BigDecimal predictedProbability) { this.predictedProbability = predictedProbability; }
    public BigDecimal getRiskScore() { return riskScore; }
    public void setRiskScore(BigDecimal riskScore) { this.riskScore = riskScore; }
    public String getRiskCategory() { return riskCategory; }
    public void setRiskCategory(String riskCategory) { this.riskCategory = riskCategory; }
    public String getActualOutputJson() { return actualOutputJson; }
    public void setActualOutputJson(String actualOutputJson) { this.actualOutputJson = actualOutputJson; }
    public String getExplanationJson() { return explanationJson; }
    public void setExplanationJson(String explanationJson) { this.explanationJson = explanationJson; }
    public String getInputSnapshotJson() { return inputSnapshotJson; }
    public void setInputSnapshotJson(String inputSnapshotJson) { this.inputSnapshotJson = inputSnapshotJson; }
    public PredictionStatus getPredictionStatus() { return predictionStatus; }
    public void setPredictionStatus(PredictionStatus predictionStatus) { this.predictionStatus = predictionStatus; }
    public String getErrorDetails() { return errorDetails; }
    public void setErrorDetails(String errorDetails) { this.errorDetails = errorDetails; }
    public Long getRequestedByUserId() { return requestedByUserId; }
    public void setRequestedByUserId(Long requestedByUserId) { this.requestedByUserId = requestedByUserId; }
    public Instant getCreatedAt() { return createdAt; }
}
