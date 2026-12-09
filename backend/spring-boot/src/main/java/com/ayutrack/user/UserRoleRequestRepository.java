package com.ayutrack.user;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface UserRoleRequestRepository extends JpaRepository<UserRoleRequest, Long> {

    @Query("""
            SELECT r FROM UserRoleRequest r
            JOIN FETCH r.user u
            LEFT JOIN FETCH r.reviewedBy rb
            WHERE (:status IS NULL OR r.status = :status)
              AND (:requestedRole IS NULL OR r.requestedRole = :requestedRole)
              AND (:search IS NULL OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(u.username) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(u.email) LIKE LOWER(CONCAT('%', :search, '%')))
            ORDER BY r.createdAt DESC, r.id DESC
            """)
    List<UserRoleRequest> searchRequests(
            @Param("status") RoleRequestStatus status,
            @Param("requestedRole") RoleName requestedRole,
            @Param("search") String search
    );

    List<UserRoleRequest> findByStatusOrderByCreatedAtDesc(RoleRequestStatus status);

    @Query("""
            SELECT r FROM UserRoleRequest r
            JOIN FETCH r.user u
            LEFT JOIN FETCH r.reviewedBy rb
            WHERE u.id = :userId
            ORDER BY r.createdAt DESC, r.id DESC
            """)
    List<UserRoleRequest> findByUserIdOrderByCreatedAtDesc(@Param("userId") Long userId);

    boolean existsByUserIdAndRequestedRoleAndStatus(
            Long userId,
            RoleName requestedRole,
            RoleRequestStatus status
    );

    long countByStatus(RoleRequestStatus status);
}
