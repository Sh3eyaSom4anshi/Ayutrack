package com.ayutrack.investigationalproduct;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "formulation_ingredients")
public class FormulationIngredient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ingredient_code", nullable = false, unique = true, length = 128)
    private String ingredientCode;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private InvestigationalProduct product;

    @Column(name = "ingredient_name", nullable = false, length = 255)
    private String ingredientName;

    @Column(name = "botanical_or_chemical_name", length = 255)
    private String botanicalOrChemicalName;

    @Column(name = "part_used", length = 100)
    private String partUsed;

    @Column(name = "ingredient_quantity", precision = 10, scale = 3)
    private BigDecimal ingredientQuantity;

    @Column(name = "quantity_unit", length = 50)
    private String quantityUnit;

    @Column(name = "is_active_constituent", nullable = false)
    private boolean activeConstituent = true;

    @Column(name = "is_synthetic", nullable = false)
    private boolean synthetic = false;

    public Long getId() { return id; }
    public String getIngredientCode() { return ingredientCode; }
    public void setIngredientCode(String ingredientCode) { this.ingredientCode = ingredientCode; }
    public InvestigationalProduct getProduct() { return product; }
    public void setProduct(InvestigationalProduct product) { this.product = product; }
    public String getIngredientName() { return ingredientName; }
    public void setIngredientName(String ingredientName) { this.ingredientName = ingredientName; }
    public String getBotanicalOrChemicalName() { return botanicalOrChemicalName; }
    public void setBotanicalOrChemicalName(String botanicalOrChemicalName) { this.botanicalOrChemicalName = botanicalOrChemicalName; }
    public String getPartUsed() { return partUsed; }
    public void setPartUsed(String partUsed) { this.partUsed = partUsed; }
    public BigDecimal getIngredientQuantity() { return ingredientQuantity; }
    public void setIngredientQuantity(BigDecimal ingredientQuantity) { this.ingredientQuantity = ingredientQuantity; }
    public String getQuantityUnit() { return quantityUnit; }
    public void setQuantityUnit(String quantityUnit) { this.quantityUnit = quantityUnit; }
    public boolean isActiveConstituent() { return activeConstituent; }
    public void setActiveConstituent(boolean activeConstituent) { this.activeConstituent = activeConstituent; }
    public boolean isSynthetic() { return synthetic; }
    public void setSynthetic(boolean synthetic) { this.synthetic = synthetic; }
}
