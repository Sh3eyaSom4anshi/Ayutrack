package com.ayutrack.investigationalproduct;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface InvestigationalProductRepository extends JpaRepository<InvestigationalProduct, Long> {
    Optional<InvestigationalProduct> findByProductCode(String productCode);
    boolean existsByProductCode(String productCode);
    Page<InvestigationalProduct> findByProductStatus(ProductStatus status, Pageable pageable);
    Page<InvestigationalProduct> findByProductNameContainingIgnoreCaseOrProductCodeContainingIgnoreCase(
            String productName, String productCode, Pageable pageable
    );
}
