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
              AND (:search IS NULL OR LOWER(ae.eventCode) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(ae.eventTerm) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(ae.participant.participantCode) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<AdverseEvent> search(
            @Param("trialId") Long trialId,
            @Param("serious") Boolean serious,
            @Param("severity") EventSeverity severity,
            @Param("status") EventStatus status,
            @Param("search") String search,
            Pageable pageable
    );
}
