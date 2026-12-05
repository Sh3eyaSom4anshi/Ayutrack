package com.ayutrack.participant;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;

public class ParticipantDtos {

    public record ParticipantRequest(
            @NotBlank @Size(max = 128) @Pattern(regexp = "^[A-Za-z0-9_-]+$", message = "participantCode must contain only letters, digits, underscores, or hyphens")
            String participantCode,
            @NotNull Long trialId,
            @NotNull Long siteId,
            LocalDate enrollmentDate,
            EnrollmentStatus enrollmentStatus,
            @NotNull @Min(0) @Max(120) Integer age,
            @Size(max = 20) String sex,
            @Min(0) @Max(50) Integer medicalHistoryScore,
            @Min(0) @Max(1) Integer currentMedicationRisk,
            Boolean synthetic
    ) {}

    public record ParticipantStatusRequest(@NotNull EnrollmentStatus enrollmentStatus) {}

    public record ParticipantResponse(
            Long id,
            String participantCode,
            Long trialId,
            String trialCode,
            Long siteId,
            String siteCode,
            LocalDate enrollmentDate,
            EnrollmentStatus enrollmentStatus,
            Integer age,
            String sex,
            Integer medicalHistoryScore,
            Integer currentMedicationRisk,
            boolean synthetic,
            Instant createdAt,
            Instant updatedAt
    ) {
        public static ParticipantResponse from(Participant p) {
            return new ParticipantResponse(
                    p.getId(),
                    p.getParticipantCode(),
                    p.getTrial().getId(),
                    p.getTrial().getTrialCode(),
                    p.getSite().getId(),
                    p.getSite().getSiteCode(),
                    p.getEnrollmentDate(),
                    p.getEnrollmentStatus(),
                    p.getAge(),
                    p.getSex(),
                    p.getMedicalHistoryScore(),
                    p.getCurrentMedicationRisk(),
                    p.isSynthetic(),
                    p.getCreatedAt(),
                    p.getUpdatedAt()
            );
        }
    }
}
