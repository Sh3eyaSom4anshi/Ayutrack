package com.ayutrack.researchsite;

import com.ayutrack.audit.AuditLogService;
import com.ayutrack.clinicaltrial.ClinicalTrial;
import com.ayutrack.clinicaltrial.ClinicalTrialService;
import com.ayutrack.common.PageResponse;
import com.ayutrack.exception.ConflictException;
import com.ayutrack.exception.ResourceNotFoundException;
import com.ayutrack.security.AccessScopeService;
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
    private final AccessScopeService accessScopeService;

    public ResearchSiteService(
            ResearchSiteRepository siteRepository,
            TrialSiteRepository trialSiteRepository,
            ClinicalTrialService trialService,
            AuditLogService auditLogService,
            AccessScopeService accessScopeService
    ) {
        this.siteRepository = siteRepository;
        this.trialSiteRepository = trialSiteRepository;
        this.trialService = trialService;
        this.auditLogService = auditLogService;
        this.accessScopeService = accessScopeService;
    }

    @Transactional
    public ResearchSiteDtos.SiteResponse create(ResearchSiteDtos.SiteRequest req) {
        if (siteRepository.existsBySiteCode(req.siteCode().trim())) {
            throw new ConflictException("Site code already exists: " + req.siteCode());
        }
        ResearchSite site = new ResearchSite();
        applyFields(site, req);
        ResearchSite saved = siteRepository.save(site);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "SITE_CREATED", "ResearchSite", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("siteCode", saved.getSiteCode()));
        return ResearchSiteDtos.SiteResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<ResearchSiteDtos.SiteResponse> list(String search, Pageable pageable) {
        String q = (search != null && !search.isBlank()) ? search.trim() : null;
        AccessScopeService.EffectiveScope scope = accessScopeService.currentScope();
        Page<ResearchSite> page = siteRepository.searchSites(q, scope.isSiteScoped(), scope.safeSiteIds(), pageable);
        return PageResponse.from(page.map(ResearchSiteDtos.SiteResponse::from));
    }

    @Transactional(readOnly = true)
    public ResearchSiteDtos.SiteResponse get(Long id) {
        ResearchSite site = findEntity(id);
        accessScopeService.assertCanAccessSite(site.getId());
        return ResearchSiteDtos.SiteResponse.from(site);
    }

    @Transactional
    public ResearchSiteDtos.SiteResponse update(Long id, ResearchSiteDtos.SiteRequest req) {
        ResearchSite site = findEntity(id);
        accessScopeService.assertCanAccessSite(site.getId());
        if (!site.getSiteCode().equals(req.siteCode().trim()) && siteRepository.existsBySiteCode(req.siteCode().trim())) {
            throw new ConflictException("Site code already exists: " + req.siteCode());
        }
        applyFields(site, req);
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
        accessScopeService.assertCanAccessTrialAndSite(trial.getId(), trial.getCreatedByUserId(), site.getId());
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
        ClinicalTrial trial = trialService.findActiveEntity(trialId);
        accessScopeService.assertCanAccessTrial(trial.getId(), trial.getCreatedByUserId());
        AccessScopeService.EffectiveScope scope = accessScopeService.currentScope();
        return trialSiteRepository.findByTrialId(trialId).stream()
                .filter(ts -> !scope.isSiteScoped() || scope.siteIds().contains(ts.getSite().getId()))
                .map(ResearchSiteDtos.TrialSiteResponse::from)
                .toList();
    }

    public ResearchSite findEntity(Long id) {
        return siteRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Research site not found with id: " + id));
    }

    private void applyFields(ResearchSite s, ResearchSiteDtos.SiteRequest req) {
        s.setSiteCode(req.siteCode().trim());
        s.setSiteName(req.siteName().trim());
        s.setTier(req.tier() != null ? req.tier() : "Tier-1");
        s.setQualityScore(req.qualityScore() != null ? req.qualityScore() : BigDecimal.valueOf(0.850));
        s.setActiveInvestigators(req.activeInvestigators() != null ? req.activeInvestigators() : 1);
        s.setAddress(req.address());
        s.setCity(req.city());
        s.setState(req.state());
        s.setCountry(req.country() != null && !req.country().isBlank() ? req.country() : "India");
        s.setPrincipalInvestigator(req.principalInvestigator());
        s.setContactEmail(req.contactEmail());
        s.setContactPhone(req.contactPhone());
        s.setSiteStatus(req.siteStatus() != null ? req.siteStatus() : SiteStatus.ACTIVE);
    }
}
