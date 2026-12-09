package com.ayutrack.user;

import com.ayutrack.clinicaltrial.ClinicalTrial;
import com.ayutrack.researchsite.ResearchSite;
import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "user_access_scopes")
public class UserAccessScope {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "trial_id")
    private ClinicalTrial trial;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "site_id")
    private ResearchSite site;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() {
        return id;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public ClinicalTrial getTrial() {
        return trial;
    }

    public void setTrial(ClinicalTrial trial) {
        this.trial = trial;
    }

    public ResearchSite getSite() {
        return site;
    }

    public void setSite(ResearchSite site) {
        this.site = site;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
