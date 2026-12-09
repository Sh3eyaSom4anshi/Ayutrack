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
import com.ayutrack.security.AccessScopeService;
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
    private final AccessScopeService accessScopeService;

    public ParticipantService(
            ParticipantRepository participantRepository,
            ClinicalTrialService trialService,
            ResearchSiteService siteService,
            TrialSiteRepository trialSiteRepository,
            AuditLogService auditLogService,
            AccessScopeService accessScopeService
    ) {
        this.participantRepository = participantRepository;
        this.trialService = trialService;
        this.siteService = siteService;
        this.trialSiteRepository = trialSiteRepository;
        this.auditLogService = auditLogService;
        this.accessScopeService = accessScopeService;
    }

    @Transactional
    public ParticipantDtos.ParticipantResponse create(ParticipantDtos.ParticipantRequest req) {
        String code = req.participantCode().trim();
        if (participantRepository.existsByParticipantCode(code)) {
            throw new ConflictException("Participant code already exists: " + code);
        }
        ClinicalTrial trial = trialService.findActiveEntity(req.trialId());
        ResearchSite site = siteService.findEntity(req.siteId());
        accessScopeService.assertCanAccessTrialAndSite(trial.getId(), trial.getCreatedByUserId(), site.getId());
        validateTrialSiteAssociation(trial.getId(), site.getId());

        Participant p = new Participant();
        applyFields(p, req, trial, site);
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
        AccessScopeService.EffectiveScope scope = accessScopeService.currentScope();
        Page<Participant> page = participantRepository.searchParticipants(
                trialId,
                siteId,
                status,
                q,
                scope.isTrialScoped(),
                scope.safeTrialIds(),
                scope.userId(),
                scope.isSiteScoped(),
                scope.safeSiteIds(),
                pageable
        );
        return PageResponse.from(page.map(ParticipantDtos.ParticipantResponse::from));
    }

    @Transactional(readOnly = true)
    public ParticipantDtos.ParticipantResponse get(Long id) {
        Participant p = findEntity(id);
        accessScopeService.assertCanAccessTrialAndSite(
                p.getTrial().getId(), p.getTrial().getCreatedByUserId(), p.getSite().getId()
        );
        return ParticipantDtos.ParticipantResponse.from(p);
    }

    @Transactional
    public ParticipantDtos.ParticipantResponse update(Long id, ParticipantDtos.ParticipantRequest req) {
        Participant p = findEntity(id);
        accessScopeService.assertCanAccessTrialAndSite(
                p.getTrial().getId(), p.getTrial().getCreatedByUserId(), p.getSite().getId()
        );
        String code = req.participantCode().trim();
        if (!p.getParticipantCode().equals(code) && participantRepository.existsByParticipantCode(code)) {
            throw new ConflictException("Participant code already exists: " + code);
        }
        ClinicalTrial trial = trialService.findActiveEntity(req.trialId());
        ResearchSite site = siteService.findEntity(req.siteId());
        accessScopeService.assertCanAccessTrialAndSite(trial.getId(), trial.getCreatedByUserId(), site.getId());
        validateTrialSiteAssociation(trial.getId(), site.getId());

        applyFields(p, req, trial, site);
        Participant saved = participantRepository.save(p);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "PARTICIPANT_UPDATED", "Participant", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("participantCode", saved.getParticipantCode()));
        return ParticipantDtos.ParticipantResponse.from(saved);
    }

    @Transactional
    public ParticipantDtos.ParticipantResponse updateStatus(Long id, ParticipantDtos.ParticipantStatusRequest req) {
        Participant p = findEntity(id);
        accessScopeService.assertCanAccessTrialAndSite(
                p.getTrial().getId(), p.getTrial().getCreatedByUserId(), p.getSite().getId()
        );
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
        ClinicalTrial trial = trialService.findActiveEntity(trialId);
        accessScopeService.assertCanAccessTrial(trial.getId(), trial.getCreatedByUserId());
        AccessScopeService.EffectiveScope scope = accessScopeService.currentScope();
        Page<Participant> page = participantRepository.searchParticipants(
                trialId,
                null,
                null,
                null,
                scope.isTrialScoped(),
                scope.safeTrialIds(),
                scope.userId(),
                scope.isSiteScoped(),
                scope.safeSiteIds(),
                pageable
        );
        return PageResponse.from(page.map(ParticipantDtos.ParticipantResponse::from));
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

    private void applyFields(Participant p, ParticipantDtos.ParticipantRequest req, ClinicalTrial trial, ResearchSite site) {
        p.setParticipantCode(req.participantCode().trim());
        p.setTrial(trial);
        p.setSite(site);
        p.setEnrollmentDate(req.enrollmentDate());
        p.setEnrollmentStatus(req.enrollmentStatus() != null ? req.enrollmentStatus() : EnrollmentStatus.ENROLLED);
        p.setAge(req.age());
        p.setSex(req.sex());
        p.setMedicalHistoryScore(req.medicalHistoryScore() != null ? req.medicalHistoryScore() : 0);
        p.setCurrentMedicationRisk(req.currentMedicationRisk() != null ? req.currentMedicationRisk() : 0);
        p.setSynthetic(req.synthetic() != null && req.synthetic());
    }
}
