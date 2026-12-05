package com.ayutrack.config;

import com.ayutrack.user.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.util.Set;

@Component
public class BootstrapAdminRunner implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(BootstrapAdminRunner.class);

    private final AppProperties appProperties;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    public BootstrapAdminRunner(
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
    public void run(String... args) {
        AppProperties.BootstrapAdmin cfg = appProperties.getSecurity().getBootstrapAdmin();
        if (!cfg.isEnabled() || !StringUtils.hasText(cfg.getPassword())) {
            return;
        }
        if (userRepository.existsByUsername(cfg.getUsername())) {
            return;
        }
        Role adminRole = roleRepository.findByName(RoleName.ADMIN)
                .orElseThrow(() -> new IllegalStateException("ADMIN role missing"));
        User admin = new User();
        admin.setUsername(cfg.getUsername());
        admin.setEmail(cfg.getEmail());
        admin.setFullName("AyuTrack System Administrator");
        admin.setPasswordHash(passwordEncoder.encode(cfg.getPassword()));
        admin.setStatus(UserStatus.ACTIVE);
        admin.setEnabled(true);
        admin.setRoles(Set.of(adminRole));
        userRepository.save(admin);
        log.info("Bootstrapped initial ADMIN user '{}'", cfg.getUsername());
    }
}
