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
        applyFields(v, req, participant);
        Visit saved = visitRepository.save(v);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "VISIT_CREATED", "Visit", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("participantId", participant.getId(), "status", saved.getVisitStatus().name()));
        return VisitDtos.VisitResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<VisitDtos.VisitResponse> list(Long trialId, Long participantId, VisitStatus status, Pageable pageable) {
        Page<Visit> page;
        if (participantId != null) {
            page = visitRepository.findByParticipantId(participantId, pageable);
        } else if (trialId != null) {
            page = visitRepository.findByTrialId(trialId, pageable);
        } else if (status != null) {
            page = visitRepository.findByVisitStatus(status, pageable);
        } else {
            page = visitRepository.findAll(pageable);
        }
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
        applyFields(v, req, participant);
        Visit saved = visitRepository.save(v);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "VISIT_UPDATED", "Visit", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("status", saved.getVisitStatus().name()));
        return VisitDtos.VisitResponse.from(saved);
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

    private void applyFields(Visit v, VisitDtos.VisitRequest req, Participant participant) {
        v.setVisitCode(req.visitCode().trim());
        v.setParticipant(participant);
        v.setTrial(participant.getTrial());
        v.setSite(participant.getSite());
        v.setVisitNumber(req.visitNumber() != null ? req.visitNumber() : 1);
        v.setVisitType(req.visitType() != null && !req.visitType().isBlank() ? req.visitType().trim() : "FOLLOW_UP");
        v.setScheduledDate(req.scheduledDate());
        v.setActualDate(req.actualDate());
        v.setVisitStatus(req.visitStatus() != null ? req.visitStatus() : VisitStatus.SCHEDULED);
        v.setNotes(req.notes());
        v.setSynthetic(req.synthetic() != null && req.synthetic());
    }
}
