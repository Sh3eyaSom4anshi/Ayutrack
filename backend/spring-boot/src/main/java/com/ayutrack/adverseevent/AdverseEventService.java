package com.ayutrack.adverseevent;

import com.ayutrack.audit.AuditLogService;
import com.ayutrack.common.PageResponse;
import com.ayutrack.exception.BadRequestException;
import com.ayutrack.exception.ConflictException;
import com.ayutrack.exception.ResourceNotFoundException;
import com.ayutrack.participant.Participant;
import com.ayutrack.participant.ParticipantService;
import com.ayutrack.security.SecurityUtils;
import com.ayutrack.treatmentexposure.TreatmentExposure;
import com.ayutrack.treatmentexposure.TreatmentExposureService;
import com.ayutrack.user.User;
import com.ayutrack.user.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
public class AdverseEventService {

    private final AdverseEventRepository aeRepository;
    private final ParticipantService participantService;
    private final TreatmentExposureService exposureService;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    public AdverseEventService(
            AdverseEventRepository aeRepository,
            ParticipantService participantService,
            TreatmentExposureService exposureService,
            UserRepository userRepository,
            AuditLogService auditLogService
    ) {
        this.aeRepository = aeRepository;
        this.participantService = participantService;
        this.exposureService = exposureService;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public AdverseEventDtos.AdverseEventResponse create(AdverseEventDtos.AdverseEventRequest req) {
        if (aeRepository.existsByEventCode(req.eventCode().trim())) {
            throw new ConflictException("Adverse event code already exists: " + req.eventCode());
        }
        validateDates(req);
        Participant participant = participantService.findEntity(req.participantId());
        TreatmentExposure exposure = resolveExposure(req.exposureId(), participant.getId());
        User investigator = resolveInvestigator(req.investigatorId());

        AdverseEvent ae = new AdverseEvent();
        applyFields(ae, req, participant, exposure, investigator);
        AdverseEvent saved = aeRepository.save(ae);

        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "ADVERSE_EVENT_CREATED", "AdverseEvent", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("participantId", participant.getId(), "serious", saved.isSerious(), "severity", saved.getSeverity().name()));
        return AdverseEventDtos.AdverseEventResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<AdverseEventDtos.AdverseEventResponse> list(
            Long trialId, Boolean serious, EventSeverity severity, EventStatus status, Pageable pageable
    ) {
        Page<AdverseEvent> page = aeRepository.search(trialId, serious, severity, status, pageable);
        return PageResponse.from(page.map(AdverseEventDtos.AdverseEventResponse::from));
    }

    @Transactional(readOnly = true)
    public AdverseEventDtos.AdverseEventResponse get(Long id) {
        return AdverseEventDtos.AdverseEventResponse.from(findEntity(id));
    }

    @Transactional
    public AdverseEventDtos.AdverseEventResponse update(Long id, AdverseEventDtos.AdverseEventRequest req) {
        AdverseEvent ae = findEntity(id);
        validateDates(req);
        if (!ae.getEventCode().equals(req.eventCode().trim()) && aeRepository.existsByEventCode(req.eventCode().trim())) {
            throw new ConflictException("Adverse event code already exists: " + req.eventCode());
        }
        Participant participant = participantService.findEntity(req.participantId());
        TreatmentExposure exposure = resolveExposure(req.exposureId(), participant.getId());
        User investigator = resolveInvestigator(req.investigatorId());

        applyFields(ae, req, participant, exposure, investigator);
        AdverseEvent saved = aeRepository.save(ae);

        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "ADVERSE_EVENT_UPDATED", "AdverseEvent", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("serious", saved.isSerious(), "eventStatus", saved.getEventStatus().name()));
        return AdverseEventDtos.AdverseEventResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<AdverseEventDtos.AdverseEventResponse> listForParticipant(Long participantId) {
        participantService.findEntity(participantId);
        return aeRepository.findByParticipantIdOrderByEventDateDesc(participantId).stream()
                .map(AdverseEventDtos.AdverseEventResponse::from)
                .toList();
    }

    public AdverseEvent findEntity(Long id) {
        return aeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Adverse event not found with id: " + id));
    }

    private TreatmentExposure resolveExposure(Long exposureId, Long participantId) {
        if (exposureId == null) {
            return null;
        }
        TreatmentExposure exp = exposureService.findEntity(exposureId);
        if (!exp.getParticipant().getId().equals(participantId)) {
            throw new BadRequestException("Treatment exposure does not belong to participant " + participantId);
        }
        return exp;
    }

    private User resolveInvestigator(Long investigatorId) {
        if (investigatorId == null) {
            Long currentId = SecurityUtils.currentUserId();
            return currentId != null ? userRepository.findById(currentId).orElse(null) : null;
        }
        return userRepository.findById(investigatorId)
                .orElseThrow(() -> new ResourceNotFoundException("Investigator user not found with id: " + investigatorId));
    }

    private void validateDates(AdverseEventDtos.AdverseEventRequest req) {
        if (req.endDate() != null && req.endDate().isBefore(req.eventDate())) {
            throw new BadRequestException("Adverse event endDate cannot be before eventDate");
        }
    }

    private void applyFields(
            AdverseEvent ae,
            AdverseEventDtos.AdverseEventRequest req,
            Participant participant,
            TreatmentExposure exposure,
            User investigator
    ) {
        ae.setEventCode(req.eventCode().trim());
        ae.setParticipant(participant);
        ae.setTrial(participant.getTrial());
        ae.setSite(participant.getSite());
        ae.setExposure(exposure);
        ae.setEventTerm(req.eventTerm().trim());
        ae.setEventDescription(req.eventDescription().trim());
        ae.setEventDate(req.eventDate());
        ae.setEndDate(req.endDate());
        ae.setSeverity(req.severity());
        String seriousness = req.seriousness() != null && !req.seriousness().isBlank() ? req.seriousness().trim() : "NON_SERIOUS";
        ae.setSeriousness(seriousness);
        boolean isSerious = req.serious() != null ? req.serious() : !"NON_SERIOUS".equalsIgnoreCase(seriousness);
        ae.setSerious(isSerious);
        ae.setExpectedness(req.expectedness() != null ? req.expectedness() : "Expected");
        ae.setOutcome(req.outcome() != null && !req.outcome().isBlank() ? req.outcome() : "RECOVERING");
        ae.setActionTaken(req.actionTaken() != null ? req.actionTaken() : "None");
        ae.setTreatmentInterruption(req.treatmentInterruption() != null && req.treatmentInterruption());
        ae.setHospitalizationIndicator(req.hospitalizationIndicator() != null && req.hospitalizationIndicator());
        ae.setReportingDate(req.reportingDate());
        ae.setReportingDeadline(req.reportingDeadline());
        ae.setReportingStatus(req.reportingStatus() != null ? req.reportingStatus() : "Pending Review");
        ae.setEventStatus(req.eventStatus() != null ? req.eventStatus() : EventStatus.OPEN);
        ae.setInvestigator(investigator);
        ae.setSynthetic(req.synthetic() != null && req.synthetic());
    }
}
