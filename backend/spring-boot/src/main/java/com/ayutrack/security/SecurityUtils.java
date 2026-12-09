package com.ayutrack.security;

import com.ayutrack.user.RoleName;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

public final class SecurityUtils {

    private SecurityUtils() {}

    public static CustomUserDetails currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof CustomUserDetails details) {
            return details;
        }
        return null;
    }

    public static Long currentUserId() {
        CustomUserDetails details = currentUser();
        return details != null ? details.getUserId() : null;
    }

    public static String currentUsername() {
        CustomUserDetails details = currentUser();
        return details != null ? details.getUsername() : "SYSTEM";
    }

    public static boolean hasRole(RoleName roleName) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) {
            return false;
        }
        String expected = "ROLE_" + roleName.name();
        for (GrantedAuthority authority : auth.getAuthorities()) {
            if (expected.equals(authority.getAuthority())) {
                return true;
            }
        }
        return false;
    }

    public static boolean isAdmin() {
        return hasRole(RoleName.ADMIN);
    }
}
