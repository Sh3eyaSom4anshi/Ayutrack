package com.ayutrack.user;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface UserAccessScopeRepository extends JpaRepository<UserAccessScope, Long> {

    @Query("""
            SELECT s FROM UserAccessScope s
            LEFT JOIN FETCH s.trial
            LEFT JOIN FETCH s.site
            WHERE s.user.id = :userId
            ORDER BY s.id ASC
            """)
    List<UserAccessScope> findByUserIdWithRefs(@Param("userId") Long userId);

    void deleteByUserId(Long userId);
}
