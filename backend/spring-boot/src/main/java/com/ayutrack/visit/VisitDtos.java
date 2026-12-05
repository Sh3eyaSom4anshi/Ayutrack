package com.ayutrack.visit;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;

public class VisitDtos {

    public record VisitRequest(
            @NotBlank @Size(max = 128) String visitCode,
            @NotNull Long participantId,
            @Min(1) Integer visitNumber,
            @Size(max = 80) String visitType,
            @NotNull LocalDate scheduledDate,
            LocalDate actualDate,
            VisitStatus visitStatus,
            String notes,
            Boolean synthetic
    ) {}

    public record VisitResponse(
            Long id,
            String visitCode,
            Long participantId,
            String participantCode,
            Long trialId,
            Long siteId,
            Integer visitNumber,
            String visitType,
            LocalDate scheduledDate,
            LocalDate actualDate,
            VisitStatus visitStatus,
            String notes,
            boolean synthetic,
            Instant createdAt,
            Instant updatedAt
    ) {
        public static VisitResponse from(Visit v) {
            return new VisitResponse(
                    v.getId(),
                    v.getVisitCode(),
                    v.getParticipant().getId(),
                    v.getParticipant().getParticipantCode(),
                    v.getTrial().getId(),
                    v.getSite().getId(),
                    v.getVisitNumber(),
                    v.getVisitType(),
                    v.getScheduledDate(),
                    v.getActualDate(),
                    v.getVisitStatus(),
                    v.getNotes(),
                    v.isSynthetic(),
                    v.getCreatedAt(),
                    v.getUpdatedAt()
            );
        }
    }
}
