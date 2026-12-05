package com.ayutrack.causality;

import com.ayutrack.adverseevent.AdverseEvent;
import com.ayutrack.investigationalproduct.InvestigationalProduct;
import com.ayutrack.user.User;
import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "causality_assessments")
public class CausalityAssessment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "assessment_code", nullable = false, unique = true, length = 128)
    private String assessmentCode;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "adverse_event_id", nullable = false)
    private AdverseEvent adverseEvent;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "investigator_id")
    private User investigator;

    @Column(name = "assessed_by_role", nullable = false, length = 100)
    private String assessedByRole = "INVESTIGATOR";

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "suspected_product_id")
    private InvestigationalProduct suspectedProduct;

    @Column(name = "assessment_date", nullable = false)
    private LocalDate assessmentDate;

    @Column(name = "assessment_method", nullable = false, length = 80)
    private String assessmentMethod;

    @Column(name = "assessment_outcome", nullable = false, length = 80)
    private String assessmentOutcome;

    @Column(name = "assessment_status", nullable = false, length = 60)
    private String assessmentStatus = "FINAL";

    @Column(name = "assessment_notes", columnDefinition = "TEXT")
    private String assessmentNotes;

    @Column(name = "is_simulated_causality", nullable = false)
    private boolean simulatedCausality = false;

    @Column(name = "is_synthetic", nullable = false)
    private boolean synthetic = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public String getAssessmentCode() { return assessmentCode; }
    public void setAssessmentCode(String assessmentCode) { this.assessmentCode = assessmentCode; }
    public AdverseEvent getAdverseEvent() { return adverseEvent; }
    public void setAdverseEvent(AdverseEvent adverseEvent) { this.adverseEvent = adverseEvent; }
    public User getInvestigator() { return investigator; }
    public void setInvestigator(User investigator) { this.investigator = investigator; }
    public String getAssessedByRole() { return assessedByRole; }
    public void setAssessedByRole(String assessedByRole) { this.assessedByRole = assessedByRole; }
    public InvestigationalProduct getSuspectedProduct() { return suspectedProduct; }
    public void setSuspectedProduct(InvestigationalProduct suspectedProduct) { this.suspectedProduct = suspectedProduct; }
    public LocalDate getAssessmentDate() { return assessmentDate; }
    public void setAssessmentDate(LocalDate assessmentDate) { this.assessmentDate = assessmentDate; }
    public String getAssessmentMethod() { return assessmentMethod; }
    public void setAssessmentMethod(String assessmentMethod) { this.assessmentMethod = assessmentMethod; }
    public String getAssessmentOutcome() { return assessmentOutcome; }
    public void setAssessmentOutcome(String assessmentOutcome) { this.assessmentOutcome = assessmentOutcome; }
    public String getAssessmentStatus() { return assessmentStatus; }
    public void setAssessmentStatus(String assessmentStatus) { this.assessmentStatus = assessmentStatus; }
    public String getAssessmentNotes() { return assessmentNotes; }
    public void setAssessmentNotes(String assessmentNotes) { this.assessmentNotes = assessmentNotes; }
    public boolean isSimulatedCausality() { return simulatedCausality; }
    public void setSimulatedCausality(boolean simulatedCausality) { this.simulatedCausality = simulatedCausality; }
    public boolean isSynthetic() { return synthetic; }
    public void setSynthetic(boolean synthetic) { this.synthetic = synthetic; }
    public Instant getCreatedAt() { return createdAt; }
}
