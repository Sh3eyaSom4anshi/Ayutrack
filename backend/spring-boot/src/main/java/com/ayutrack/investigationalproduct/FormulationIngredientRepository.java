package com.ayutrack.investigationalproduct;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FormulationIngredientRepository extends JpaRepository<FormulationIngredient, Long> {
    List<FormulationIngredient> findByProductId(Long productId);
    boolean existsByIngredientCode(String ingredientCode);
}
