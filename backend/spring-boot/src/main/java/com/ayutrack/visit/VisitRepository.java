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
              AND (:search IS NULL OR LOWER(v.visitCode) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(v.participant.participantCode) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(v.visitType, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<Visit> searchVisits(
            @Param("trialId") Long trialId,
            @Param("participantId") Long participantId,
            @Param("status") VisitStatus status,
            @Param("search") String search,
            Pageable pageable
    );
}
