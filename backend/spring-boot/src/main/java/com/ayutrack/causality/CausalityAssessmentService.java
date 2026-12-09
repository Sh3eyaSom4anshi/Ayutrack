package com.ayutrack.causality;

import com.ayutrack.adverseevent.AdverseEvent;
import com.ayutrack.adverseevent.AdverseEventService;
import com.ayutrack.audit.AuditLogService;
import com.ayutrack.common.PageResponse;
import com.ayutrack.exception.ConflictException;
import com.ayutrack.exception.ResourceNotFoundException;
import com.ayutrack.investigationalproduct.InvestigationalProduct;
import com.ayutrack.investigationalproduct.InvestigationalProductService;
import com.ayutrack.security.AccessScopeService;
import com.ayutrack.security.SecurityUtils;
import com.ayutrack.user.User;
import com.ayutrack.user.UserRepository;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
public class CausalityAssessmentService {

    private final CausalityAssessmentRepository causalityRepository;
    private final AdverseEventService aeService;
    private final InvestigationalProductService productService;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;
    private final AccessScopeService accessScopeService;

    public CausalityAssessmentService(
            CausalityAssessmentRepository causalityRepository,
            AdverseEventService aeService,
            InvestigationalProductService productService,
            UserRepository userRepository,
            AuditLogService auditLogService,
            AccessScopeService accessScopeService
    ) {
        this.causalityRepository = causalityRepository;
        this.aeService = aeService;
        this.productService = productService;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
        this.accessScopeService = accessScopeService;
    }

    @Transactional
    public CausalityDtos.CausalityAssessmentResponse create(CausalityDtos.CausalityAssessmentRequest req) {
        if (causalityRepository.existsByAssessmentCode(req.assessmentCode().trim())) {
            throw new ConflictException("Assessment code already exists: " + req.assessmentCode());
        }
        AdverseEvent ae = aeService.findEntity(req.adverseEventId());
        accessScopeService.assertCanAccessTrialAndSite(
                ae.getTrial().getId(), ae.getTrial().getCreatedByUserId(), ae.getSite().getId()
        );
        InvestigationalProduct product = req.suspectedProductId() != null
                ? productService.findEntity(req.suspectedProductId()) : null;
        User investigator = resolveInvestigator(req.investigatorId());

        CausalityAssessment entity = new CausalityAssessment();
        entity.setAssessmentCode(req.assessmentCode().trim());
        entity.setAdverseEvent(ae);
        entity.setInvestigator(investigator);
        entity.setAssessedByRole(req.assessedByRole() != null && !req.assessedByRole().isBlank()
                ? req.assessedByRole().trim() : "INVESTIGATOR");
        entity.setSuspectedProduct(product);
        entity.setAssessmentDate(req.assessmentDate());
        entity.setAssessmentMethod(req.assessmentMethod().trim());
        entity.setAssessmentOutcome(req.assessmentOutcome().trim());
        entity.setAssessmentStatus(req.assessmentStatus() != null && !req.assessmentStatus().isBlank()
                ? req.assessmentStatus().trim() : "FINAL");
        entity.setAssessmentNotes(req.assessmentNotes());
        entity.setSimulatedCausality(false);

        CausalityAssessment saved = causalityRepository.save(entity);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "CAUSALITY_ASSESSMENT_CREATED", "CausalityAssessment", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("adverseEventId", ae.getId(), "method", saved.getAssessmentMethod(), "outcome", saved.getAssessmentOutcome()));
        return CausalityDtos.CausalityAssessmentResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<CausalityDtos.CausalityAssessmentResponse> list(Pageable pageable) {
        AccessScopeService.EffectiveScope scope = accessScopeService.currentScope();
        return PageResponse.from(
                causalityRepository.searchScoped(
                        scope.isTrialScoped(),
                        scope.safeTrialIds(),
                        scope.userId(),
                        scope.isSiteScoped(),
                        scope.safeSiteIds(),
                        pageable
                ).map(CausalityDtos.CausalityAssessmentResponse::from)
        );
    }

    @Transactional(readOnly = true)
    public List<CausalityDtos.CausalityAssessmentResponse> listForAdverseEvent(Long adverseEventId) {
        AdverseEvent ae = aeService.findEntity(adverseEventId);
        accessScopeService.assertCanAccessTrialAndSite(
                ae.getTrial().getId(), ae.getTrial().getCreatedByUserId(), ae.getSite().getId()
        );
        return causalityRepository.findByAdverseEventIdOrderByAssessmentDateDescCreatedAtDesc(adverseEventId).stream()
                .map(CausalityDtos.CausalityAssessmentResponse::from)
                .toList();
    }

    private User resolveInvestigator(Long investigatorId) {
        Long targetId = investigatorId != null ? investigatorId : SecurityUtils.currentUserId();
        if (targetId == null) {
            return null;
        }
        return userRepository.findById(targetId)
                .orElseThrow(() -> new ResourceNotFoundException("Investigator user not found with id: " + targetId));
    }
}
