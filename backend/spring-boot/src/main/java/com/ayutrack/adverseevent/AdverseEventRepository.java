package com.ayutrack.adverseevent;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface AdverseEventRepository extends JpaRepository<AdverseEvent, Long> {
    boolean existsByEventCode(String eventCode);
    List<AdverseEvent> findByParticipantIdOrderByEventDateDesc(Long participantId);

    @Query("""
            SELECT ae FROM AdverseEvent ae
            WHERE (:trialId IS NULL OR ae.trial.id = :trialId)
              AND (:serious IS NULL OR ae.serious = :serious)
              AND (:severity IS NULL OR ae.severity = :severity)
              AND (:status IS NULL OR ae.eventStatus = :status)
            """)
    Page<AdverseEvent> search(
            @Param("trialId") Long trialId,
            @Param("serious") Boolean serious,
            @Param("severity") EventSeverity severity,
            @Param("status") EventStatus status,
            Pageable pageable
    );
}
