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
        applyFields(ae, req, participant, exposure, investigator, true);
        AdverseEvent saved = aeRepository.save(ae);

        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "ADVERSE_EVENT_CREATED", "AdverseEvent", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("participantId", participant.getId(), "serious", saved.isSerious(), "severity", saved.getSeverity().name()));
        return AdverseEventDtos.AdverseEventResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<AdverseEventDtos.AdverseEventResponse> list(
            Long trialId, Boolean serious, EventSeverity severity, EventStatus status, String search, Pageable pageable
    ) {
        String q = (search != null && !search.isBlank()) ? search.trim() : null;
        Page<AdverseEvent> page = aeRepository.search(trialId, serious, severity, status, q, pageable);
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

        applyFields(ae, req, participant, exposure, investigator, false);
        AdverseEvent saved = aeRepository.save(ae);

        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "ADVERSE_EVENT_UPDATED", "AdverseEvent", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("serious", saved.isSerious(), "eventStatus", saved.getEventStatus().name()));
        return AdverseEventDtos.AdverseEventResponse.from(saved);
    }

    @Transactional
    public void delete(Long id) {
        AdverseEvent ae = findEntity(id);
        String code = ae.getEventCode();
        aeRepository.delete(ae);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "ADVERSE_EVENT_DELETED", "AdverseEvent", String.valueOf(id), "SUCCESS",
                Map.of("eventCode", code));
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
            User investigator,
            boolean isCreate
    ) {
        ae.setEventCode(req.eventCode().trim());
        ae.setParticipant(participant);
        ae.setTrial(participant.getTrial());
        ae.setSite(participant.getSite());
        if (exposure != null || isCreate) {
            ae.setExposure(exposure);
        }
        ae.setEventTerm(req.eventTerm().trim());
        ae.setEventDescription(req.eventDescription().trim());
        ae.setEventDate(req.eventDate());
        ae.setEndDate(req.endDate());
        ae.setSeverity(req.severity());

        if (req.serious() != null) {
            ae.setSerious(req.serious());
            if (req.seriousness() != null && !req.seriousness().isBlank()) {
                ae.setSeriousness(req.seriousness().trim());
            } else {
                ae.setSeriousness(req.serious() ? "SERIOUS" : "NON_SERIOUS");
            }
        } else if (req.seriousness() != null && !req.seriousness().isBlank()) {
            String seriousness = req.seriousness().trim();
            ae.setSeriousness(seriousness);
            ae.setSerious(!"NON_SERIOUS".equalsIgnoreCase(seriousness));
        } else if (isCreate) {
            ae.setSeriousness("NON_SERIOUS");
            ae.setSerious(false);
        }

        if (req.expectedness() != null) {
            ae.setExpectedness(req.expectedness());
        } else if (isCreate || ae.getExpectedness() == null) {
            ae.setExpectedness("Expected");
        }
        if (req.outcome() != null && !req.outcome().isBlank()) {
            ae.setOutcome(req.outcome());
        } else if (isCreate || ae.getOutcome() == null) {
            ae.setOutcome("RECOVERING");
        }
        if (req.actionTaken() != null) {
            ae.setActionTaken(req.actionTaken());
        } else if (isCreate || ae.getActionTaken() == null) {
            ae.setActionTaken("None");
        }
        if (req.treatmentInterruption() != null) {
            ae.setTreatmentInterruption(req.treatmentInterruption());
        }
        if (req.hospitalizationIndicator() != null) {
            ae.setHospitalizationIndicator(req.hospitalizationIndicator());
        }
        if (req.reportingDate() != null || isCreate) {
            ae.setReportingDate(req.reportingDate());
        }
        if (req.reportingDeadline() != null || isCreate) {
            ae.setReportingDeadline(req.reportingDeadline());
        }
        if (req.reportingStatus() != null) {
            ae.setReportingStatus(req.reportingStatus());
        } else if (isCreate || ae.getReportingStatus() == null) {
            ae.setReportingStatus("Pending Review");
        }
        if (req.eventStatus() != null) {
            ae.setEventStatus(req.eventStatus());
        } else if (isCreate) {
            ae.setEventStatus(EventStatus.OPEN);
        }
        if (isCreate || ae.getInvestigator() == null) {
            ae.setInvestigator(investigator);
        }
        if (req.synthetic() != null) {
            ae.setSynthetic(req.synthetic());
        }
    }
}
