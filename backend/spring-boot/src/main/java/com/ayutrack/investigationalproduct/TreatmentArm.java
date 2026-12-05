package com.ayutrack.investigationalproduct;

import com.ayutrack.clinicaltrial.ClinicalTrial;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "treatment_arms")
public class TreatmentArm {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "arm_code", nullable = false, unique = true, length = 128)
    private String armCode;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "trial_id", nullable = false)
    private ClinicalTrial trial;

    @Column(name = "arm_name", nullable = false, length = 150)
    private String armName;

    @Column(name = "intervention_type", nullable = false, length = 100)
    private String interventionType;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private InvestigationalProduct product;

    @Column(name = "planned_dose", precision = 10, scale = 2)
    private BigDecimal plannedDose;

    @Column(name = "dose_unit", length = 50)
    private String doseUnit;

    @Column(name = "administration_route", length = 100)
    private String administrationRoute;

    @Column(name = "frequency", length = 100)
    private String frequency;

    @Column(name = "planned_duration_days")
    private Integer plannedDurationDays;

    @Column(name = "is_control_or_comparator", nullable = false)
    private boolean controlOrComparator = false;

    @Column(name = "is_synthetic", nullable = false)
    private boolean synthetic = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public String getArmCode() { return armCode; }
    public void setArmCode(String armCode) { this.armCode = armCode; }
    public ClinicalTrial getTrial() { return trial; }
    public void setTrial(ClinicalTrial trial) { this.trial = trial; }
    public String getArmName() { return armName; }
    public void setArmName(String armName) { this.armName = armName; }
    public String getInterventionType() { return interventionType; }
    public void setInterventionType(String interventionType) { this.interventionType = interventionType; }
    public InvestigationalProduct getProduct() { return product; }
    public void setProduct(InvestigationalProduct product) { this.product = product; }
    public BigDecimal getPlannedDose() { return plannedDose; }
    public void setPlannedDose(BigDecimal plannedDose) { this.plannedDose = plannedDose; }
    public String getDoseUnit() { return doseUnit; }
    public void setDoseUnit(String doseUnit) { this.doseUnit = doseUnit; }
    public String getAdministrationRoute() { return administrationRoute; }
    public void setAdministrationRoute(String administrationRoute) { this.administrationRoute = administrationRoute; }
    public String getFrequency() { return frequency; }
    public void setFrequency(String frequency) { this.frequency = frequency; }
    public Integer getPlannedDurationDays() { return plannedDurationDays; }
    public void setPlannedDurationDays(Integer plannedDurationDays) { this.plannedDurationDays = plannedDurationDays; }
    public boolean isControlOrComparator() { return controlOrComparator; }
    public void setControlOrComparator(boolean controlOrComparator) { this.controlOrComparator = controlOrComparator; }
    public boolean isSynthetic() { return synthetic; }
    public void setSynthetic(boolean synthetic) { this.synthetic = synthetic; }
    public Instant getCreatedAt() { return createdAt; }
}
