package com.ayutrack.clinicaltrial;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "clinical_trials")
public class ClinicalTrial {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "trial_code", nullable = false, unique = true, length = 64)
    private String trialCode;

    @Column(name = "trial_title", nullable = false, length = 255)
    private String trialTitle;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "phase", nullable = false, length = 50)
    private String phase;

    @Column(name = "study_type", nullable = false, length = 100)
    private String studyType = "Interventional";

    @Column(name = "therapeutic_area", length = 120)
    private String therapeuticArea;

    @Column(name = "protocol_number", nullable = false, unique = true, length = 100)
    private String protocolNumber;

    @Column(name = "sponsor", nullable = false, length = 180)
    private String sponsor;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @Column(name = "snapshot_date")
    private LocalDate snapshotDate;

    @Column(name = "planned_participants", nullable = false)
    private Integer plannedParticipants = 0;

    @Column(name = "enrolled_participants", nullable = false)
    private Integer enrolledParticipants = 0;

    @Column(name = "recruitment_rate", nullable = false, precision = 6, scale = 4)
    private BigDecimal recruitmentRate = BigDecimal.ZERO;

    @Column(name = "number_of_sites", nullable = false)
    private Integer numberOfSites = 0;

    @Column(name = "mean_site_activation_delay", nullable = false, precision = 6, scale = 2)
    private BigDecimal meanSiteActivationDelay = BigDecimal.ZERO;

    @Column(name = "protocol_deviations", nullable = false)
    private Integer protocolDeviations = 0;

    @Column(name = "total_visits", nullable = false)
    private Integer totalVisits = 0;

    @Column(name = "completed_visits", nullable = false)
    private Integer completedVisits = 0;

    @Column(name = "overdue_visits", nullable = false)
    private Integer overdueVisits = 0;

    @Column(name = "visit_completion_rate", nullable = false, precision = 6, scale = 4)
    private BigDecimal visitCompletionRate = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 40)
    private TrialStatus status = TrialStatus.PLANNED;

    @Column(name = "is_synthetic", nullable = false)
    private boolean synthetic = false;

    @Column(name = "deleted", nullable = false)
    private boolean deleted = false;

    @Column(name = "created_by_user_id")
    private Long createdByUserId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getTrialCode() { return trialCode; }
    public void setTrialCode(String trialCode) { this.trialCode = trialCode; }
    public String getTrialTitle() { return trialTitle; }
    public void setTrialTitle(String trialTitle) { this.trialTitle = trialTitle; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getPhase() { return phase; }
    public void setPhase(String phase) { this.phase = phase; }
    public String getStudyType() { return studyType; }
    public void setStudyType(String studyType) { this.studyType = studyType; }
    public String getTherapeuticArea() { return therapeuticArea; }
    public void setTherapeuticArea(String therapeuticArea) { this.therapeuticArea = therapeuticArea; }
    public String getProtocolNumber() { return protocolNumber; }
    public void setProtocolNumber(String protocolNumber) { this.protocolNumber = protocolNumber; }
    public String getSponsor() { return sponsor; }
    public void setSponsor(String sponsor) { this.sponsor = sponsor; }
    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }
    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }
    public LocalDate getSnapshotDate() { return snapshotDate; }
    public void setSnapshotDate(LocalDate snapshotDate) { this.snapshotDate = snapshotDate; }
    public Integer getPlannedParticipants() { return plannedParticipants; }
    public void setPlannedParticipants(Integer plannedParticipants) { this.plannedParticipants = plannedParticipants; }
    public Integer getEnrolledParticipants() { return enrolledParticipants; }
    public void setEnrolledParticipants(Integer enrolledParticipants) { this.enrolledParticipants = enrolledParticipants; }
    public BigDecimal getRecruitmentRate() { return recruitmentRate; }
    public void setRecruitmentRate(BigDecimal recruitmentRate) { this.recruitmentRate = recruitmentRate; }
    public Integer getNumberOfSites() { return numberOfSites; }
    public void setNumberOfSites(Integer numberOfSites) { this.numberOfSites = numberOfSites; }
    public BigDecimal getMeanSiteActivationDelay() { return meanSiteActivationDelay; }
    public void setMeanSiteActivationDelay(BigDecimal meanSiteActivationDelay) { this.meanSiteActivationDelay = meanSiteActivationDelay; }
    public Integer getProtocolDeviations() { return protocolDeviations; }
    public void setProtocolDeviations(Integer protocolDeviations) { this.protocolDeviations = protocolDeviations; }
    public Integer getTotalVisits() { return totalVisits; }
    public void setTotalVisits(Integer totalVisits) { this.totalVisits = totalVisits; }
    public Integer getCompletedVisits() { return completedVisits; }
    public void setCompletedVisits(Integer completedVisits) { this.completedVisits = completedVisits; }
    public Integer getOverdueVisits() { return overdueVisits; }
    public void setOverdueVisits(Integer overdueVisits) { this.overdueVisits = overdueVisits; }
    public BigDecimal getVisitCompletionRate() { return visitCompletionRate; }
    public void setVisitCompletionRate(BigDecimal visitCompletionRate) { this.visitCompletionRate = visitCompletionRate; }
    public TrialStatus getStatus() { return status; }
    public void setStatus(TrialStatus status) { this.status = status; }
    public boolean isSynthetic() { return synthetic; }
    public void setSynthetic(boolean synthetic) { this.synthetic = synthetic; }
    public boolean isDeleted() { return deleted; }
    public void setDeleted(boolean deleted) { this.deleted = deleted; }
    public Long getCreatedByUserId() { return createdByUserId; }
    public void setCreatedByUserId(Long createdByUserId) { this.createdByUserId = createdByUserId; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
