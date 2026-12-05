package com.ayutrack.treatmentexposure;

import com.ayutrack.clinicaltrial.ClinicalTrial;
import com.ayutrack.investigationalproduct.InvestigationalProduct;
import com.ayutrack.investigationalproduct.TreatmentArm;
import com.ayutrack.participant.Participant;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "treatment_exposures")
public class TreatmentExposure {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "exposure_code", nullable = false, unique = true, length = 128)
    private String exposureCode;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "participant_id", nullable = false)
    private Participant participant;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "trial_id", nullable = false)
    private ClinicalTrial trial;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "treatment_arm_id")
    private TreatmentArm treatmentArmEntity;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private InvestigationalProduct product;

    @Column(name = "treatment_arm", length = 150)
    private String treatmentArm;

    @Column(name = "dose", precision = 10, scale = 2)
    private BigDecimal dose;

    @Column(name = "dose_unit", length = 50)
    private String doseUnit;

    @Column(name = "route", length = 100)
    private String route;

    @Column(name = "frequency", length = 100)
    private String frequency;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @Column(name = "interruption_date")
    private LocalDate interruptionDate;

    @Column(name = "duration_days")
    private Integer durationDays;

    @Column(name = "dose_modification", length = 100)
    private String doseModification = "None";

    @Column(name = "prior_dose_modification", nullable = false)
    private boolean priorDoseModification = false;

    @Column(name = "prior_treatment_interruption", nullable = false)
    private boolean priorTreatmentInterruption = false;

    @Column(name = "adherence_status", length = 50)
    private String adherenceStatus = "High";

    @Enumerated(EnumType.STRING)
    @Column(name = "exposure_status", nullable = false, length = 40)
    private ExposureStatus exposureStatus = ExposureStatus.ONGOING;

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
    public String getExposureCode() { return exposureCode; }
    public void setExposureCode(String exposureCode) { this.exposureCode = exposureCode; }
    public Participant getParticipant() { return participant; }
    public void setParticipant(Participant participant) { this.participant = participant; }
    public ClinicalTrial getTrial() { return trial; }
    public void setTrial(ClinicalTrial trial) { this.trial = trial; }
    public TreatmentArm getTreatmentArmEntity() { return treatmentArmEntity; }
    public void setTreatmentArmEntity(TreatmentArm treatmentArmEntity) { this.treatmentArmEntity = treatmentArmEntity; }
    public InvestigationalProduct getProduct() { return product; }
    public void setProduct(InvestigationalProduct product) { this.product = product; }
    public String getTreatmentArm() { return treatmentArm; }
    public void setTreatmentArm(String treatmentArm) { this.treatmentArm = treatmentArm; }
    public BigDecimal getDose() { return dose; }
    public void setDose(BigDecimal dose) { this.dose = dose; }
    public String getDoseUnit() { return doseUnit; }
    public void setDoseUnit(String doseUnit) { this.doseUnit = doseUnit; }
    public String getRoute() { return route; }
    public void setRoute(String route) { this.route = route; }
    public String getFrequency() { return frequency; }
    public void setFrequency(String frequency) { this.frequency = frequency; }
    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }
    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }
    public LocalDate getInterruptionDate() { return interruptionDate; }
    public void setInterruptionDate(LocalDate interruptionDate) { this.interruptionDate = interruptionDate; }
    public Integer getDurationDays() { return durationDays; }
    public void setDurationDays(Integer durationDays) { this.durationDays = durationDays; }
    public String getDoseModification() { return doseModification; }
    public void setDoseModification(String doseModification) { this.doseModification = doseModification; }
    public boolean isPriorDoseModification() { return priorDoseModification; }
    public void setPriorDoseModification(boolean priorDoseModification) { this.priorDoseModification = priorDoseModification; }
    public boolean isPriorTreatmentInterruption() { return priorTreatmentInterruption; }
    public void setPriorTreatmentInterruption(boolean priorTreatmentInterruption) { this.priorTreatmentInterruption = priorTreatmentInterruption; }
    public String getAdherenceStatus() { return adherenceStatus; }
    public void setAdherenceStatus(String adherenceStatus) { this.adherenceStatus = adherenceStatus; }
    public ExposureStatus getExposureStatus() { return exposureStatus; }
    public void setExposureStatus(ExposureStatus exposureStatus) { this.exposureStatus = exposureStatus; }
    public boolean isSynthetic() { return synthetic; }
    public void setSynthetic(boolean synthetic) { this.synthetic = synthetic; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
