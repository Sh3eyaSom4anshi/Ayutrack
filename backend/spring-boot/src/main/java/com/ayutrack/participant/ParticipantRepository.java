package com.ayutrack.participant;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ParticipantRepository extends JpaRepository<Participant, Long> {

    Optional<Participant> findByParticipantCode(String participantCode);
    boolean existsByParticipantCode(String participantCode);
    Page<Participant> findByTrialId(Long trialId, Pageable pageable);

    @Query("""
            SELECT p FROM Participant p
            WHERE (:trialId IS NULL OR p.trial.id = :trialId)
              AND (:siteId IS NULL OR p.site.id = :siteId)
              AND (:status IS NULL OR p.enrollmentStatus = :status)
              AND (:search IS NULL OR LOWER(p.participantCode) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<Participant> searchParticipants(
            @Param("trialId") Long trialId,
            @Param("siteId") Long siteId,
            @Param("status") EnrollmentStatus status,
            @Param("search") String search,
            Pageable pageable
    );
}
