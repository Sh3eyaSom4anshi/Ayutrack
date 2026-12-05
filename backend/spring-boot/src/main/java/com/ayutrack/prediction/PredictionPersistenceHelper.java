package com.ayutrack.prediction;

import com.ayutrack.clinicaltrial.ClinicalTrial;
import com.ayutrack.participant.Participant;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
public class PredictionPersistenceHelper {

    private final AiPredictionRepository predictionRepository;
    private final ObjectMapper objectMapper;

    public PredictionPersistenceHelper(AiPredictionRepository predictionRepository, ObjectMapper objectMapper) {
        this.predictionRepository = predictionRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void saveFailedAttempt(
            String requestId,
            Participant participant,
            ClinicalTrial trial,
            PredictionType predictionType,
            String modelName,
            Integer horizonDays,
            Object inputSnapshot,
            String errorDetails,
            Long requestedByUserId
    ) {
        String storageRequestId = predictionRepository.findByRequestId(requestId).isPresent()
                ? requestId + "-err-" + UUID.randomUUID().toString().substring(0, 8)
                : requestId;

        AiPrediction failed = new AiPrediction();
        failed.setRequestId(storageRequestId);
        failed.setParticipant(participant);
        failed.setTrial(trial);
        failed.setPredictionType(predictionType);
        failed.setModelName(modelName);
        failed.setPredictionTimestamp(Instant.now());
        failed.setPredictionHorizonDays(horizonDays);
        failed.setPredictionStatus(PredictionStatus.FAILED);
        failed.setErrorDetails(errorDetails);
        failed.setRequestedByUserId(requestedByUserId);
        if (inputSnapshot != null) {
            try {
                failed.setInputSnapshotJson(objectMapper.writeValueAsString(inputSnapshot));
            } catch (JsonProcessingException ignored) {
            }
        }
        predictionRepository.save(failed);
    }
}
