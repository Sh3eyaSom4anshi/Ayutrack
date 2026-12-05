package com.ayutrack.causality;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;

public class CausalityDtos {

    public record CausalityAssessmentRequest(
            @NotBlank @Size(max = 128) String assessmentCode,
            @NotNull Long adverseEventId,
            Long investigatorId,
            @Size(max = 100) String assessedByRole,
            Long suspectedProductId,
            @NotNull LocalDate assessmentDate,
            @NotBlank @Size(max = 80) String assessmentMethod,
            @NotBlank @Size(max = 80) String assessmentOutcome,
            @Size(max = 60) String assessmentStatus,
            String assessmentNotes
    ) {}

    public record CausalityAssessmentResponse(
            Long id,
            String assessmentCode,
            Long adverseEventId,
            String eventCode,
            Long investigatorId,
            String investigatorUsername,
            String assessedByRole,
            Long suspectedProductId,
            LocalDate assessmentDate,
            String assessmentMethod,
            String assessmentOutcome,
            String assessmentStatus,
            String assessmentNotes,
            boolean simulatedCausality,
            Instant createdAt
    ) {
        public static CausalityAssessmentResponse from(CausalityAssessment c) {
            return new CausalityAssessmentResponse(
                    c.getId(),
                    c.getAssessmentCode(),
                    c.getAdverseEvent().getId(),
                    c.getAdverseEvent().getEventCode(),
                    c.getInvestigator() != null ? c.getInvestigator().getId() : null,
                    c.getInvestigator() != null ? c.getInvestigator().getUsername() : null,
                    c.getAssessedByRole(),
                    c.getSuspectedProduct() != null ? c.getSuspectedProduct().getId() : null,
                    c.getAssessmentDate(),
                    c.getAssessmentMethod(),
                    c.getAssessmentOutcome(),
                    c.getAssessmentStatus(),
                    c.getAssessmentNotes(),
                    c.isSimulatedCausality(),
                    c.getCreatedAt()
            );
        }
    }
}
