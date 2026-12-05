package com.ayutrack.causality;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CausalityAssessmentRepository extends JpaRepository<CausalityAssessment, Long> {
    boolean existsByAssessmentCode(String assessmentCode);
    List<CausalityAssessment> findByAdverseEventIdOrderByAssessmentDateDescCreatedAtDesc(Long adverseEventId);
}
