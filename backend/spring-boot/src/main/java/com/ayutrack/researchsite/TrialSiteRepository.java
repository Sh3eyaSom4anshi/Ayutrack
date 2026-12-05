package com.ayutrack.researchsite;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TrialSiteRepository extends JpaRepository<TrialSite, Long> {
    List<TrialSite> findByTrialId(Long trialId);
    Optional<TrialSite> findByTrialIdAndSiteId(Long trialId, Long siteId);
    boolean existsByTrialIdAndSiteId(Long trialId, Long siteId);
    boolean existsBySiteId(Long siteId);
}
