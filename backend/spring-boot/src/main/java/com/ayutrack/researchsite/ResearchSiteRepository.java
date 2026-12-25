package com.ayutrack.researchsite;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ResearchSiteRepository extends JpaRepository<ResearchSite, Long> {
    Optional<ResearchSite> findBySiteCode(String siteCode);
    boolean existsBySiteCode(String siteCode);
    Page<ResearchSite> findBySiteNameContainingIgnoreCaseOrSiteCodeContainingIgnoreCase(
            String siteName, String siteCode, Pageable pageable
    );

    @Query("""
            SELECT s FROM ResearchSite s
            WHERE (:status IS NULL OR s.siteStatus = :status)
              AND (:search IS NULL OR LOWER(s.siteName) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(s.siteCode) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(s.city, '')) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(s.principalInvestigator, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<ResearchSite> searchSites(
            @Param("status") SiteStatus status,
            @Param("search") String search,
            Pageable pageable
    );
}
