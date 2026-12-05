package com.ayutrack.audit;

import java.time.Instant;

public record AuditLogResponse(
        Long id,
        Long userId,
        String username,
        String action,
        String entityType,
        String entityId,
        Instant timestamp,
        String requestId,
        String metadataJson,
        String outcome
) {
    public static AuditLogResponse from(AuditLog entity) {
        return new AuditLogResponse(
                entity.getId(),
                entity.getUserId(),
                entity.getUsername(),
                entity.getAction(),
                entity.getEntityType(),
                entity.getEntityId(),
                entity.getTimestamp(),
                entity.getRequestId(),
                entity.getMetadataJson(),
                entity.getOutcome()
        );
    }
}
