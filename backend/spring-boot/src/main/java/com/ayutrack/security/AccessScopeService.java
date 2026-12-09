package com.ayutrack.security;

import com.ayutrack.user.UserAccessScope;
import com.ayutrack.user.UserAccessScopeRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;

/**
 * Enforces record-level access scoping by assigned trials and research sites.
 * Administrators are unrestricted; other users are restricted when explicit
 * rows exist in {@code user_access_scopes}.
 */
@Service
public class AccessScopeService {

    private final UserAccessScopeRepository scopeRepository;

    public AccessScopeService(UserAccessScopeRepository scopeRepository) {
        this.scopeRepository = scopeRepository;
    }

    public record EffectiveScope(
            boolean unrestricted,
            Set<Long> trialIds,
            Set<Long> siteIds,
            Long userId
    ) {
        public boolean isTrialScoped() {
            return !unrestricted && !trialIds.isEmpty();
        }

        public boolean isSiteScoped() {
            return !unrestricted && !siteIds.isEmpty();
        }

        public List<Long> safeTrialIds() {
            return trialIds.isEmpty() ? List.of(-1L) : List.copyOf(trialIds);
        }

        public List<Long> safeSiteIds() {
            return siteIds.isEmpty() ? List.of(-1L) : List.copyOf(siteIds);
        }
    }

    @Transactional(readOnly = true)
    public EffectiveScope currentScope() {
        Long userId = SecurityUtils.currentUserId();
        if (userId == null || SecurityUtils.isAdmin()) {
            return new EffectiveScope(true, Set.of(), Set.of(), userId);
        }
        List<UserAccessScope> entries = scopeRepository.findByUserIdWithRefs(userId);
        if (entries.isEmpty()) {
            return new EffectiveScope(true, Set.of(), Set.of(), userId);
        }
        Set<Long> trialIds = new HashSet<>();
        Set<Long> siteIds = new HashSet<>();
        for (UserAccessScope entry : entries) {
            if (entry.getTrial() != null) {
                trialIds.add(entry.getTrial().getId());
            }
            if (entry.getSite() != null) {
                siteIds.add(entry.getSite().getId());
            }
        }
        if (trialIds.isEmpty() && siteIds.isEmpty()) {
            return new EffectiveScope(true, Set.of(), Set.of(), userId);
        }
        return new EffectiveScope(false, trialIds, siteIds, userId);
    }

    public void assertCanAccessTrial(Long trialId, Long createdByUserId) {
        EffectiveScope scope = currentScope();
        if (!scope.isTrialScoped()) {
            return;
        }
        boolean allowed = scope.trialIds().contains(trialId)
                || Objects.equals(createdByUserId, scope.userId());
        if (!allowed) {
            throw new AccessDeniedException("You are not assigned to clinical trial " + trialId);
        }
    }

    public void assertCanAccessSite(Long siteId) {
        EffectiveScope scope = currentScope();
        if (!scope.isSiteScoped()) {
            return;
        }
        if (!scope.siteIds().contains(siteId)) {
            throw new AccessDeniedException("You are not assigned to research site " + siteId);
        }
    }

    public void assertCanAccessTrialAndSite(Long trialId, Long trialCreatedByUserId, Long siteId) {
        assertCanAccessTrial(trialId, trialCreatedByUserId);
        assertCanAccessSite(siteId);
    }
}
