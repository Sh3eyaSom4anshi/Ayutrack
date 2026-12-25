package com.ayutrack.clinicaltrial;

import com.ayutrack.audit.AuditLogService;
import com.ayutrack.common.PageResponse;
import com.ayutrack.exception.BadRequestException;
import com.ayutrack.exception.ConflictException;
import com.ayutrack.exception.ResourceNotFoundException;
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

    public ClinicalTrialService(ClinicalTrialRepository trialRepository, AuditLogService auditLogService) {
        this.trialRepository = trialRepository;
        this.auditLogService = auditLogService;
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
        applyFields(trial, req, true);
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
        Page<ClinicalTrial> page = trialRepository.searchTrials(normalizedSearch, status, normalizedPhase, pageable);
        return PageResponse.from(page.map(ClinicalTrialDtos.TrialResponse::from));
    }

    @Transactional(readOnly = true)
    public ClinicalTrialDtos.TrialResponse get(Long id) {
        return ClinicalTrialDtos.TrialResponse.from(findActiveEntity(id));
    }

    @Transactional
    public ClinicalTrialDtos.TrialResponse update(Long id, ClinicalTrialDtos.TrialRequest req) {
        ClinicalTrial trial = findActiveEntity(id);
        validateDates(req);

        if (!trial.getTrialCode().equals(req.trialCode().trim()) && trialRepository.existsByTrialCode(req.trialCode().trim())) {
            throw new ConflictException("Trial code already exists: " + req.trialCode());
        }
        if (!trial.getProtocolNumber().equals(req.protocolNumber().trim()) && trialRepository.existsByProtocolNumber(req.protocolNumber().trim())) {
            throw new ConflictException("Protocol number already exists: " + req.protocolNumber());
        }

        applyFields(trial, req, false);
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

    private void applyFields(ClinicalTrial t, ClinicalTrialDtos.TrialRequest req, boolean isCreate) {
        t.setTrialCode(req.trialCode().trim());
        t.setTrialTitle(req.trialTitle().trim());
        t.setDescription(req.description());
        t.setPhase(req.phase().trim());
        if (req.studyType() != null && !req.studyType().isBlank()) {
            t.setStudyType(req.studyType().trim());
        } else if (isCreate || t.getStudyType() == null) {
            t.setStudyType("Interventional");
        }
        t.setTherapeuticArea(req.therapeuticArea());
        t.setProtocolNumber(req.protocolNumber().trim());
        t.setSponsor(req.sponsor().trim());
        t.setStartDate(req.startDate());
        t.setEndDate(req.endDate());
        if (req.snapshotDate() != null || isCreate) {
            t.setSnapshotDate(req.snapshotDate());
        }
        int planned = req.plannedParticipants() != null
                ? req.plannedParticipants()
                : (isCreate || t.getPlannedParticipants() == null ? 0 : t.getPlannedParticipants());
        int enrolled = req.enrolledParticipants() != null
                ? req.enrolledParticipants()
                : (isCreate || t.getEnrolledParticipants() == null ? 0 : t.getEnrolledParticipants());
        t.setPlannedParticipants(planned);
        t.setEnrolledParticipants(enrolled);
        if (req.recruitmentRate() != null) {
            t.setRecruitmentRate(req.recruitmentRate());
        } else if (planned > 0) {
            t.setRecruitmentRate(BigDecimal.valueOf((double) enrolled / planned).min(BigDecimal.ONE).setScale(4, RoundingMode.HALF_UP));
        } else if (isCreate) {
            t.setRecruitmentRate(BigDecimal.ZERO);
        }
        if (req.numberOfSites() != null || isCreate) {
            t.setNumberOfSites(req.numberOfSites() != null ? req.numberOfSites() : 0);
        }
        if (req.meanSiteActivationDelay() != null || isCreate) {
            t.setMeanSiteActivationDelay(req.meanSiteActivationDelay() != null ? req.meanSiteActivationDelay() : BigDecimal.ZERO);
        }
        if (req.protocolDeviations() != null || isCreate) {
            t.setProtocolDeviations(req.protocolDeviations() != null ? req.protocolDeviations() : 0);
        }
        int totalVisits = req.totalVisits() != null
                ? req.totalVisits()
                : (isCreate || t.getTotalVisits() == null ? 0 : t.getTotalVisits());
        int completedVisits = req.completedVisits() != null
                ? req.completedVisits()
                : (isCreate || t.getCompletedVisits() == null ? 0 : t.getCompletedVisits());
        t.setTotalVisits(totalVisits);
        t.setCompletedVisits(completedVisits);
        if (req.overdueVisits() != null || isCreate) {
            t.setOverdueVisits(req.overdueVisits() != null ? req.overdueVisits() : 0);
        }
        if (req.visitCompletionRate() != null) {
            t.setVisitCompletionRate(req.visitCompletionRate());
        } else if (totalVisits > 0) {
            t.setVisitCompletionRate(BigDecimal.valueOf((double) completedVisits / totalVisits).min(BigDecimal.ONE).setScale(4, RoundingMode.HALF_UP));
        } else if (isCreate) {
            t.setVisitCompletionRate(BigDecimal.ZERO);
        }
        if (req.status() != null) {
            t.setStatus(req.status());
        } else if (isCreate) {
            t.setStatus(TrialStatus.PLANNED);
        }
        if (req.synthetic() != null) {
            t.setSynthetic(req.synthetic());
        }
    }
}
