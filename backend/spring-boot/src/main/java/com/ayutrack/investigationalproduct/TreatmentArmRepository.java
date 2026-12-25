package com.ayutrack.investigationalproduct;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TreatmentArmRepository extends JpaRepository<TreatmentArm, Long> {
    List<TreatmentArm> findByTrialId(Long trialId);
    Optional<TreatmentArm> findByArmCode(String armCode);
    boolean existsByArmCode(String armCode);
    boolean existsByProductId(Long productId);
}
