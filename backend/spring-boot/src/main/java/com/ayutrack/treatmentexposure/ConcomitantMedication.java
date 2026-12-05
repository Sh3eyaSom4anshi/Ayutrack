package com.ayutrack.treatmentexposure;

import com.ayutrack.clinicaltrial.ClinicalTrial;
import com.ayutrack.participant.Participant;
import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "concomitant_medications")
public class ConcomitantMedication {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "medication_code", nullable = false, unique = true, length = 128)
    private String medicationCode;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "participant_id", nullable = false)
    private Participant participant;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "trial_id", nullable = false)
    private ClinicalTrial trial;

    @Column(name = "medication_name", length = 255)
    private String medicationName;

    @Column(name = "formulation", length = 150)
    private String formulation;

    @Column(name = "dose", length = 100)
    private String dose;

    @Column(name = "frequency", length = 100)
    private String frequency;

    @Column(name = "route", length = 100)
    private String route;

    @Column(name = "start_date")
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @Column(name = "indication", length = 255)
    private String indication;

    @Column(name = "is_synthetic", nullable = false)
    private boolean synthetic = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public String getMedicationCode() { return medicationCode; }
    public void setMedicationCode(String medicationCode) { this.medicationCode = medicationCode; }
    public Participant getParticipant() { return participant; }
    public void setParticipant(Participant participant) { this.participant = participant; }
    public ClinicalTrial getTrial() { return trial; }
    public void setTrial(ClinicalTrial trial) { this.trial = trial; }
    public String getMedicationName() { return medicationName; }
    public void setMedicationName(String medicationName) { this.medicationName = medicationName; }
    public String getFormulation() { return formulation; }
    public void setFormulation(String formulation) { this.formulation = formulation; }
    public String getDose() { return dose; }
    public void setDose(String dose) { this.dose = dose; }
    public String getFrequency() { return frequency; }
    public void setFrequency(String frequency) { this.frequency = frequency; }
    public String getRoute() { return route; }
    public void setRoute(String route) { this.route = route; }
    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }
    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }
    public String getIndication() { return indication; }
    public void setIndication(String indication) { this.indication = indication; }
    public boolean isSynthetic() { return synthetic; }
    public void setSynthetic(boolean synthetic) { this.synthetic = synthetic; }
    public Instant getCreatedAt() { return createdAt; }
}
