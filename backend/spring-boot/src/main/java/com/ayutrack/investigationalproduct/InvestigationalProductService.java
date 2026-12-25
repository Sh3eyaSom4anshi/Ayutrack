package com.ayutrack.investigationalproduct;

import com.ayutrack.audit.AuditLogService;
import com.ayutrack.clinicaltrial.ClinicalTrial;
import com.ayutrack.clinicaltrial.ClinicalTrialService;
import com.ayutrack.common.PageResponse;
import com.ayutrack.exception.BadRequestException;
import com.ayutrack.exception.ConflictException;
import com.ayutrack.exception.ResourceNotFoundException;
import com.ayutrack.security.SecurityUtils;
import com.ayutrack.treatmentexposure.TreatmentExposureRepository;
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
    private final TreatmentExposureRepository exposureRepository;
    private final ClinicalTrialService trialService;
    private final AuditLogService auditLogService;

    public InvestigationalProductService(
            InvestigationalProductRepository productRepository,
            FormulationIngredientRepository ingredientRepository,
            TreatmentArmRepository treatmentArmRepository,
            TreatmentExposureRepository exposureRepository,
            ClinicalTrialService trialService,
            AuditLogService auditLogService
    ) {
        this.productRepository = productRepository;
        this.ingredientRepository = ingredientRepository;
        this.treatmentArmRepository = treatmentArmRepository;
        this.exposureRepository = exposureRepository;
        this.trialService = trialService;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public ProductDtos.ProductResponse create(ProductDtos.ProductRequest req) {
        if (productRepository.existsByProductCode(req.productCode().trim())) {
            throw new ConflictException("Product code already exists: " + req.productCode());
        }
        InvestigationalProduct p = new InvestigationalProduct();
        applyFields(p, req, true);
        InvestigationalProduct saved = productRepository.save(p);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "PRODUCT_CREATED", "InvestigationalProduct", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("productCode", saved.getProductCode()));
        return ProductDtos.ProductResponse.from(saved, List.of());
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductDtos.ProductResponse> list(String search, ProductStatus status, Pageable pageable) {
        String q = (search != null && !search.isBlank()) ? search.trim() : null;
        Page<InvestigationalProduct> page = productRepository.searchProducts(status, q, pageable);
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
        applyFields(p, req, false);
        InvestigationalProduct saved = productRepository.save(p);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "PRODUCT_UPDATED", "InvestigationalProduct", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("productCode", saved.getProductCode()));
        List<ProductDtos.IngredientResponse> ingredients = ingredientRepository.findByProductId(id).stream()
                .map(ProductDtos.IngredientResponse::from).toList();
        return ProductDtos.ProductResponse.from(saved, ingredients);
    }

    @Transactional
    public void delete(Long id) {
        InvestigationalProduct p = findEntity(id);
        if (treatmentArmRepository.existsByProductId(id) || exposureRepository.existsByProductId(id)) {
            throw new ConflictException("Cannot delete product while referenced by treatment arms or exposures");
        }
        String code = p.getProductCode();
        productRepository.delete(p);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "PRODUCT_DELETED", "InvestigationalProduct", String.valueOf(id), "SUCCESS",
                Map.of("productCode", code));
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
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "INGREDIENT_CREATED", "FormulationIngredient", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("productId", productId, "ingredientCode", saved.getIngredientCode()));
        return ProductDtos.IngredientResponse.from(saved);
    }

    @Transactional
    public ProductDtos.IngredientResponse updateIngredient(
            Long productId, Long ingredientId, ProductDtos.IngredientRequest req
    ) {
        findEntity(productId);
        FormulationIngredient ing = ingredientRepository.findById(ingredientId)
                .orElseThrow(() -> new ResourceNotFoundException("Formulation ingredient not found with id: " + ingredientId));
        if (!ing.getProduct().getId().equals(productId)) {
            throw new BadRequestException("Ingredient does not belong to product " + productId);
        }
        String code = req.ingredientCode().trim();
        if (!ing.getIngredientCode().equals(code) && ingredientRepository.existsByIngredientCode(code)) {
            throw new ConflictException("Ingredient code already exists: " + code);
        }
        ing.setIngredientCode(code);
        ing.setIngredientName(req.ingredientName().trim());
        ing.setBotanicalOrChemicalName(req.botanicalOrChemicalName());
        ing.setPartUsed(req.partUsed());
        ing.setIngredientQuantity(req.ingredientQuantity());
        ing.setQuantityUnit(req.quantityUnit());
        if (req.activeConstituent() != null) {
            ing.setActiveConstituent(req.activeConstituent());
        }
        FormulationIngredient saved = ingredientRepository.save(ing);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "INGREDIENT_UPDATED", "FormulationIngredient", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("productId", productId, "ingredientCode", saved.getIngredientCode()));
        return ProductDtos.IngredientResponse.from(saved);
    }

    @Transactional
    public void deleteIngredient(Long productId, Long ingredientId) {
        findEntity(productId);
        FormulationIngredient ing = ingredientRepository.findById(ingredientId)
                .orElseThrow(() -> new ResourceNotFoundException("Formulation ingredient not found with id: " + ingredientId));
        if (!ing.getProduct().getId().equals(productId)) {
            throw new BadRequestException("Ingredient does not belong to product " + productId);
        }
        String code = ing.getIngredientCode();
        ingredientRepository.delete(ing);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "INGREDIENT_DELETED", "FormulationIngredient", String.valueOf(ingredientId), "SUCCESS",
                Map.of("productId", productId, "ingredientCode", code));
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
        TreatmentArm saved = treatmentArmRepository.save(arm);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "TREATMENT_ARM_CREATED", "TreatmentArm", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("trialId", trialId, "armCode", saved.getArmCode()));
        return ProductDtos.TreatmentArmResponse.from(saved);
    }

    @Transactional
    public ProductDtos.TreatmentArmResponse updateTreatmentArm(
            Long trialId, Long armId, ProductDtos.TreatmentArmRequest req
    ) {
        trialService.findActiveEntity(trialId);
        TreatmentArm arm = treatmentArmRepository.findById(armId)
                .orElseThrow(() -> new ResourceNotFoundException("Treatment arm not found with id: " + armId));
        if (!arm.getTrial().getId().equals(trialId)) {
            throw new BadRequestException("Treatment arm does not belong to trial " + trialId);
        }
        String code = req.armCode().trim();
        if (!arm.getArmCode().equals(code) && treatmentArmRepository.existsByArmCode(code)) {
            throw new ConflictException("Treatment arm code already exists: " + code);
        }
        InvestigationalProduct product = findEntity(req.productId());
        arm.setArmCode(code);
        arm.setArmName(req.armName().trim());
        arm.setInterventionType(req.interventionType().trim());
        arm.setProduct(product);
        arm.setPlannedDose(req.plannedDose());
        arm.setDoseUnit(req.doseUnit());
        arm.setAdministrationRoute(req.administrationRoute());
        arm.setFrequency(req.frequency());
        arm.setPlannedDurationDays(req.plannedDurationDays());
        if (req.controlOrComparator() != null) {
            arm.setControlOrComparator(req.controlOrComparator());
        }
        TreatmentArm saved = treatmentArmRepository.save(arm);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "TREATMENT_ARM_UPDATED", "TreatmentArm", String.valueOf(saved.getId()), "SUCCESS",
                Map.of("trialId", trialId, "armCode", saved.getArmCode()));
        return ProductDtos.TreatmentArmResponse.from(saved);
    }

    @Transactional
    public void deleteTreatmentArm(Long trialId, Long armId) {
        trialService.findActiveEntity(trialId);
        TreatmentArm arm = treatmentArmRepository.findById(armId)
                .orElseThrow(() -> new ResourceNotFoundException("Treatment arm not found with id: " + armId));
        if (!arm.getTrial().getId().equals(trialId)) {
            throw new BadRequestException("Treatment arm does not belong to trial " + trialId);
        }
        String code = arm.getArmCode();
        treatmentArmRepository.delete(arm);
        auditLogService.record(SecurityUtils.currentUserId(), SecurityUtils.currentUsername(),
                "TREATMENT_ARM_DELETED", "TreatmentArm", String.valueOf(armId), "SUCCESS",
                Map.of("trialId", trialId, "armCode", code));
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

    private void applyFields(InvestigationalProduct p, ProductDtos.ProductRequest req, boolean isCreate) {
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
        if (req.productStatus() != null) {
            p.setProductStatus(req.productStatus());
        } else if (isCreate) {
            p.setProductStatus(ProductStatus.ACTIVE);
        }
        if (req.synthetic() != null) {
            p.setSynthetic(req.synthetic());
        }
    }
}
