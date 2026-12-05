package com.ayutrack.investigationalproduct;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "investigational_products")
public class InvestigationalProduct {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "product_code", nullable = false, unique = true, length = 64)
    private String productCode;

    @Column(name = "product_name", nullable = false, length = 255)
    private String productName;

    @Column(name = "formulation", length = 255)
    private String formulation;

    @Column(name = "formulation_type", length = 100)
    private String formulationType;

    @Column(name = "product_type", nullable = false, length = 100)
    private String productType;

    @Column(name = "product_category", nullable = false, length = 100)
    private String productCategory;

    @Column(name = "composition_summary", columnDefinition = "TEXT")
    private String compositionSummary;

    @Column(name = "manufacturer", length = 255)
    private String manufacturer;

    @Column(name = "batch_number", length = 100)
    private String batchNumber;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(name = "product_status", nullable = false, length = 40)
    private ProductStatus productStatus = ProductStatus.ACTIVE;

    @Column(name = "is_synthetic", nullable = false)
    private boolean synthetic = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getProductCode() { return productCode; }
    public void setProductCode(String productCode) { this.productCode = productCode; }
    public String getProductName() { return productName; }
    public void setProductName(String productName) { this.productName = productName; }
    public String getFormulation() { return formulation; }
    public void setFormulation(String formulation) { this.formulation = formulation; }
    public String getFormulationType() { return formulationType; }
    public void setFormulationType(String formulationType) { this.formulationType = formulationType; }
    public String getProductType() { return productType; }
    public void setProductType(String productType) { this.productType = productType; }
    public String getProductCategory() { return productCategory; }
    public void setProductCategory(String productCategory) { this.productCategory = productCategory; }
    public String getCompositionSummary() { return compositionSummary; }
    public void setCompositionSummary(String compositionSummary) { this.compositionSummary = compositionSummary; }
    public String getManufacturer() { return manufacturer; }
    public void setManufacturer(String manufacturer) { this.manufacturer = manufacturer; }
    public String getBatchNumber() { return batchNumber; }
    public void setBatchNumber(String batchNumber) { this.batchNumber = batchNumber; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public ProductStatus getProductStatus() { return productStatus; }
    public void setProductStatus(ProductStatus productStatus) { this.productStatus = productStatus; }
    public boolean isSynthetic() { return synthetic; }
    public void setSynthetic(boolean synthetic) { this.synthetic = synthetic; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
