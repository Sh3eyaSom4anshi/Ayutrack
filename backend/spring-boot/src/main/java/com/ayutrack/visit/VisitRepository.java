package com.ayutrack.visit;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface VisitRepository extends JpaRepository<Visit, Long> {
    boolean existsByVisitCode(String visitCode);
    List<Visit> findByParticipantIdOrderByScheduledDateAsc(Long participantId);
    Page<Visit> findByTrialId(Long trialId, Pageable pageable);
    Page<Visit> findByParticipantId(Long participantId, Pageable pageable);
    Page<Visit> findByVisitStatus(VisitStatus status, Pageable pageable);
}
