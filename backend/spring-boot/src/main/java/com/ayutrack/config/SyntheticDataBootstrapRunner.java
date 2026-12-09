package com.ayutrack.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Runs automatic synthetic_v3 dataset seeding after Flyway migrations and admin bootstrap.
 */
@Component
@Order(20)
public class SyntheticDataBootstrapRunner implements CommandLineRunner {

    private final SyntheticDataBootstrapService bootstrapService;

    public SyntheticDataBootstrapRunner(SyntheticDataBootstrapService bootstrapService) {
        this.bootstrapService = bootstrapService;
    }

    @Override
    public void run(String... args) {
        bootstrapService.seedIfEmpty();
    }
}
