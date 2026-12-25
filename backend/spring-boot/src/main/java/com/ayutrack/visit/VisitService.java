package com.ayutrack.visit;

import com.ayutrack.audit.AuditLogService;
import com.ayutrack.common.PageResponse;
import com.ayutrack.exception.ConflictException;
import com.ayutrack.exception.ResourceNotFoundException;
import com.ayutrack.participant.Participant;
import com.ayutrack.participant.ParticipantService;
import com.ayutrack.security.SecurityUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
public class VisitService {

    private final VisitRepository visitRepository;
    private final ParticipantService participantService;
    private final AuditLogService auditLogService;

    public VisitService(
            VisitRepository visitRepository,
            ParticipantService participantService,
            AuditLogService auditLogService
    ) {
        this.visitRepository = visitRepository;
        this.participantService = participantService;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public VisitDtos.VisitResponse create(VisitDtos.VisitRequest req) {
        if (visitRepository.existsByVisitCode(req.visitCode().trim())) {
            throw new ConflictException("Visit code already exists: " + req.visitCode());
        }
        Participant participant = participantService.findEntity(req.participantId());
        Visit v = new Visit();
        applyFields(v, req, participant, true);
        Visit saved = visitRepository.save(v);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "VISIT_CREATED", "Visit", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("participantId", participant.getId(), "status", saved.getVisitStatus().name()));
        return VisitDtos.VisitResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<VisitDtos.VisitResponse> list(
            Long trialId, Long participantId, VisitStatus status, String search, Pageable pageable
    ) {
        String q = (search != null && !search.isBlank()) ? search.trim() : null;
        Page<Visit> page = visitRepository.searchVisits(trialId, participantId, status, q, pageable);
        return PageResponse.from(page.map(VisitDtos.VisitResponse::from));
    }

    @Transactional(readOnly = true)
    public VisitDtos.VisitResponse get(Long id) {
        return VisitDtos.VisitResponse.from(findEntity(id));
    }

    @Transactional
    public VisitDtos.VisitResponse update(Long id, VisitDtos.VisitRequest req) {
        Visit v = findEntity(id);
        if (!v.getVisitCode().equals(req.visitCode().trim()) && visitRepository.existsByVisitCode(req.visitCode().trim())) {
            throw new ConflictException("Visit code already exists: " + req.visitCode());
        }
        Participant participant = participantService.findEntity(req.participantId());
        applyFields(v, req, participant, false);
        Visit saved = visitRepository.save(v);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "VISIT_UPDATED", "Visit", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("status", saved.getVisitStatus().name()));
        return VisitDtos.VisitResponse.from(saved);
    }

    @Transactional
    public void delete(Long id) {
        Visit v = findEntity(id);
        String code = v.getVisitCode();
        visitRepository.delete(v);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "VISIT_DELETED", "Visit", String.valueOf(id), "SUCCESS",
                Map.of("visitCode", code));
    }

    @Transactional(readOnly = true)
    public List<VisitDtos.VisitResponse> listForParticipant(Long participantId) {
        participantService.findEntity(participantId);
        return visitRepository.findByParticipantIdOrderByScheduledDateAsc(participantId).stream()
                .map(VisitDtos.VisitResponse::from)
                .toList();
    }

    public Visit findEntity(Long id) {
        return visitRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Visit not found with id: " + id));
    }

    private void applyFields(Visit v, VisitDtos.VisitRequest req, Participant participant, boolean isCreate) {
        v.setVisitCode(req.visitCode().trim());
        v.setParticipant(participant);
        v.setTrial(participant.getTrial());
        v.setSite(participant.getSite());
        if (req.visitNumber() != null) {
            v.setVisitNumber(req.visitNumber());
        } else if (isCreate || v.getVisitNumber() == null) {
            v.setVisitNumber(1);
        }
        if (req.visitType() != null && !req.visitType().isBlank()) {
            v.setVisitType(req.visitType().trim());
        } else if (isCreate || v.getVisitType() == null) {
            v.setVisitType("FOLLOW_UP");
        }
        v.setScheduledDate(req.scheduledDate());
        v.setActualDate(req.actualDate());
        if (req.visitStatus() != null) {
            v.setVisitStatus(req.visitStatus());
        } else if (isCreate) {
            v.setVisitStatus(VisitStatus.SCHEDULED);
        }
        v.setNotes(req.notes());
        if (req.synthetic() != null) {
            v.setSynthetic(req.synthetic());
        }
    }
}
