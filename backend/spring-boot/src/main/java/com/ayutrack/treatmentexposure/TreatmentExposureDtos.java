package com.ayutrack.treatmentexposure;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public class TreatmentExposureDtos {

    public record ExposureRequest(
            @NotBlank @Size(max = 128) String exposureCode,
            @NotNull Long participantId,
            @NotNull Long productId,
            Long treatmentArmId,
            @Size(max = 150) String treatmentArm,
            @DecimalMin("0.0") BigDecimal dose,
            @Size(max = 50) String doseUnit,
            @Size(max = 100) String route,
            @Size(max = 100) String frequency,
            @NotNull LocalDate startDate,
            LocalDate endDate,
            LocalDate interruptionDate,
            @Min(0) Integer durationDays,
            @Size(max = 100) String doseModification,
            Boolean priorDoseModification,
            Boolean priorTreatmentInterruption,
            @Size(max = 50) String adherenceStatus,
            ExposureStatus exposureStatus,
            Boolean synthetic
    ) {}

    public record ExposureResponse(
            Long id,
            String exposureCode,
            Long participantId,
            String participantCode,
            Long trialId,
            Long productId,
            String productCode,
            String productName,
            String productCategory,
            String formulationType,
            Long treatmentArmId,
            String treatmentArm,
            BigDecimal dose,
            String doseUnit,
            String route,
            String frequency,
            LocalDate startDate,
            LocalDate endDate,
            LocalDate interruptionDate,
            Integer durationDays,
            String doseModification,
            boolean priorDoseModification,
            boolean priorTreatmentInterruption,
            String adherenceStatus,
            ExposureStatus exposureStatus,
            boolean synthetic,
            Instant createdAt,
            Instant updatedAt
    ) {
        public static ExposureResponse from(TreatmentExposure e) {
            return new ExposureResponse(
                    e.getId(),
                    e.getExposureCode(),
                    e.getParticipant().getId(),
                    e.getParticipant().getParticipantCode(),
                    e.getTrial().getId(),
                    e.getProduct().getId(),
                    e.getProduct().getProductCode(),
                    e.getProduct().getProductName(),
                    e.getProduct().getProductCategory(),
                    e.getProduct().getFormulationType(),
                    e.getTreatmentArmEntity() != null ? e.getTreatmentArmEntity().getId() : null,
                    e.getTreatmentArm(),
                    e.getDose(),
                    e.getDoseUnit(),
                    e.getRoute(),
                    e.getFrequency(),
                    e.getStartDate(),
                    e.getEndDate(),
                    e.getInterruptionDate(),
                    e.getDurationDays(),
                    e.getDoseModification(),
                    e.isPriorDoseModification(),
                    e.isPriorTreatmentInterruption(),
                    e.getAdherenceStatus(),
                    e.getExposureStatus(),
                    e.isSynthetic(),
                    e.getCreatedAt(),
                    e.getUpdatedAt()
            );
        }
    }

    public record ConcomitantMedicationRequest(
            @NotBlank @Size(max = 128) String medicationCode,
            @NotNull Long participantId,
            @Size(max = 255) String medicationName,
            @Size(max = 150) String formulation,
            @Size(max = 100) String dose,
            @Size(max = 100) String frequency,
            @Size(max = 100) String route,
            LocalDate startDate,
            LocalDate endDate,
            @Size(max = 255) String indication
    ) {}

    public record ConcomitantMedicationResponse(
            Long id,
            String medicationCode,
            Long participantId,
            Long trialId,
            String medicationName,
            String formulation,
            String dose,
            String frequency,
            String route,
            LocalDate startDate,
            LocalDate endDate,
            String indication
    ) {
        public static ConcomitantMedicationResponse from(ConcomitantMedication m) {
            return new ConcomitantMedicationResponse(
                    m.getId(),
                    m.getMedicationCode(),
                    m.getParticipant().getId(),
                    m.getTrial().getId(),
                    m.getMedicationName(),
                    m.getFormulation(),
                    m.getDose(),
                    m.getFrequency(),
                    m.getRoute(),
                    m.getStartDate(),
                    m.getEndDate(),
                    m.getIndication()
            );
        }
    }
}
