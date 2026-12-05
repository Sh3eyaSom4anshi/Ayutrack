package com.ayutrack.adverseevent;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;

public class AdverseEventDtos {

    public record AdverseEventRequest(
            @NotBlank @Size(max = 128) String eventCode,
            @NotNull Long participantId,
            Long exposureId,
            @NotBlank @Size(max = 150) String eventTerm,
            @NotBlank String eventDescription,
            @NotNull LocalDate eventDate,
            LocalDate endDate,
            @NotNull EventSeverity severity,
            @Size(max = 100) String seriousness,
            Boolean serious,
            @Size(max = 40) String expectedness,
            @Size(max = 100) String outcome,
            @Size(max = 100) String actionTaken,
            Boolean treatmentInterruption,
            Boolean hospitalizationIndicator,
            LocalDate reportingDate,
            LocalDate reportingDeadline,
            @Size(max = 50) String reportingStatus,
            EventStatus eventStatus,
            Long investigatorId,
            Boolean synthetic
    ) {}

    public record AdverseEventResponse(
            Long id,
            String eventCode,
            Long participantId,
            String participantCode,
            Long trialId,
            Long siteId,
            Long exposureId,
            String eventTerm,
            String eventDescription,
            LocalDate eventDate,
            LocalDate endDate,
            EventSeverity severity,
            String seriousness,
            boolean serious,
            String expectedness,
            String outcome,
            String actionTaken,
            boolean treatmentInterruption,
            boolean hospitalizationIndicator,
            LocalDate reportingDate,
            LocalDate reportingDeadline,
            String reportingStatus,
            EventStatus eventStatus,
            Long investigatorId,
            boolean synthetic,
            Instant createdAt,
            Instant updatedAt
    ) {
        public static AdverseEventResponse from(AdverseEvent ae) {
            return new AdverseEventResponse(
                    ae.getId(),
                    ae.getEventCode(),
                    ae.getParticipant().getId(),
                    ae.getParticipant().getParticipantCode(),
                    ae.getTrial().getId(),
                    ae.getSite().getId(),
                    ae.getExposure() != null ? ae.getExposure().getId() : null,
                    ae.getEventTerm(),
                    ae.getEventDescription(),
                    ae.getEventDate(),
                    ae.getEndDate(),
                    ae.getSeverity(),
                    ae.getSeriousness(),
                    ae.isSerious(),
                    ae.getExpectedness(),
                    ae.getOutcome(),
                    ae.getActionTaken(),
                    ae.isTreatmentInterruption(),
                    ae.isHospitalizationIndicator(),
                    ae.getReportingDate(),
                    ae.getReportingDeadline(),
                    ae.getReportingStatus(),
                    ae.getEventStatus(),
                    ae.getInvestigator() != null ? ae.getInvestigator().getId() : null,
                    ae.isSynthetic(),
                    ae.getCreatedAt(),
                    ae.getUpdatedAt()
            );
        }
    }
}
