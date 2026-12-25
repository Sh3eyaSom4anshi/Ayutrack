package com.ayutrack.researchsite;

import com.ayutrack.audit.AuditLogService;
import com.ayutrack.clinicaltrial.ClinicalTrial;
import com.ayutrack.clinicaltrial.ClinicalTrialService;
import com.ayutrack.common.PageResponse;
import com.ayutrack.exception.ConflictException;
import com.ayutrack.exception.ResourceNotFoundException;
import com.ayutrack.security.SecurityUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Service
public class ResearchSiteService {

    private final ResearchSiteRepository siteRepository;
    private final TrialSiteRepository trialSiteRepository;
    private final ClinicalTrialService trialService;
    private final AuditLogService auditLogService;

    public ResearchSiteService(
            ResearchSiteRepository siteRepository,
            TrialSiteRepository trialSiteRepository,
            ClinicalTrialService trialService,
            AuditLogService auditLogService
    ) {
        this.siteRepository = siteRepository;
        this.trialSiteRepository = trialSiteRepository;
        this.trialService = trialService;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public ResearchSiteDtos.SiteResponse create(ResearchSiteDtos.SiteRequest req) {
        if (siteRepository.existsBySiteCode(req.siteCode().trim())) {
            throw new ConflictException("Site code already exists: " + req.siteCode());
        }
        ResearchSite site = new ResearchSite();
        applyFields(site, req, true);
        ResearchSite saved = siteRepository.save(site);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "SITE_CREATED", "ResearchSite", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("siteCode", saved.getSiteCode()));
        return ResearchSiteDtos.SiteResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<ResearchSiteDtos.SiteResponse> list(String search, SiteStatus status, Pageable pageable) {
        String q = (search != null && !search.isBlank()) ? search.trim() : null;
        Page<ResearchSite> page = siteRepository.searchSites(status, q, pageable);
        return PageResponse.from(page.map(ResearchSiteDtos.SiteResponse::from));
    }

    @Transactional(readOnly = true)
    public ResearchSiteDtos.SiteResponse get(Long id) {
        return ResearchSiteDtos.SiteResponse.from(findEntity(id));
    }

    @Transactional
    public ResearchSiteDtos.SiteResponse update(Long id, ResearchSiteDtos.SiteRequest req) {
        ResearchSite site = findEntity(id);
        if (!site.getSiteCode().equals(req.siteCode().trim()) && siteRepository.existsBySiteCode(req.siteCode().trim())) {
            throw new ConflictException("Site code already exists: " + req.siteCode());
        }
        applyFields(site, req, false);
        ResearchSite saved = siteRepository.save(site);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "SITE_UPDATED", "ResearchSite", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("siteCode", saved.getSiteCode()));
        return ResearchSiteDtos.SiteResponse.from(saved);
    }

    @Transactional
    public void delete(Long id) {
        ResearchSite site = findEntity(id);
        if (trialSiteRepository.existsBySiteId(id)) {
            throw new ConflictException("Cannot delete research site while it is associated with clinical trials");
        }
        siteRepository.delete(site);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "SITE_DELETED", "ResearchSite", String.valueOf(id), "SUCCESS",
                Map.of("siteCode", site.getSiteCode()));
    }

    @Transactional
    public ResearchSiteDtos.TrialSiteResponse assignToTrial(Long trialId, Long siteId, ResearchSiteDtos.AssignSiteRequest req) {
        ClinicalTrial trial = trialService.findActiveEntity(trialId);
        ResearchSite site = findEntity(siteId);
        if (trialSiteRepository.existsByTrialIdAndSiteId(trialId, siteId)) {
            throw new ConflictException("Site is already assigned to trial");
        }
        TrialSite ts = new TrialSite();
        ts.setTrial(trial);
        ts.setSite(site);
        if (req != null) {
            ts.setPlannedParticipants(req.plannedParticipants() != null ? req.plannedParticipants() : 0);
            ts.setEnrolledParticipants(req.enrolledParticipants() != null ? req.enrolledParticipants() : 0);
            ts.setSiteQuality(req.siteQuality() != null ? req.siteQuality() : site.getQualityScore());
            ts.setActivationDelayDays(req.activationDelayDays() != null ? req.activationDelayDays() : 0);
            ts.setProtocolDeviations(req.protocolDeviations() != null ? req.protocolDeviations() : 0);
            ts.setSiteStatus(req.siteStatus() != null ? req.siteStatus() : SiteStatus.ACTIVE);
            ts.setActivationDate(req.activationDate());
        } else {
            ts.setSiteQuality(site.getQualityScore());
        }
        TrialSite saved = trialSiteRepository.save(ts);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "TRIAL_SITE_ASSIGNED", "TrialSite", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("trialId", trialId, "siteId", siteId));
        return ResearchSiteDtos.TrialSiteResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<ResearchSiteDtos.TrialSiteResponse> listForTrial(Long trialId) {
        trialService.findActiveEntity(trialId);
        return trialSiteRepository.findByTrialId(trialId).stream()
                .map(ResearchSiteDtos.TrialSiteResponse::from)
                .toList();
    }

    public ResearchSite findEntity(Long id) {
        return siteRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Research site not found with id: " + id));
    }

    private void applyFields(ResearchSite s, ResearchSiteDtos.SiteRequest req, boolean isCreate) {
        s.setSiteCode(req.siteCode().trim());
        s.setSiteName(req.siteName().trim());
        if (req.tier() != null) {
            s.setTier(req.tier());
        } else if (isCreate || s.getTier() == null) {
            s.setTier("Tier-1");
        }
        if (req.qualityScore() != null) {
            s.setQualityScore(req.qualityScore());
        } else if (isCreate || s.getQualityScore() == null) {
            s.setQualityScore(BigDecimal.valueOf(0.850));
        }
        if (req.activeInvestigators() != null) {
            s.setActiveInvestigators(req.activeInvestigators());
        } else if (isCreate || s.getActiveInvestigators() == null) {
            s.setActiveInvestigators(1);
        }
        s.setAddress(req.address());
        s.setCity(req.city());
        s.setState(req.state());
        if (req.country() != null && !req.country().isBlank()) {
            s.setCountry(req.country());
        } else if (isCreate || s.getCountry() == null) {
            s.setCountry("India");
        }
        s.setPrincipalInvestigator(req.principalInvestigator());
        s.setContactEmail(req.contactEmail());
        s.setContactPhone(req.contactPhone());
        if (req.siteStatus() != null) {
            s.setSiteStatus(req.siteStatus());
        } else if (isCreate) {
            s.setSiteStatus(SiteStatus.ACTIVE);
        }
    }
}
