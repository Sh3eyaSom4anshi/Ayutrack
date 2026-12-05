package com.ayutrack.adverseevent;

import com.ayutrack.clinicaltrial.ClinicalTrial;
import com.ayutrack.participant.Participant;
import com.ayutrack.researchsite.ResearchSite;
import com.ayutrack.treatmentexposure.TreatmentExposure;
import com.ayutrack.user.User;
import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "adverse_events")
public class AdverseEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "event_code", nullable = false, unique = true, length = 128)
    private String eventCode;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "participant_id", nullable = false)
    private Participant participant;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "trial_id", nullable = false)
    private ClinicalTrial trial;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "site_id", nullable = false)
    private ResearchSite site;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exposure_id")
    private TreatmentExposure exposure;

    @Column(name = "event_term", nullable = false, length = 150)
    private String eventTerm;

    @Column(name = "event_description", nullable = false, columnDefinition = "TEXT")
    private String eventDescription;

    @Column(name = "event_date", nullable = false)
    private LocalDate eventDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "severity", nullable = false, length = 40)
    private EventSeverity severity;

    @Column(name = "seriousness", nullable = false, length = 100)
    private String seriousness = "NON_SERIOUS";

    @Column(name = "is_serious", nullable = false)
    private boolean serious = false;

    @Column(name = "expectedness", length = 40)
    private String expectedness = "Expected";

    @Column(name = "outcome", nullable = false, length = 100)
    private String outcome = "RECOVERING";

    @Column(name = "action_taken", length = 100)
    private String actionTaken = "None";

    @Column(name = "treatment_interruption", nullable = false)
    private boolean treatmentInterruption = false;

    @Column(name = "hospitalization_indicator", nullable = false)
    private boolean hospitalizationIndicator = false;

    @Column(name = "reporting_date")
    private LocalDate reportingDate;

    @Column(name = "reporting_deadline")
    private LocalDate reportingDeadline;

    @Column(name = "reporting_status", length = 50)
    private String reportingStatus = "Pending Review";

    @Enumerated(EnumType.STRING)
    @Column(name = "event_status", nullable = false, length = 40)
    private EventStatus eventStatus = EventStatus.OPEN;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "investigator_id")
    private User investigator;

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
    public String getEventCode() { return eventCode; }
    public void setEventCode(String eventCode) { this.eventCode = eventCode; }
    public Participant getParticipant() { return participant; }
    public void setParticipant(Participant participant) { this.participant = participant; }
    public ClinicalTrial getTrial() { return trial; }
    public void setTrial(ClinicalTrial trial) { this.trial = trial; }
    public ResearchSite getSite() { return site; }
    public void setSite(ResearchSite site) { this.site = site; }
    public TreatmentExposure getExposure() { return exposure; }
    public void setExposure(TreatmentExposure exposure) { this.exposure = exposure; }
    public String getEventTerm() { return eventTerm; }
    public void setEventTerm(String eventTerm) { this.eventTerm = eventTerm; }
    public String getEventDescription() { return eventDescription; }
    public void setEventDescription(String eventDescription) { this.eventDescription = eventDescription; }
    public LocalDate getEventDate() { return eventDate; }
    public void setEventDate(LocalDate eventDate) { this.eventDate = eventDate; }
    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }
    public EventSeverity getSeverity() { return severity; }
    public void setSeverity(EventSeverity severity) { this.severity = severity; }
    public String getSeriousness() { return seriousness; }
    public void setSeriousness(String seriousness) { this.seriousness = seriousness; }
    public boolean isSerious() { return serious; }
    public void setSerious(boolean serious) { this.serious = serious; }
    public String getExpectedness() { return expectedness; }
    public void setExpectedness(String expectedness) { this.expectedness = expectedness; }
    public String getOutcome() { return outcome; }
    public void setOutcome(String outcome) { this.outcome = outcome; }
    public String getActionTaken() { return actionTaken; }
    public void setActionTaken(String actionTaken) { this.actionTaken = actionTaken; }
    public boolean isTreatmentInterruption() { return treatmentInterruption; }
    public void setTreatmentInterruption(boolean treatmentInterruption) { this.treatmentInterruption = treatmentInterruption; }
    public boolean isHospitalizationIndicator() { return hospitalizationIndicator; }
    public void setHospitalizationIndicator(boolean hospitalizationIndicator) { this.hospitalizationIndicator = hospitalizationIndicator; }
    public LocalDate getReportingDate() { return reportingDate; }
    public void setReportingDate(LocalDate reportingDate) { this.reportingDate = reportingDate; }
    public LocalDate getReportingDeadline() { return reportingDeadline; }
    public void setReportingDeadline(LocalDate reportingDeadline) { this.reportingDeadline = reportingDeadline; }
    public String getReportingStatus() { return reportingStatus; }
    public void setReportingStatus(String reportingStatus) { this.reportingStatus = reportingStatus; }
    public EventStatus getEventStatus() { return eventStatus; }
    public void setEventStatus(EventStatus eventStatus) { this.eventStatus = eventStatus; }
    public User getInvestigator() { return investigator; }
    public void setInvestigator(User investigator) { this.investigator = investigator; }
    public boolean isSynthetic() { return synthetic; }
    public void setSynthetic(boolean synthetic) { this.synthetic = synthetic; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
