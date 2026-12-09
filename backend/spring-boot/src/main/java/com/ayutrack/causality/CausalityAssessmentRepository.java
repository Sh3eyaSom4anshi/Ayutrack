package com.ayutrack.causality;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface CausalityAssessmentRepository extends JpaRepository<CausalityAssessment, Long> {
    boolean existsByAssessmentCode(String assessmentCode);
    List<CausalityAssessment> findByAdverseEventIdOrderByAssessmentDateDescCreatedAtDesc(Long adverseEventId);

    @Query("""
            SELECT c FROM CausalityAssessment c
            WHERE (:trialScoped = false OR c.adverseEvent.trial.id IN :trialIds OR c.adverseEvent.trial.createdByUserId = :userId)
              AND (:siteScoped = false OR c.adverseEvent.site.id IN :siteIds)
            """)
    Page<CausalityAssessment> searchScoped(
            @Param("trialScoped") boolean trialScoped,
            @Param("trialIds") List<Long> trialIds,
            @Param("userId") Long userId,
            @Param("siteScoped") boolean siteScoped,
            @Param("siteIds") List<Long> siteIds,
            Pageable pageable
    );
}
