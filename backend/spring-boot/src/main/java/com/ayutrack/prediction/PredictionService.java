package com.ayutrack.prediction;

import com.ayutrack.adverseevent.AdverseEvent;
import com.ayutrack.adverseevent.AdverseEventRepository;
import com.ayutrack.aiintegration.AiClientDtos;
import com.ayutrack.aiintegration.AiServiceClient;
import com.ayutrack.audit.AuditLogService;
import com.ayutrack.clinicaltrial.ClinicalTrial;
import com.ayutrack.clinicaltrial.ClinicalTrialService;
import com.ayutrack.common.PageResponse;
import com.ayutrack.exception.AiServiceException;
import com.ayutrack.exception.ResourceNotFoundException;
import com.ayutrack.participant.Participant;
import com.ayutrack.participant.ParticipantService;
import com.ayutrack.security.AccessScopeService;
import com.ayutrack.security.SecurityUtils;
import com.ayutrack.treatmentexposure.ConcomitantMedication;
import com.ayutrack.treatmentexposure.ConcomitantMedicationRepository;
import com.ayutrack.treatmentexposure.TreatmentExposure;
import com.ayutrack.treatmentexposure.TreatmentExposureRepository;
import com.ayutrack.visit.Visit;
import com.ayutrack.visit.VisitRepository;
import com.ayutrack.visit.VisitStatus;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.MDC;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class PredictionService {

    private final AiPredictionRepository predictionRepository;
    private final PredictionPersistenceHelper persistenceHelper;
    private final AiServiceClient aiServiceClient;
    private final ParticipantService participantService;
    private final ClinicalTrialService trialService;
    private final AdverseEventRepository aeRepository;
    private final VisitRepository visitRepository;
    private final TreatmentExposureRepository exposureRepository;
    private final ConcomitantMedicationRepository conMedRepository;
    private final AuditLogService auditLogService;
    private final ObjectMapper objectMapper;
    private final AccessScopeService accessScopeService;

    public PredictionService(
            AiPredictionRepository predictionRepository,
            PredictionPersistenceHelper persistenceHelper,
            AiServiceClient aiServiceClient,
            ParticipantService participantService,
            ClinicalTrialService trialService,
            AdverseEventRepository aeRepository,
            VisitRepository visitRepository,
            TreatmentExposureRepository exposureRepository,
            ConcomitantMedicationRepository conMedRepository,
            AuditLogService auditLogService,
            ObjectMapper objectMapper,
            AccessScopeService accessScopeService
    ) {
        this.predictionRepository = predictionRepository;
        this.persistenceHelper = persistenceHelper;
        this.aiServiceClient = aiServiceClient;
        this.participantService = participantService;
        this.trialService = trialService;
        this.aeRepository = aeRepository;
        this.visitRepository = visitRepository;
        this.exposureRepository = exposureRepository;
        this.conMedRepository = conMedRepository;
        this.auditLogService = auditLogService;
        this.objectMapper = objectMapper;
        this.accessScopeService = accessScopeService;
    }

    @Transactional
    public PredictionDtos.PredictionResponse predictSaeRiskV3(PredictionDtos.SaeRiskPredictionRequest req) {
        String requestId = resolveRequestId();
        Optional<AiPrediction> existing = checkIdempotentSuccess(requestId);
        if (existing.isPresent()) {
            return toResponse(existing.get());
        }

        Participant participant = participantService.findEntity(req.participantId());
        ClinicalTrial trial = participant.getTrial();
        accessScopeService.assertCanAccessTrialAndSite(
                trial.getId(), trial.getCreatedByUserId(), participant.getSite().getId()
        );
        LocalDate predDate = req.predictionDate() != null ? req.predictionDate() : LocalDate.now();
        int horizon = req.predictionHorizonDays() != null ? req.predictionHorizonDays() : 30;
        boolean includeExp = req.includeExplanation() == null || req.includeExplanation();
        int topN = req.topNExplanations() != null ? req.topNExplanations() : 5;

        AiClientDtos.SaeRiskV3AiRequest aiRequest = buildSaeV3Request(participant, predDate, horizon, includeExp, topN);
        return executeAndPersist(
                requestId,
                participant,
                trial,
                PredictionType.SAE_RISK_V3,
                "safety_signal_v3",
                horizon,
                aiRequest,
                () -> aiServiceClient.predictSaeV3(aiRequest, requestId)
        );
    }

    @Transactional
    public PredictionDtos.PredictionResponse predictSaeRiskV1(PredictionDtos.SaeRiskPredictionRequest req) {
        String requestId = resolveRequestId();
        Optional<AiPrediction> existing = checkIdempotentSuccess(requestId);
        if (existing.isPresent()) {
            return toResponse(existing.get());
        }

        Participant participant = participantService.findEntity(req.participantId());
        ClinicalTrial trial = participant.getTrial();
        accessScopeService.assertCanAccessTrialAndSite(
                trial.getId(), trial.getCreatedByUserId(), participant.getSite().getId()
        );
        LocalDate predDate = req.predictionDate() != null ? req.predictionDate() : LocalDate.now();
        boolean includeExp = req.includeExplanation() == null || req.includeExplanation();
        int topN = req.topNExplanations() != null ? req.topNExplanations() : 3;

        TemporalClinicalCounts counts = computeTemporalCounts(participant, predDate);
        AiClientDtos.SaeRiskV1AiRequest aiRequest = new AiClientDtos.SaeRiskV1AiRequest(
                participant.getParticipantCode(),
                participant.getAge(),
                participant.getMedicalHistoryScore(),
                counts.previousAdverseEvents(),
                counts.previousSeriousEvents(),
                counts.visitMissedCount(),
                counts.daysSinceLastVisit(),
                participant.getCurrentMedicationRisk(),
                includeExp,
                topN
        );

        return executeAndPersist(
                requestId,
                participant,
                trial,
                PredictionType.SAE_RISK_V1,
                "safety_signal",
                30,
                aiRequest,
                () -> aiServiceClient.predictSaeV1(aiRequest, requestId)
        );
    }

    @Transactional
    public PredictionDtos.PredictionResponse predictTrialDelay(PredictionDtos.TrialPredictionRequest req) {
        String requestId = resolveRequestId();
        Optional<AiPrediction> existing = checkIdempotentSuccess(requestId);
        if (existing.isPresent()) {
            return toResponse(existing.get());
        }

        ClinicalTrial trial = trialService.findActiveEntity(req.trialId());
        accessScopeService.assertCanAccessTrial(trial.getId(), trial.getCreatedByUserId());
        boolean includeExp = req.includeExplanation() == null || req.includeExplanation();
        int topN = req.topNExplanations() != null ? req.topNExplanations() : 3;

        AiClientDtos.TrialDelayAiRequest aiRequest = new AiClientDtos.TrialDelayAiRequest(
                trial.getTrialCode(),
                trial.getRecruitmentRate().doubleValue(),
                Math.max(1, trial.getNumberOfSites()),
                trial.getMeanSiteActivationDelay().doubleValue(),
                trial.getProtocolDeviations(),
                trial.getVisitCompletionRate().doubleValue(),
                trial.getOverdueVisits(),
                includeExp,
                topN
        );

        return executeAndPersist(
                requestId,
                null,
                trial,
                PredictionType.TRIAL_DELAY,
                "trial_delay",
                null,
                aiRequest,
                () -> aiServiceClient.predictTrialDelay(aiRequest, requestId)
        );
    }

    @Transactional
    public PredictionDtos.PredictionResponse predictRecruitment(PredictionDtos.TrialPredictionRequest req) {
        String requestId = resolveRequestId();
        Optional<AiPrediction> existing = checkIdempotentSuccess(requestId);
        if (existing.isPresent()) {
            return toResponse(existing.get());
        }

        ClinicalTrial trial = trialService.findActiveEntity(req.trialId());
        accessScopeService.assertCanAccessTrial(trial.getId(), trial.getCreatedByUserId());
        boolean includeExp = req.includeExplanation() == null || req.includeExplanation();
        int topN = req.topNExplanations() != null ? req.topNExplanations() : 3;

        AiClientDtos.RecruitmentAiRequest aiRequest = new AiClientDtos.RecruitmentAiRequest(
                trial.getTrialCode(),
                trial.getRecruitmentRate().doubleValue(),
                Math.max(1, trial.getNumberOfSites()),
                trial.getMeanSiteActivationDelay().doubleValue(),
                includeExp,
                topN
        );

        return executeAndPersist(
                requestId,
                null,
                trial,
                PredictionType.RECRUITMENT_SHORTFALL,
                "recruitment_shortfall",
                null,
                aiRequest,
                () -> aiServiceClient.predictRecruitment(aiRequest, requestId)
        );
    }

    public AiClientDtos.ShapExplainClientResponse explainWithShap(PredictionDtos.ShapExplainRequest req) {
        String requestId = resolveRequestId();
        int topN = req.topN() != null ? req.topN() : 5;
        return aiServiceClient.explainWithShap(
                new AiClientDtos.ShapExplainAiRequest(req.recordId(), req.modelName(), req.features(), topN),
                requestId
        );
    }

    public Map<String, Object> computeLiveDigitalTwin(Long trialId) {
        ClinicalTrial trial = trialService.findActiveEntity(trialId);
        accessScopeService.assertCanAccessTrial(trial.getId(), trial.getCreatedByUserId());
        List<AdverseEvent> events = aeRepository.search(
                trial.getId(), null, null, null, false, List.of(-1L), null, false, List.of(-1L), Pageable.unpaged()
        ).getContent();
        int seriousCount = (int) events.stream().filter(AdverseEvent::isSerious).count();

        AiClientDtos.LiveDigitalTwinComputeRequest payload = new AiClientDtos.LiveDigitalTwinComputeRequest(
                trial.getTrialCode(),
                trial.getTrialTitle(),
                trial.getPlannedParticipants(),
                trial.getEnrolledParticipants(),
                trial.getRecruitmentRate().doubleValue(),
                trial.getNumberOfSites(),
                trial.getVisitCompletionRate().doubleValue(),
                trial.getTotalVisits(),
                trial.getOverdueVisits(),
                trial.getProtocolDeviations(),
                trial.getMeanSiteActivationDelay().doubleValue(),
                events.size(),
                seriousCount
        );
        return aiServiceClient.computeLiveTrialTwin(payload, resolveRequestId());
    }

    public Map<String, Object> getSyntheticDigitalTwin(String trialCode) {
        return aiServiceClient.getSyntheticTrialTwin(trialCode, resolveRequestId());
    }

    public Map<String, Object> simulateWhatIf(PredictionDtos.WhatIfRequest req) {
        return aiServiceClient.simulateWhatIf(
                new AiClientDtos.WhatIfSimulationAiRequest(
                        req.trialCode(), req.recruitmentBoostPct(), req.overdueReductionPct(), req.addTier1Sites()),
                resolveRequestId()
        );
    }

    public Map<String, Object> runFederatedSimulation(PredictionDtos.FederatedSimulateRequest req) {
        List<String> sites = (req != null && req.clientSiteIds() != null && !req.clientSiteIds().isEmpty())
                ? req.clientSiteIds()
                : List.of("SITE_001", "SITE_002", "SITE_003", "SITE_004", "SITE_005");
        int rounds = (req != null && req.numRounds() != null) ? req.numRounds() : 5;
        return aiServiceClient.runFederatedSimulation(new AiClientDtos.FederatedSimulateAiRequest(sites, rounds), resolveRequestId());
    }

    public Map<String, Object> getFederatedResults() {
        return aiServiceClient.getFederatedResults(resolveRequestId());
    }

    public Map<String, Object> getModelsCatalog() {
        return aiServiceClient.getModelsCatalog(resolveRequestId());
    }

    public Map<String, Object> getAiHealth() {
        return aiServiceClient.getAiHealth(resolveRequestId());
    }

    public Map<String, Object> getAiReadiness() {
        return aiServiceClient.getAiReadiness(resolveRequestId());
    }

    @Transactional(readOnly = true)
    public PageResponse<PredictionDtos.PredictionResponse> listHistory(
            Long participantId, Long trialId, PredictionType type, PredictionStatus status, Pageable pageable
    ) {
        AccessScopeService.EffectiveScope scope = accessScopeService.currentScope();
        Page<AiPrediction> page = predictionRepository.search(
                participantId,
                trialId,
                type,
                status,
                scope.isTrialScoped(),
                scope.safeTrialIds(),
                scope.userId(),
                scope.isSiteScoped(),
                scope.safeSiteIds(),
                pageable
        );
        return PageResponse.from(page.map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public PredictionDtos.PredictionResponse getById(Long id) {
        AiPrediction entity = predictionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("AI prediction record not found with id: " + id));
        if (entity.getParticipant() != null) {
            accessScopeService.assertCanAccessTrialAndSite(
                    entity.getParticipant().getTrial().getId(),
                    entity.getParticipant().getTrial().getCreatedByUserId(),
                    entity.getParticipant().getSite().getId()
            );
        } else if (entity.getTrial() != null) {
            accessScopeService.assertCanAccessTrial(entity.getTrial().getId(), entity.getTrial().getCreatedByUserId());
        }
        return toResponse(entity);
    }

    @Transactional(readOnly = true)
    public PageResponse<PredictionDtos.PredictionResponse> listForParticipant(Long participantId, Pageable pageable) {
        Participant p = participantService.findEntity(participantId);
        accessScopeService.assertCanAccessTrialAndSite(
                p.getTrial().getId(), p.getTrial().getCreatedByUserId(), p.getSite().getId()
        );
        return PageResponse.from(predictionRepository.findByParticipantId(participantId, pageable).map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public PageResponse<PredictionDtos.PredictionResponse> listForTrial(Long trialId, Pageable pageable) {
        ClinicalTrial trial = trialService.findActiveEntity(trialId);
        accessScopeService.assertCanAccessTrial(trial.getId(), trial.getCreatedByUserId());
        return PageResponse.from(predictionRepository.findByTrialId(trialId, pageable).map(this::toResponse));
    }

    private PredictionDtos.PredictionResponse executeAndPersist(
            String requestId,
            Participant participant,
            ClinicalTrial trial,
            PredictionType predictionType,
            String modelName,
            Integer horizonDays,
            Object inputSnapshot,
            java.util.function.Supplier<AiClientDtos.AiPredictionClientResponse> aiCall
    ) {
        Long userId = SecurityUtils.currentUserId();
        String username = SecurityUtils.currentUsername();
        try {
            AiClientDtos.AiPredictionClientResponse aiRes = aiCall.get();
            if (aiRes.predictedProbability() == null || aiRes.riskScore() == null || aiRes.riskCategory() == null) {
                throw new AiServiceException("AI service returned incomplete prediction response",
                        HttpStatus.BAD_GATEWAY, "AI_INCOMPLETE_RESPONSE");
            }

            String storageRequestId = predictionRepository.findByRequestId(requestId).isPresent()
                    ? requestId + "-" + UUID.randomUUID().toString().substring(0, 8)
                    : requestId;

            AiPrediction entity = new AiPrediction();
            entity.setRequestId(storageRequestId);
            entity.setParticipant(participant);
            entity.setTrial(trial);
            entity.setPredictionType(predictionType);
            entity.setModelName(aiRes.modelName());
            entity.setModelVersion(aiRes.modelVersion());
            entity.setPredictionTimestamp(Instant.now());
            entity.setPredictionHorizonDays(horizonDays);
            entity.setPredictedClass(aiRes.predictedClass());
            entity.setPredictedProbability(BigDecimal.valueOf(aiRes.predictedProbability()));
            entity.setRiskScore(BigDecimal.valueOf(aiRes.riskScore()));
            entity.setRiskCategory(aiRes.riskCategory());
            entity.setActualOutputJson(toJson(aiRes));
            entity.setExplanationJson(toJson(Map.of(
                    "explanation", aiRes.explanation() != null ? aiRes.explanation() : List.of(),
                    "featureContributions", aiRes.featureContributions() != null ? aiRes.featureContributions() : List.of()
            )));
            entity.setInputSnapshotJson(toJson(inputSnapshot));
            entity.setPredictionStatus(PredictionStatus.SUCCESS);
            entity.setRequestedByUserId(userId);

            AiPrediction saved = predictionRepository.save(entity);

            auditLogService.record(userId, username, "AI_PREDICTION_SUCCESS", "AiPrediction",
                    String.valueOf(saved.getId()), "SUCCESS",
                    Map.of("predictionType", predictionType.name(), "modelName", saved.getModelName(), "riskCategory", saved.getRiskCategory()));

            return PredictionDtos.PredictionResponse.from(
                    saved,
                    aiRes.explanation() != null ? aiRes.explanation() : List.of(),
                    aiRes.featureContributions() != null ? aiRes.featureContributions() : List.of(),
                    aiRes.disclaimer()
            );
        } catch (AiServiceException ex) {
            persistenceHelper.saveFailedAttempt(
                    requestId, participant, trial, predictionType, modelName, horizonDays,
                    inputSnapshot, ex.getMessage(), userId
            );
            auditLogService.recordIndependent(userId, username, "AI_PREDICTION_FAILURE", "AiPrediction",
                    requestId, "FAILURE",
                    Map.of("predictionType", predictionType.name(), "errorCode", ex.getErrorCode()));
            throw ex;
        }
    }

    private AiClientDtos.SaeRiskV3AiRequest buildSaeV3Request(
            Participant participant, LocalDate predDate, int horizon, boolean includeExp, int topN
    ) {
        TemporalClinicalCounts counts = computeTemporalCounts(participant, predDate);

        List<TreatmentExposure> exposures = exposureRepository.findByParticipantIdOrderByStartDateDesc(participant.getId())
                .stream()
                .filter(e -> e.getStartDate() != null && !e.getStartDate().isAfter(predDate))
                .toList();

        int isExposed = exposures.isEmpty() ? 0 : 1;
        Double actualDose = null;
        int exposureDurationDays = 0;
        int priorDoseMod = 0;
        int priorInterruption = 0;
        int isControlOrPlacebo = 0;
        String productCategory = "Unexposed";
        String formulationType = null;
        String administrationRoute = null;
        String frequency = null;

        if (!exposures.isEmpty()) {
            TreatmentExposure latest = exposures.get(0);
            actualDose = latest.getDose() != null ? latest.getDose().doubleValue() : null;
            LocalDate effectiveEnd = (latest.getEndDate() != null && !latest.getEndDate().isAfter(predDate))
                    ? latest.getEndDate()
                    : predDate;
            exposureDurationDays = (int) Math.max(0, Math.min(3650, ChronoUnit.DAYS.between(latest.getStartDate(), effectiveEnd)));

            priorDoseMod = exposures.stream().anyMatch(e ->
                    e.isPriorDoseModification() || (e.getDoseModification() != null && !"None".equalsIgnoreCase(e.getDoseModification())))
                    ? 1 : 0;

            priorInterruption = exposures.stream().anyMatch(e ->
                    (e.getInterruptionDate() != null && !e.getInterruptionDate().isAfter(predDate))
                            || (e.getInterruptionDate() == null && e.isPriorTreatmentInterruption()))
                    ? 1 : 0;

            productCategory = latest.getProduct().getProductCategory();
            formulationType = latest.getProduct().getFormulationType();
            administrationRoute = latest.getRoute();
            frequency = latest.getFrequency();
            if (latest.getTreatmentArmEntity() != null && latest.getTreatmentArmEntity().isControlOrComparator()) {
                isControlOrPlacebo = 1;
            } else if ("Placebo".equalsIgnoreCase(productCategory) || "Comparator".equalsIgnoreCase(productCategory)) {
                isControlOrPlacebo = 1;
            }
        }

        List<ConcomitantMedication> conMeds = conMedRepository.findByParticipantId(participant.getId());
        int activeConMeds = (int) conMeds.stream()
                .filter(m -> m.getStartDate() == null || !m.getStartDate().isAfter(predDate))
                .filter(m -> m.getEndDate() == null || !m.getEndDate().isBefore(predDate))
                .count();

        return new AiClientDtos.SaeRiskV3AiRequest(
                participant.getParticipantCode(),
                participant.getAge(),
                participant.getMedicalHistoryScore(),
                counts.previousAdverseEvents(),
                counts.previousSeriousEvents(),
                counts.visitMissedCount(),
                counts.daysSinceLastVisit(),
                participant.getCurrentMedicationRisk(),
                isExposed,
                actualDose,
                exposureDurationDays,
                priorDoseMod,
                priorInterruption,
                Math.min(50, activeConMeds),
                isControlOrPlacebo,
                productCategory,
                formulationType,
                administrationRoute,
                frequency,
                horizon,
                includeExp,
                topN
        );
    }

    private record TemporalClinicalCounts(
            int previousAdverseEvents,
            int previousSeriousEvents,
            int visitMissedCount,
            int daysSinceLastVisit
    ) {}

    private TemporalClinicalCounts computeTemporalCounts(Participant participant, LocalDate predDate) {
        List<AdverseEvent> events = aeRepository.findByParticipantIdOrderByEventDateDesc(participant.getId())
                .stream()
                .filter(ae -> ae.getEventDate() != null && !ae.getEventDate().isAfter(predDate))
                .toList();
        int prevAe = events.size();
        int prevSae = (int) events.stream().filter(AdverseEvent::isSerious).count();

        List<Visit> visits = visitRepository.findByParticipantIdOrderByScheduledDateAsc(participant.getId());
        int missed = (int) visits.stream()
                .filter(v -> v.getScheduledDate() != null && !v.getScheduledDate().isAfter(predDate))
                .filter(v -> v.getVisitStatus() == VisitStatus.MISSED || v.getVisitStatus() == VisitStatus.OVERDUE)
                .count();

        Optional<LocalDate> lastCompletedDate = visits.stream()
                .filter(v -> v.getVisitStatus() == VisitStatus.COMPLETED && v.getActualDate() != null && !v.getActualDate().isAfter(predDate))
                .map(Visit::getActualDate)
                .max(LocalDate::compareTo);

        LocalDate referenceDate = lastCompletedDate.orElse(
                participant.getEnrollmentDate() != null && !participant.getEnrollmentDate().isAfter(predDate)
                        ? participant.getEnrollmentDate()
                        : predDate
        );
        int daysSince = (int) Math.max(0, Math.min(3650, ChronoUnit.DAYS.between(referenceDate, predDate)));
        return new TemporalClinicalCounts(prevAe, prevSae, missed, daysSince);
    }

    private Optional<AiPrediction> checkIdempotentSuccess(String requestId) {
        return predictionRepository.findByRequestId(requestId)
                .filter(p -> p.getPredictionStatus() == PredictionStatus.SUCCESS);
    }

    private PredictionDtos.PredictionResponse toResponse(AiPrediction entity) {
        List<String> explanation = List.of();
        List<AiClientDtos.FeatureContributionDto> contributions = List.of();
        String disclaimer = null;
        if (entity.getExplanationJson() != null) {
            try {
                Map<String, Object> map = objectMapper.readValue(entity.getExplanationJson(), new TypeReference<>() {});
                Object expObj = map.get("explanation");
                if (expObj instanceof List<?> list) {
                    explanation = list.stream().map(String::valueOf).toList();
                }
                Object contribObj = map.get("featureContributions");
                if (contribObj != null) {
                    contributions = objectMapper.convertValue(contribObj, new TypeReference<>() {});
                }
            } catch (Exception ignored) {
            }
        }
        if (entity.getActualOutputJson() != null) {
            try {
                AiClientDtos.AiPredictionClientResponse parsed = objectMapper.readValue(
                        entity.getActualOutputJson(), AiClientDtos.AiPredictionClientResponse.class);
                disclaimer = parsed.disclaimer();
            } catch (Exception ignored) {
            }
        }
        return PredictionDtos.PredictionResponse.from(entity, explanation, contributions, disclaimer);
    }

    private String resolveRequestId() {
        String id = MDC.get("requestId");
        return (id != null && !id.isBlank()) ? id : UUID.randomUUID().toString();
    }

    private String toJson(Object value) {
        if (value == null) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException e) {
            return null;
        }
    }

    public Map<String, Object> getSyntheticTrials() {
        return aiServiceClient.getSyntheticTrials(resolveRequestId());
    }

    public Map<String, Object> predictSyntheticTrial(
            String trialId,
            Boolean includeExplanation,
            Integer topN
    ) {
        return aiServiceClient.predictSyntheticTrial(
                trialId,
                includeExplanation == null || includeExplanation,
                topN != null ? Math.max(1, Math.min(topN, 6)) : 3,
                resolveRequestId()
        );
    }

    public Map<String, Object> predictSyntheticRecruitment(
            String trialId,
            Boolean includeExplanation,
            Integer topN
    ) {
        return aiServiceClient.predictSyntheticRecruitment(
                trialId,
                includeExplanation == null || includeExplanation,
                topN != null ? Math.max(1, Math.min(topN, 3)) : 3,
                resolveRequestId()
        );
    }

    public Map<String, Object> getSyntheticPatients(String trialId, Integer limit) {
        int safeLimit = limit != null ? Math.max(1, Math.min(limit, 200)) : 50;
        return aiServiceClient.getSyntheticPatients(trialId, safeLimit, resolveRequestId());
    }

    public Map<String, Object> predictSyntheticSaeRisk(
            String participantId,
            String modelName,
            Boolean includeExplanation,
            Integer topN
    ) {
        int maxTopN = "safety_signal".equals(modelName) ? 7 : 18;
        int safeTopN = topN != null ? Math.max(1, Math.min(topN, maxTopN)) : 5;
        return aiServiceClient.predictSyntheticSaeRisk(
                participantId,
                modelName,
                includeExplanation == null || includeExplanation,
                safeTopN,
                resolveRequestId()
        );
    }
}
