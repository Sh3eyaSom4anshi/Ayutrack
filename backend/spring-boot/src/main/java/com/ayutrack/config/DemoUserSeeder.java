package com.ayutrack.config;

import com.ayutrack.auth.DemoUserProfileCatalog;
import com.ayutrack.user.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;
import java.util.UUID;

@Component
@Order(20)
public class DemoUserSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoUserSeeder.class);

    private final AppProperties appProperties;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    public DemoUserSeeder(
            AppProperties appProperties,
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.appProperties = appProperties;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!appProperties.getSecurity().getDemoLogin().isEnabled()) {
            return;
        }
        int created = 0;
        for (DemoUserProfileCatalog.DemoProfileSpec spec : DemoUserProfileCatalog.PROFILES) {
            if (ensureDemoUser(spec)) {
                created++;
            }
        }
        if (created > 0) {
            log.info("Seeded {} demo role user account(s) for development/demo mode", created);
        }
    }

    public User ensureAndFetchDemoUser(DemoUserProfileCatalog.DemoProfileSpec spec) {
        ensureDemoUser(spec);
        return userRepository.findByUsername(spec.username())
                .orElseThrow(() -> new IllegalStateException("Demo account missing: " + spec.username()));
    }

    private boolean ensureDemoUser(DemoUserProfileCatalog.DemoProfileSpec spec) {
        if (userRepository.existsByUsername(spec.username()) || userRepository.existsByEmail(spec.email())) {
            return false;
        }
        Role role = roleRepository.findByName(spec.role())
                .orElseThrow(() -> new IllegalStateException("Required role missing in database: " + spec.role()));

        User user = new User();
        user.setUsername(spec.username());
        user.setEmail(spec.email());
        user.setFullName(spec.fullName());
        user.setPasswordHash(passwordEncoder.encode("demo-" + UUID.randomUUID()));
        user.setStatus(UserStatus.ACTIVE);
        user.setEnabled(true);
        user.setRoles(Set.of(role));
        userRepository.save(user);
        return true;
    }
}
