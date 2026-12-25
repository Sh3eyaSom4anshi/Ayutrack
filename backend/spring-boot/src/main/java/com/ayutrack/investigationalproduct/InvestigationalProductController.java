package com.ayutrack.investigationalproduct;

import com.ayutrack.common.ApiResponse;
import com.ayutrack.common.PageResponse;
import com.ayutrack.common.RequestIdFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class InvestigationalProductController {

    private final InvestigationalProductService productService;

    public InvestigationalProductController(InvestigationalProductService productService) {
        this.productService = productService;
    }

    @PostMapping("/products")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESEARCH_COORDINATOR')")
    public ResponseEntity<ApiResponse<ProductDtos.ProductResponse>> create(
            @Valid @RequestBody ProductDtos.ProductRequest req,
            HttpServletRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(productService.create(req), "Investigational product created", RequestIdFilter.currentRequestId(request)));
    }

    @GetMapping("/products")
    public ApiResponse<PageResponse<ProductDtos.ProductResponse>> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) ProductStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            HttpServletRequest request
    ) {
        PageRequest pageable = PageRequest.of(page, Math.min(Math.max(size, 1), 500), Sort.by(Sort.Direction.DESC, "id"));
        return ApiResponse.ok(productService.list(search, status, pageable), RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/products/{id}")
    public ApiResponse<ProductDtos.ProductResponse> get(@PathVariable Long id, HttpServletRequest request) {
        return ApiResponse.ok(productService.get(id), RequestIdFilter.currentRequestId(request));
    }

    @PutMapping("/products/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESEARCH_COORDINATOR')")
    public ApiResponse<ProductDtos.ProductResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody ProductDtos.ProductRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(productService.update(id, req), "Investigational product updated", RequestIdFilter.currentRequestId(request));
    }

    @DeleteMapping("/products/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Void> delete(@PathVariable Long id, HttpServletRequest request) {
        productService.delete(id);
        return ApiResponse.ok(null, "Investigational product deleted", RequestIdFilter.currentRequestId(request));
    }

    @PatchMapping("/products/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESEARCH_COORDINATOR')")
    public ApiResponse<ProductDtos.ProductResponse> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody ProductDtos.ProductStatusRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(productService.updateStatus(id, req), "Product status updated", RequestIdFilter.currentRequestId(request));
    }

    @PostMapping("/products/{id}/ingredients")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESEARCH_COORDINATOR')")
    public ResponseEntity<ApiResponse<ProductDtos.IngredientResponse>> addIngredient(
            @PathVariable Long id,
            @Valid @RequestBody ProductDtos.IngredientRequest req,
            HttpServletRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(productService.addIngredient(id, req), "Ingredient added", RequestIdFilter.currentRequestId(request)));
    }

    @PutMapping("/products/{productId}/ingredients/{ingredientId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESEARCH_COORDINATOR')")
    public ApiResponse<ProductDtos.IngredientResponse> updateIngredient(
            @PathVariable Long productId,
            @PathVariable Long ingredientId,
            @Valid @RequestBody ProductDtos.IngredientRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(productService.updateIngredient(productId, ingredientId, req),
                "Ingredient updated", RequestIdFilter.currentRequestId(request));
    }

    @DeleteMapping("/products/{productId}/ingredients/{ingredientId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESEARCH_COORDINATOR')")
    public ApiResponse<Void> deleteIngredient(
            @PathVariable Long productId,
            @PathVariable Long ingredientId,
            HttpServletRequest request
    ) {
        productService.deleteIngredient(productId, ingredientId);
        return ApiResponse.ok(null, "Ingredient deleted", RequestIdFilter.currentRequestId(request));
    }

    @PostMapping("/trials/{trialId}/treatment-arms")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESEARCH_COORDINATOR')")
    public ResponseEntity<ApiResponse<ProductDtos.TreatmentArmResponse>> createTreatmentArm(
            @PathVariable Long trialId,
            @Valid @RequestBody ProductDtos.TreatmentArmRequest req,
            HttpServletRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(productService.createTreatmentArm(trialId, req), "Treatment arm created", RequestIdFilter.currentRequestId(request)));
    }

    @PutMapping("/trials/{trialId}/treatment-arms/{armId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESEARCH_COORDINATOR')")
    public ApiResponse<ProductDtos.TreatmentArmResponse> updateTreatmentArm(
            @PathVariable Long trialId,
            @PathVariable Long armId,
            @Valid @RequestBody ProductDtos.TreatmentArmRequest req,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(productService.updateTreatmentArm(trialId, armId, req),
                "Treatment arm updated", RequestIdFilter.currentRequestId(request));
    }

    @DeleteMapping("/trials/{trialId}/treatment-arms/{armId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESEARCH_COORDINATOR')")
    public ApiResponse<Void> deleteTreatmentArm(
            @PathVariable Long trialId,
            @PathVariable Long armId,
            HttpServletRequest request
    ) {
        productService.deleteTreatmentArm(trialId, armId);
        return ApiResponse.ok(null, "Treatment arm deleted", RequestIdFilter.currentRequestId(request));
    }

    @GetMapping("/trials/{trialId}/treatment-arms")
    public ApiResponse<List<ProductDtos.TreatmentArmResponse>> listTreatmentArms(
            @PathVariable Long trialId,
            HttpServletRequest request
    ) {
        return ApiResponse.ok(productService.listTreatmentArms(trialId), RequestIdFilter.currentRequestId(request));
    }
}
