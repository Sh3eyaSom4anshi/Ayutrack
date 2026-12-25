package com.ayutrack.investigationalproduct;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface InvestigationalProductRepository extends JpaRepository<InvestigationalProduct, Long> {
    Optional<InvestigationalProduct> findByProductCode(String productCode);
    boolean existsByProductCode(String productCode);
    Page<InvestigationalProduct> findByProductStatus(ProductStatus status, Pageable pageable);
    Page<InvestigationalProduct> findByProductNameContainingIgnoreCaseOrProductCodeContainingIgnoreCase(
            String productName, String productCode, Pageable pageable
    );

    @Query("""
            SELECT p FROM InvestigationalProduct p
            WHERE (:status IS NULL OR p.productStatus = :status)
              AND (:search IS NULL OR LOWER(p.productName) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(p.productCode) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(p.formulation, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<InvestigationalProduct> searchProducts(
            @Param("status") ProductStatus status,
            @Param("search") String search,
            Pageable pageable
    );
}
