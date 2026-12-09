package com.ayutrack.visit;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface VisitRepository extends JpaRepository<Visit, Long> {
    boolean existsByVisitCode(String visitCode);
    List<Visit> findByParticipantIdOrderByScheduledDateAsc(Long participantId);
    Page<Visit> findByTrialId(Long trialId, Pageable pageable);
    Page<Visit> findByParticipantId(Long participantId, Pageable pageable);
    Page<Visit> findByVisitStatus(VisitStatus status, Pageable pageable);

    @Query("""
            SELECT v FROM Visit v
            WHERE (:trialId IS NULL OR v.trial.id = :trialId)
              AND (:participantId IS NULL OR v.participant.id = :participantId)
              AND (:status IS NULL OR v.visitStatus = :status)
              AND (:trialScoped = false OR v.trial.id IN :trialIds OR v.trial.createdByUserId = :userId)
              AND (:siteScoped = false OR v.site.id IN :siteIds)
            """)
    Page<Visit> searchVisits(
            @Param("trialId") Long trialId,
            @Param("participantId") Long participantId,
            @Param("status") VisitStatus status,
            @Param("trialScoped") boolean trialScoped,
            @Param("trialIds") List<Long> trialIds,
            @Param("userId") Long userId,
            @Param("siteScoped") boolean siteScoped,
            @Param("siteIds") List<Long> siteIds,
            Pageable pageable
    );
}
