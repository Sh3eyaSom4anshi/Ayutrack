package com.ayutrack.treatmentexposure;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ConcomitantMedicationRepository extends JpaRepository<ConcomitantMedication, Long> {
    List<ConcomitantMedication> findByParticipantId(Long participantId);
    boolean existsByMedicationCode(String medicationCode);
}
