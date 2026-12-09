package com.ayutrack.researchsite;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ResearchSiteRepository extends JpaRepository<ResearchSite, Long> {
    Optional<ResearchSite> findBySiteCode(String siteCode);
    boolean existsBySiteCode(String siteCode);
    Page<ResearchSite> findBySiteNameContainingIgnoreCaseOrSiteCodeContainingIgnoreCase(
            String siteName, String siteCode, Pageable pageable
    );

    @Query("""
            SELECT s FROM ResearchSite s
            WHERE (:search IS NULL
                   OR LOWER(s.siteName) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(s.siteCode) LIKE LOWER(CONCAT('%', :search, '%')))
              AND (:siteScoped = false OR s.id IN :siteIds)
            """)
    Page<ResearchSite> searchSites(
            @Param("search") String search,
            @Param("siteScoped") boolean siteScoped,
            @Param("siteIds") List<Long> siteIds,
            Pageable pageable
    );
}
