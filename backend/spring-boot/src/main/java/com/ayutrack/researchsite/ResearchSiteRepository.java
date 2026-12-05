package com.ayutrack.researchsite;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ResearchSiteRepository extends JpaRepository<ResearchSite, Long> {
    Optional<ResearchSite> findBySiteCode(String siteCode);
    boolean existsBySiteCode(String siteCode);
    Page<ResearchSite> findBySiteNameContainingIgnoreCaseOrSiteCodeContainingIgnoreCase(
            String siteName, String siteCode, Pageable pageable
    );
}
