package com.ayutrack.investigationalproduct;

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

import java.util.List;
import java.util.Map;

@Service
public class InvestigationalProductService {

    private final InvestigationalProductRepository productRepository;
    private final FormulationIngredientRepository ingredientRepository;
    private final TreatmentArmRepository treatmentArmRepository;
    private final ClinicalTrialService trialService;
    private final AuditLogService auditLogService;

    public InvestigationalProductService(
            InvestigationalProductRepository productRepository,
            FormulationIngredientRepository ingredientRepository,
            TreatmentArmRepository treatmentArmRepository,
            ClinicalTrialService trialService,
            AuditLogService auditLogService
    ) {
        this.productRepository = productRepository;
        this.ingredientRepository = ingredientRepository;
        this.treatmentArmRepository = treatmentArmRepository;
        this.trialService = trialService;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public ProductDtos.ProductResponse create(ProductDtos.ProductRequest req) {
        if (productRepository.existsByProductCode(req.productCode().trim())) {
            throw new ConflictException("Product code already exists: " + req.productCode());
        }
        InvestigationalProduct p = new InvestigationalProduct();
        applyFields(p, req);
        InvestigationalProduct saved = productRepository.save(p);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "PRODUCT_CREATED", "InvestigationalProduct", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("productCode", saved.getProductCode()));
        return ProductDtos.ProductResponse.from(saved, List.of());
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductDtos.ProductResponse> list(String search, ProductStatus status, Pageable pageable) {
        Page<InvestigationalProduct> page;
        if (search != null && !search.isBlank()) {
            String q = search.trim();
            page = productRepository.findByProductNameContainingIgnoreCaseOrProductCodeContainingIgnoreCase(q, q, pageable);
        } else if (status != null) {
            page = productRepository.findByProductStatus(status, pageable);
        } else {
            page = productRepository.findAll(pageable);
        }
        return PageResponse.from(page.map(p -> ProductDtos.ProductResponse.from(p,
                ingredientRepository.findByProductId(p.getId()).stream().map(ProductDtos.IngredientResponse::from).toList())));
    }

    @Transactional(readOnly = true)
    public ProductDtos.ProductResponse get(Long id) {
        InvestigationalProduct p = findEntity(id);
        List<ProductDtos.IngredientResponse> ingredients = ingredientRepository.findByProductId(id).stream()
                .map(ProductDtos.IngredientResponse::from).toList();
        return ProductDtos.ProductResponse.from(p, ingredients);
    }

    @Transactional
    public ProductDtos.ProductResponse update(Long id, ProductDtos.ProductRequest req) {
        InvestigationalProduct p = findEntity(id);
        if (!p.getProductCode().equals(req.productCode().trim()) && productRepository.existsByProductCode(req.productCode().trim())) {
            throw new ConflictException("Product code already exists: " + req.productCode());
        }
        applyFields(p, req);
        InvestigationalProduct saved = productRepository.save(p);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "PRODUCT_UPDATED", "InvestigationalProduct", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("productCode", saved.getProductCode()));
        List<ProductDtos.IngredientResponse> ingredients = ingredientRepository.findByProductId(id).stream()
                .map(ProductDtos.IngredientResponse::from).toList();
        return ProductDtos.ProductResponse.from(saved, ingredients);
    }

    @Transactional
    public ProductDtos.ProductResponse updateStatus(Long id, ProductDtos.ProductStatusRequest req) {
        InvestigationalProduct p = findEntity(id);
        p.setProductStatus(req.productStatus());
        InvestigationalProduct saved = productRepository.save(p);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "PRODUCT_STATUS_CHANGED", "InvestigationalProduct", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("status", req.productStatus().name()));
        List<ProductDtos.IngredientResponse> ingredients = ingredientRepository.findByProductId(id).stream()
                .map(ProductDtos.IngredientResponse::from).toList();
        return ProductDtos.ProductResponse.from(saved, ingredients);
    }

    @Transactional
    public ProductDtos.IngredientResponse addIngredient(Long productId, ProductDtos.IngredientRequest req) {
        InvestigationalProduct product = findEntity(productId);
        if (ingredientRepository.existsByIngredientCode(req.ingredientCode().trim())) {
            throw new ConflictException("Ingredient code already exists: " + req.ingredientCode());
        }
        FormulationIngredient ing = new FormulationIngredient();
        ing.setIngredientCode(req.ingredientCode().trim());
        ing.setProduct(product);
        ing.setIngredientName(req.ingredientName().trim());
        ing.setBotanicalOrChemicalName(req.botanicalOrChemicalName());
        ing.setPartUsed(req.partUsed());
        ing.setIngredientQuantity(req.ingredientQuantity());
        ing.setQuantityUnit(req.quantityUnit());
        ing.setActiveConstituent(req.activeConstituent() == null || req.activeConstituent());
        FormulationIngredient saved = ingredientRepository.save(ing);
        return ProductDtos.IngredientResponse.from(saved);
    }

    @Transactional
    public ProductDtos.TreatmentArmResponse createTreatmentArm(Long trialId, ProductDtos.TreatmentArmRequest req) {
        ClinicalTrial trial = trialService.findActiveEntity(trialId);
        InvestigationalProduct product = findEntity(req.productId());
        if (treatmentArmRepository.existsByArmCode(req.armCode().trim())) {
            throw new ConflictException("Treatment arm code already exists: " + req.armCode());
        }
        TreatmentArm arm = new TreatmentArm();
        arm.setArmCode(req.armCode().trim());
        arm.setTrial(trial);
        arm.setArmName(req.armName().trim());
        arm.setInterventionType(req.interventionType().trim());
        arm.setProduct(product);
        arm.setPlannedDose(req.plannedDose());
        arm.setDoseUnit(req.doseUnit());
        arm.setAdministrationRoute(req.administrationRoute());
        arm.setFrequency(req.frequency());
        arm.setPlannedDurationDays(req.plannedDurationDays());
        arm.setControlOrComparator(req.controlOrComparator() != null && req.controlOrComparator());
        return ProductDtos.TreatmentArmResponse.from(treatmentArmRepository.save(arm));
    }

    @Transactional(readOnly = true)
    public List<ProductDtos.TreatmentArmResponse> listTreatmentArms(Long trialId) {
        trialService.findActiveEntity(trialId);
        return treatmentArmRepository.findByTrialId(trialId).stream()
                .map(ProductDtos.TreatmentArmResponse::from)
                .toList();
    }

    public InvestigationalProduct findEntity(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Investigational product not found with id: " + id));
    }

    private void applyFields(InvestigationalProduct p, ProductDtos.ProductRequest req) {
        p.setProductCode(req.productCode().trim());
        p.setProductName(req.productName().trim());
        p.setFormulation(req.formulation());
        p.setFormulationType(req.formulationType());
        p.setProductType(req.productType().trim());
        p.setProductCategory(req.productCategory().trim());
        p.setCompositionSummary(req.compositionSummary());
        p.setManufacturer(req.manufacturer());
        p.setBatchNumber(req.batchNumber());
        p.setDescription(req.description());
        p.setProductStatus(req.productStatus() != null ? req.productStatus() : ProductStatus.ACTIVE);
        p.setSynthetic(req.synthetic() != null && req.synthetic());
    }
}
