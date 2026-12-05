package com.ayutrack.researchsite;

import com.ayutrack.clinicaltrial.ClinicalTrial;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "trial_sites", uniqueConstraints = {
        @UniqueConstraint(name = "uq_trial_site", columnNames = {"trial_id", "site_id"})
})
public class TrialSite {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "trial_id", nullable = false)
    private ClinicalTrial trial;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "site_id", nullable = false)
    private ResearchSite site;

    @Column(name = "planned_participants", nullable = false)
    private Integer plannedParticipants = 0;

    @Column(name = "enrolled_participants", nullable = false)
    private Integer enrolledParticipants = 0;

    @Column(name = "site_quality", precision = 5, scale = 3)
    private BigDecimal siteQuality = BigDecimal.valueOf(0.850);

    @Column(name = "activation_delay_days", nullable = false)
    private Integer activationDelayDays = 0;

    @Column(name = "protocol_deviations", nullable = false)
    private Integer protocolDeviations = 0;

    @Enumerated(EnumType.STRING)
    @Column(name = "site_status", nullable = false, length = 40)
    private SiteStatus siteStatus = SiteStatus.ACTIVE;

    @Column(name = "activation_date")
    private LocalDate activationDate;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public ClinicalTrial getTrial() { return trial; }
    public void setTrial(ClinicalTrial trial) { this.trial = trial; }
    public ResearchSite getSite() { return site; }
    public void setSite(ResearchSite site) { this.site = site; }
    public Integer getPlannedParticipants() { return plannedParticipants; }
    public void setPlannedParticipants(Integer plannedParticipants) { this.plannedParticipants = plannedParticipants; }
    public Integer getEnrolledParticipants() { return enrolledParticipants; }
    public void setEnrolledParticipants(Integer enrolledParticipants) { this.enrolledParticipants = enrolledParticipants; }
    public BigDecimal getSiteQuality() { return siteQuality; }
    public void setSiteQuality(BigDecimal siteQuality) { this.siteQuality = siteQuality; }
    public Integer getActivationDelayDays() { return activationDelayDays; }
    public void setActivationDelayDays(Integer activationDelayDays) { this.activationDelayDays = activationDelayDays; }
    public Integer getProtocolDeviations() { return protocolDeviations; }
    public void setProtocolDeviations(Integer protocolDeviations) { this.protocolDeviations = protocolDeviations; }
    public SiteStatus getSiteStatus() { return siteStatus; }
    public void setSiteStatus(SiteStatus siteStatus) { this.siteStatus = siteStatus; }
    public LocalDate getActivationDate() { return activationDate; }
    public void setActivationDate(LocalDate activationDate) { this.activationDate = activationDate; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
