package com.ayutrack.participant;

import com.ayutrack.audit.AuditLogService;
import com.ayutrack.clinicaltrial.ClinicalTrial;
import com.ayutrack.clinicaltrial.ClinicalTrialService;
import com.ayutrack.common.PageResponse;
import com.ayutrack.exception.BadRequestException;
import com.ayutrack.exception.ConflictException;
import com.ayutrack.exception.ResourceNotFoundException;
import com.ayutrack.researchsite.ResearchSite;
import com.ayutrack.researchsite.ResearchSiteService;
import com.ayutrack.researchsite.TrialSiteRepository;
import com.ayutrack.security.SecurityUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

@Service
public class ParticipantService {

    private final ParticipantRepository participantRepository;
    private final ClinicalTrialService trialService;
    private final ResearchSiteService siteService;
    private final TrialSiteRepository trialSiteRepository;
    private final AuditLogService auditLogService;

    public ParticipantService(
            ParticipantRepository participantRepository,
            ClinicalTrialService trialService,
            ResearchSiteService siteService,
            TrialSiteRepository trialSiteRepository,
            AuditLogService auditLogService
    ) {
        this.participantRepository = participantRepository;
        this.trialService = trialService;
        this.siteService = siteService;
        this.trialSiteRepository = trialSiteRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public ParticipantDtos.ParticipantResponse create(ParticipantDtos.ParticipantRequest req) {
        String code = req.participantCode().trim();
        if (participantRepository.existsByParticipantCode(code)) {
            throw new ConflictException("Participant code already exists: " + code);
        }
        ClinicalTrial trial = trialService.findActiveEntity(req.trialId());
        ResearchSite site = siteService.findEntity(req.siteId());
        validateTrialSiteAssociation(trial.getId(), site.getId());

        Participant p = new Participant();
        applyFields(p, req, trial, site, true);
        Participant saved = participantRepository.save(p);

        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "PARTICIPANT_CREATED", "Participant", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("participantCode", saved.getParticipantCode(), "trialId", trial.getId(), "siteId", site.getId()));
        return ParticipantDtos.ParticipantResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<ParticipantDtos.ParticipantResponse> list(
            Long trialId, Long siteId, EnrollmentStatus status, String search, Pageable pageable
    ) {
        String q = (search != null && !search.isBlank()) ? search.trim() : null;
        Page<Participant> page = participantRepository.searchParticipants(trialId, siteId, status, q, pageable);
        return PageResponse.from(page.map(ParticipantDtos.ParticipantResponse::from));
    }

    @Transactional(readOnly = true)
    public ParticipantDtos.ParticipantResponse get(Long id) {
        return ParticipantDtos.ParticipantResponse.from(findEntity(id));
    }

    @Transactional
    public ParticipantDtos.ParticipantResponse update(Long id, ParticipantDtos.ParticipantRequest req) {
        Participant p = findEntity(id);
        String code = req.participantCode().trim();
        if (!p.getParticipantCode().equals(code) && participantRepository.existsByParticipantCode(code)) {
            throw new ConflictException("Participant code already exists: " + code);
        }
        ClinicalTrial trial = trialService.findActiveEntity(req.trialId());
        ResearchSite site = siteService.findEntity(req.siteId());
        validateTrialSiteAssociation(trial.getId(), site.getId());

        applyFields(p, req, trial, site, false);
        Participant saved = participantRepository.save(p);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "PARTICIPANT_UPDATED", "Participant", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("participantCode", saved.getParticipantCode()));
        return ParticipantDtos.ParticipantResponse.from(saved);
    }

    @Transactional
    public void delete(Long id) {
        Participant p = findEntity(id);
        String code = p.getParticipantCode();
        participantRepository.delete(p);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "PARTICIPANT_DELETED", "Participant", String.valueOf(id), "SUCCESS",
                Map.of("participantCode", code));
    }

    @Transactional
    public ParticipantDtos.ParticipantResponse updateStatus(Long id, ParticipantDtos.ParticipantStatusRequest req) {
        Participant p = findEntity(id);
        EnrollmentStatus old = p.getEnrollmentStatus();
        p.setEnrollmentStatus(req.enrollmentStatus());
        Participant saved = participantRepository.save(p);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "PARTICIPANT_STATUS_CHANGED", "Participant", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("from", old.name(), "to", req.enrollmentStatus().name()));
        return ParticipantDtos.ParticipantResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<ParticipantDtos.ParticipantResponse> listForTrial(Long trialId, Pageable pageable) {
        trialService.findActiveEntity(trialId);
        return PageResponse.from(participantRepository.findByTrialId(trialId, pageable).map(ParticipantDtos.ParticipantResponse::from));
    }

    public Participant findEntity(Long id) {
        return participantRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Participant not found with id: " + id));
    }

    private void validateTrialSiteAssociation(Long trialId, Long siteId) {
        if (!trialSiteRepository.findByTrialId(trialId).isEmpty()
                && !trialSiteRepository.existsByTrialIdAndSiteId(trialId, siteId)) {
            throw new BadRequestException("Research site " + siteId + " is not assigned to trial " + trialId);
        }
    }

    private void applyFields(
            Participant p,
            ParticipantDtos.ParticipantRequest req,
            ClinicalTrial trial,
            ResearchSite site,
            boolean isCreate
    ) {
        p.setParticipantCode(req.participantCode().trim());
        p.setTrial(trial);
        p.setSite(site);
        p.setEnrollmentDate(req.enrollmentDate());
        if (req.enrollmentStatus() != null) {
            p.setEnrollmentStatus(req.enrollmentStatus());
        } else if (isCreate) {
            p.setEnrollmentStatus(EnrollmentStatus.ENROLLED);
        }
        p.setAge(req.age());
        p.setSex(req.sex());
        if (req.medicalHistoryScore() != null) {
            p.setMedicalHistoryScore(req.medicalHistoryScore());
        } else if (isCreate || p.getMedicalHistoryScore() == null) {
            p.setMedicalHistoryScore(0);
        }
        if (req.currentMedicationRisk() != null) {
            p.setCurrentMedicationRisk(req.currentMedicationRisk());
        } else if (isCreate || p.getCurrentMedicationRisk() == null) {
            p.setCurrentMedicationRisk(0);
        }
        if (req.synthetic() != null) {
            p.setSynthetic(req.synthetic());
        }
    }
}
