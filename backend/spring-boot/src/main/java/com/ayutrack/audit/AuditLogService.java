package com.ayutrack.audit;

import com.ayutrack.common.PageResponse;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Map;

@Service
public class AuditLogService {

    private static final Logger log = LoggerFactory.getLogger(AuditLogService.class);

    private final AuditLogRepository auditLogRepository;
    private final ObjectMapper objectMapper;

    public AuditLogService(AuditLogRepository auditLogRepository, ObjectMapper objectMapper) {
        this.auditLogRepository = auditLogRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public void record(
            Long userId,
            String username,
            String action,
            String entityType,
            String entityId,
            String outcome,
            Map<String, Object> metadata
    ) {
        persistEntry(userId, username, action, entityType, entityId, outcome, metadata);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void recordIndependent(
            Long userId,
            String username,
            String action,
            String entityType,
            String entityId,
            String outcome,
            Map<String, Object> metadata
    ) {
        persistEntry(userId, username, action, entityType, entityId, outcome, metadata);
    }

    private void persistEntry(
            Long userId,
            String username,
            String action,
            String entityType,
            String entityId,
            String outcome,
            Map<String, Object> metadata
    ) {
        try {
            AuditLog entry = new AuditLog();
            entry.setUserId(userId);
            entry.setUsername(username);
            entry.setAction(action);
            entry.setEntityType(entityType);
            entry.setEntityId(entityId);
            entry.setOutcome(outcome);
            entry.setRequestId(MDC.get("requestId"));
            entry.setTimestamp(Instant.now());
            if (metadata != null && !metadata.isEmpty()) {
                entry.setMetadataJson(objectMapper.writeValueAsString(metadata));
            }
            auditLogRepository.save(entry);
        } catch (JsonProcessingException e) {
            log.warn("Failed to serialize audit metadata for action={}", action, e);
        } catch (Exception e) {
            log.warn("Failed to persist audit log for action={}", action, e);
        }
    }

    @Transactional(readOnly = true)
    public PageResponse<AuditLogResponse> listLogs(String action, String entityType, String entityId, Pageable pageable) {
        Page<AuditLog> page;
        if (entityType != null && entityId != null) {
            page = auditLogRepository.findByEntityTypeAndEntityId(entityType, entityId, pageable);
        } else if (action != null && !action.isBlank()) {
            page = auditLogRepository.findByAction(action, pageable);
        } else {
            page = auditLogRepository.findAll(pageable);
        }
        return PageResponse.from(page.map(AuditLogResponse::from));
    }
}
