package com.ayutrack.clinicaltrial;

import com.ayutrack.audit.AuditLogService;
import com.ayutrack.common.PageResponse;
import com.ayutrack.exception.BadRequestException;
import com.ayutrack.exception.ConflictException;
import com.ayutrack.exception.ResourceNotFoundException;
import com.ayutrack.security.AccessScopeService;
import com.ayutrack.security.SecurityUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Map;

@Service
public class ClinicalTrialService {

    private final ClinicalTrialRepository trialRepository;
    private final AuditLogService auditLogService;
    private final AccessScopeService accessScopeService;

    public ClinicalTrialService(
            ClinicalTrialRepository trialRepository,
            AuditLogService auditLogService,
            AccessScopeService accessScopeService
    ) {
        this.trialRepository = trialRepository;
        this.auditLogService = auditLogService;
        this.accessScopeService = accessScopeService;
    }

    @Transactional
    public ClinicalTrialDtos.TrialResponse create(ClinicalTrialDtos.TrialRequest req) {
        if (trialRepository.existsByTrialCode(req.trialCode().trim())) {
            throw new ConflictException("Trial code already exists: " + req.trialCode());
        }
        if (trialRepository.existsByProtocolNumber(req.protocolNumber().trim())) {
            throw new ConflictException("Protocol number already exists: " + req.protocolNumber());
        }
        validateDates(req);

        ClinicalTrial trial = new ClinicalTrial();
        applyFields(trial, req);
        trial.setCreatedByUserId(SecurityUtils.currentUserId());
        ClinicalTrial saved = trialRepository.save(trial);

        auditLogService.record(
                SecurityUtils.currentUserId(),
                SecurityUtils.currentUsername(),
                "TRIAL_CREATED",
                "ClinicalTrial",
                String.valueOf(saved.getId()),
                "SUCCESS",
                Map.of("trialCode", saved.getTrialCode(), "phase", saved.getPhase())
        );
        return ClinicalTrialDtos.TrialResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<ClinicalTrialDtos.TrialResponse> list(String search, TrialStatus status, String phase, Pageable pageable) {
        String normalizedSearch = (search != null && !search.isBlank()) ? search.trim() : null;
        String normalizedPhase = (phase != null && !phase.isBlank()) ? phase.trim() : null;
        AccessScopeService.EffectiveScope scope = accessScopeService.currentScope();
        Page<ClinicalTrial> page = trialRepository.searchTrials(
                normalizedSearch,
                status,
                normalizedPhase,
                scope.isTrialScoped(),
                scope.safeTrialIds(),
                scope.userId(),
                pageable
        );
        return PageResponse.from(page.map(ClinicalTrialDtos.TrialResponse::from));
    }

    @Transactional(readOnly = true)
    public ClinicalTrialDtos.TrialResponse get(Long id) {
        ClinicalTrial trial = findActiveEntity(id);
        accessScopeService.assertCanAccessTrial(trial.getId(), trial.getCreatedByUserId());
        return ClinicalTrialDtos.TrialResponse.from(trial);
    }

    @Transactional
    public ClinicalTrialDtos.TrialResponse update(Long id, ClinicalTrialDtos.TrialRequest req) {
        ClinicalTrial trial = findActiveEntity(id);
        accessScopeService.assertCanAccessTrial(trial.getId(), trial.getCreatedByUserId());
        validateDates(req);

        if (!trial.getTrialCode().equals(req.trialCode().trim()) && trialRepository.existsByTrialCode(req.trialCode().trim())) {
            throw new ConflictException("Trial code already exists: " + req.trialCode());
        }
        if (!trial.getProtocolNumber().equals(req.protocolNumber().trim()) && trialRepository.existsByProtocolNumber(req.protocolNumber().trim())) {
            throw new ConflictException("Protocol number already exists: " + req.protocolNumber());
        }

        applyFields(trial, req);
        ClinicalTrial saved = trialRepository.save(trial);

        auditLogService.record(
                SecurityUtils.currentUserId(),
                SecurityUtils.currentUsername(),
                "TRIAL_UPDATED",
                "ClinicalTrial",
                String.valueOf(saved.getId()),
                "SUCCESS",
                Map.of("trialCode", saved.getTrialCode())
        );
        return ClinicalTrialDtos.TrialResponse.from(saved);
    }

    @Transactional
    public ClinicalTrialDtos.TrialResponse updateStatus(Long id, ClinicalTrialDtos.TrialStatusRequest req) {
        ClinicalTrial trial = findActiveEntity(id);
        accessScopeService.assertCanAccessTrial(trial.getId(), trial.getCreatedByUserId());
        TrialStatus oldStatus = trial.getStatus();
        trial.setStatus(req.status());
        ClinicalTrial saved = trialRepository.save(trial);

        auditLogService.record(
                SecurityUtils.currentUserId(),
                SecurityUtils.currentUsername(),
                "TRIAL_STATUS_CHANGED",
                "ClinicalTrial",
                String.valueOf(saved.getId()),
                "SUCCESS",
                Map.of("from", oldStatus.name(), "to", req.status().name())
        );
        return ClinicalTrialDtos.TrialResponse.from(saved);
    }

    @Transactional
    public void deactivateOrSoftDelete(Long id) {
        ClinicalTrial trial = findActiveEntity(id);
        trial.setDeleted(true);
        trial.setStatus(TrialStatus.INACTIVE);
        trialRepository.save(trial);

        auditLogService.record(
                SecurityUtils.currentUserId(),
                SecurityUtils.currentUsername(),
                "TRIAL_SOFT_DELETED",
                "ClinicalTrial",
                String.valueOf(trial.getId()),
                "SUCCESS",
                Map.of("trialCode", trial.getTrialCode())
        );
    }

    public ClinicalTrial findActiveEntity(Long id) {
        return trialRepository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new ResourceNotFoundException("Clinical trial not found with id: " + id));
    }

    private void validateDates(ClinicalTrialDtos.TrialRequest req) {
        if (req.endDate() != null && req.endDate().isBefore(req.startDate())) {
            throw new BadRequestException("Trial endDate cannot be before startDate");
        }
    }

    private void applyFields(ClinicalTrial t, ClinicalTrialDtos.TrialRequest req) {
        t.setTrialCode(req.trialCode().trim());
        t.setTrialTitle(req.trialTitle().trim());
        t.setDescription(req.description());
        t.setPhase(req.phase().trim());
        t.setStudyType(req.studyType() != null && !req.studyType().isBlank() ? req.studyType().trim() : "Interventional");
        t.setTherapeuticArea(req.therapeuticArea());
        t.setProtocolNumber(req.protocolNumber().trim());
        t.setSponsor(req.sponsor().trim());
        t.setStartDate(req.startDate());
        t.setEndDate(req.endDate());
        t.setSnapshotDate(req.snapshotDate());
        int planned = req.plannedParticipants() != null ? req.plannedParticipants() : 0;
        int enrolled = req.enrolledParticipants() != null ? req.enrolledParticipants() : 0;
        t.setPlannedParticipants(planned);
        t.setEnrolledParticipants(enrolled);
        if (req.recruitmentRate() != null) {
            t.setRecruitmentRate(req.recruitmentRate());
        } else if (planned > 0) {
            t.setRecruitmentRate(BigDecimal.valueOf((double) enrolled / planned).min(BigDecimal.ONE).setScale(4, RoundingMode.HALF_UP));
        }
        t.setNumberOfSites(req.numberOfSites() != null ? req.numberOfSites() : 0);
        t.setMeanSiteActivationDelay(req.meanSiteActivationDelay() != null ? req.meanSiteActivationDelay() : BigDecimal.ZERO);
        t.setProtocolDeviations(req.protocolDeviations() != null ? req.protocolDeviations() : 0);
        int totalVisits = req.totalVisits() != null ? req.totalVisits() : 0;
        int completedVisits = req.completedVisits() != null ? req.completedVisits() : 0;
        t.setTotalVisits(totalVisits);
        t.setCompletedVisits(completedVisits);
        t.setOverdueVisits(req.overdueVisits() != null ? req.overdueVisits() : 0);
        if (req.visitCompletionRate() != null) {
            t.setVisitCompletionRate(req.visitCompletionRate());
        } else if (totalVisits > 0) {
            t.setVisitCompletionRate(BigDecimal.valueOf((double) completedVisits / totalVisits).min(BigDecimal.ONE).setScale(4, RoundingMode.HALF_UP));
        }
        t.setStatus(req.status() != null ? req.status() : TrialStatus.PLANNED);
        t.setSynthetic(req.synthetic() != null && req.synthetic());
    }
}
