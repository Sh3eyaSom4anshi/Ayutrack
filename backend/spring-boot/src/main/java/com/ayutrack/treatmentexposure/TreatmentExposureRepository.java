package com.ayutrack.treatmentexposure;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TreatmentExposureRepository extends JpaRepository<TreatmentExposure, Long> {
    Optional<TreatmentExposure> findByExposureCode(String exposureCode);
    boolean existsByExposureCode(String exposureCode);
    List<TreatmentExposure> findByParticipantIdOrderByStartDateDesc(Long participantId);
    Page<TreatmentExposure> findByParticipantId(Long participantId, Pageable pageable);
    Page<TreatmentExposure> findByTrialId(Long trialId, Pageable pageable);
}
