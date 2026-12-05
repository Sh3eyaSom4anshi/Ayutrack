package com.ayutrack.investigationalproduct;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public class ProductDtos {

    public record ProductRequest(
            @NotBlank @Size(max = 64) String productCode,
            @NotBlank @Size(max = 255) String productName,
            @Size(max = 255) String formulation,
            @Size(max = 100) String formulationType,
            @NotBlank @Size(max = 100) String productType,
            @NotBlank @Size(max = 100) String productCategory,
            String compositionSummary,
            @Size(max = 255) String manufacturer,
            @Size(max = 100) String batchNumber,
            String description,
            ProductStatus productStatus,
            Boolean synthetic
    ) {}

    public record ProductStatusRequest(@NotNull ProductStatus productStatus) {}

    public record IngredientRequest(
            @NotBlank @Size(max = 128) String ingredientCode,
            @NotBlank @Size(max = 255) String ingredientName,
            @Size(max = 255) String botanicalOrChemicalName,
            @Size(max = 100) String partUsed,
            @DecimalMin("0.0") BigDecimal ingredientQuantity,
            @Size(max = 50) String quantityUnit,
            Boolean activeConstituent
    ) {}

    public record IngredientResponse(
            Long id,
            String ingredientCode,
            Long productId,
            String ingredientName,
            String botanicalOrChemicalName,
            String partUsed,
            BigDecimal ingredientQuantity,
            String quantityUnit,
            boolean activeConstituent
    ) {
        public static IngredientResponse from(FormulationIngredient i) {
            return new IngredientResponse(
                    i.getId(),
                    i.getIngredientCode(),
                    i.getProduct().getId(),
                    i.getIngredientName(),
                    i.getBotanicalOrChemicalName(),
                    i.getPartUsed(),
                    i.getIngredientQuantity(),
                    i.getQuantityUnit(),
                    i.isActiveConstituent()
            );
        }
    }

    public record ProductResponse(
            Long id,
            String productCode,
            String productName,
            String formulation,
            String formulationType,
            String productType,
            String productCategory,
            String compositionSummary,
            String manufacturer,
            String batchNumber,
            String description,
            ProductStatus productStatus,
            boolean synthetic,
            List<IngredientResponse> ingredients,
            Instant createdAt,
            Instant updatedAt
    ) {
        public static ProductResponse from(InvestigationalProduct p, List<IngredientResponse> ingredients) {
            return new ProductResponse(
                    p.getId(),
                    p.getProductCode(),
                    p.getProductName(),
                    p.getFormulation(),
                    p.getFormulationType(),
                    p.getProductType(),
                    p.getProductCategory(),
                    p.getCompositionSummary(),
                    p.getManufacturer(),
                    p.getBatchNumber(),
                    p.getDescription(),
                    p.getProductStatus(),
                    p.isSynthetic(),
                    ingredients,
                    p.getCreatedAt(),
                    p.getUpdatedAt()
            );
        }
    }

    public record TreatmentArmRequest(
            @NotBlank @Size(max = 128) String armCode,
            @NotBlank @Size(max = 150) String armName,
            @NotBlank @Size(max = 100) String interventionType,
            @NotNull Long productId,
            @DecimalMin("0.0") BigDecimal plannedDose,
            @Size(max = 50) String doseUnit,
            @Size(max = 100) String administrationRoute,
            @Size(max = 100) String frequency,
            @Min(1) Integer plannedDurationDays,
            Boolean controlOrComparator
    ) {}

    public record TreatmentArmResponse(
            Long id,
            String armCode,
            Long trialId,
            String armName,
            String interventionType,
            Long productId,
            String productCode,
            String productName,
            BigDecimal plannedDose,
            String doseUnit,
            String administrationRoute,
            String frequency,
            Integer plannedDurationDays,
            boolean controlOrComparator
    ) {
        public static TreatmentArmResponse from(TreatmentArm a) {
            return new TreatmentArmResponse(
                    a.getId(),
                    a.getArmCode(),
                    a.getTrial().getId(),
                    a.getArmName(),
                    a.getInterventionType(),
                    a.getProduct().getId(),
                    a.getProduct().getProductCode(),
                    a.getProduct().getProductName(),
                    a.getPlannedDose(),
                    a.getDoseUnit(),
                    a.getAdministrationRoute(),
                    a.getFrequency(),
                    a.getPlannedDurationDays(),
                    a.isControlOrComparator()
            );
        }
    }
}
