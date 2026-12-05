package com.ayutrack.clinicaltrial;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public class ClinicalTrialDtos {

    public record TrialRequest(
            @NotBlank @Size(max = 64) String trialCode,
            @NotBlank @Size(max = 255) String trialTitle,
            String description,
            @NotBlank @Size(max = 50) String phase,
            @Size(max = 100) String studyType,
            @Size(max = 120) String therapeuticArea,
            @NotBlank @Size(max = 100) String protocolNumber,
            @NotBlank @Size(max = 180) String sponsor,
            @NotNull LocalDate startDate,
            LocalDate endDate,
            LocalDate snapshotDate,
            @Min(0) Integer plannedParticipants,
            @Min(0) Integer enrolledParticipants,
            @DecimalMin("0.0") @DecimalMax("1.0") BigDecimal recruitmentRate,
            @Min(0) Integer numberOfSites,
            @DecimalMin("0.0") BigDecimal meanSiteActivationDelay,
            @Min(0) Integer protocolDeviations,
            @Min(0) Integer totalVisits,
            @Min(0) Integer completedVisits,
            @Min(0) Integer overdueVisits,
            @DecimalMin("0.0") @DecimalMax("1.0") BigDecimal visitCompletionRate,
            TrialStatus status,
            Boolean synthetic
    ) {}

    public record TrialStatusRequest(@NotNull TrialStatus status) {}

    public record TrialResponse(
            Long id,
            String trialCode,
            String trialTitle,
            String description,
            String phase,
            String studyType,
            String therapeuticArea,
            String protocolNumber,
            String sponsor,
            LocalDate startDate,
            LocalDate endDate,
            LocalDate snapshotDate,
            Integer plannedParticipants,
            Integer enrolledParticipants,
            BigDecimal recruitmentRate,
            Integer numberOfSites,
            BigDecimal meanSiteActivationDelay,
            Integer protocolDeviations,
            Integer totalVisits,
            Integer completedVisits,
            Integer overdueVisits,
            BigDecimal visitCompletionRate,
            TrialStatus status,
            boolean synthetic,
            Long createdByUserId,
            Instant createdAt,
            Instant updatedAt
    ) {
        public static TrialResponse from(ClinicalTrial t) {
            return new TrialResponse(
                    t.getId(),
                    t.getTrialCode(),
                    t.getTrialTitle(),
                    t.getDescription(),
                    t.getPhase(),
                    t.getStudyType(),
                    t.getTherapeuticArea(),
                    t.getProtocolNumber(),
                    t.getSponsor(),
                    t.getStartDate(),
                    t.getEndDate(),
                    t.getSnapshotDate(),
                    t.getPlannedParticipants(),
                    t.getEnrolledParticipants(),
                    t.getRecruitmentRate(),
                    t.getNumberOfSites(),
                    t.getMeanSiteActivationDelay(),
                    t.getProtocolDeviations(),
                    t.getTotalVisits(),
                    t.getCompletedVisits(),
                    t.getOverdueVisits(),
                    t.getVisitCompletionRate(),
                    t.getStatus(),
                    t.isSynthetic(),
                    t.getCreatedByUserId(),
                    t.getCreatedAt(),
                    t.getUpdatedAt()
            );
        }
    }
}
