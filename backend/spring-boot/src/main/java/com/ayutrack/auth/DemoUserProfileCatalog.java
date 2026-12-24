package com.ayutrack.auth;

import com.ayutrack.user.RoleName;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

public final class DemoUserProfileCatalog {

    public record DemoProfileSpec(
            RoleName role,
            String initials,
            String title,
            String fullName,
            String username,
            String email,
            String description
    ) {}

    public static final List<DemoProfileSpec> PROFILES = List.of(
            new DemoProfileSpec(
                    RoleName.ADMIN,
                    "AS",
                    "Administrator",
                    "Dr. Sharma",
                    "demo_admin",
                    "admin@ayutrack.demo",
                    "Full platform access across every module, users and audit trail"
            ),
            new DemoProfileSpec(
                    RoleName.INVESTIGATOR,
                    "DK",
                    "Principal Investigator",
                    "Dr. Kulkarni",
                    "demo_investigator",
                    "pi@ayutrack.demo",
                    "Assigned trials, participants, safety review and early risk detection"
            ),
            new DemoProfileSpec(
                    RoleName.RESEARCH_COORDINATOR,
                    "AR",
                    "Study Coordinator",
                    "Ananya Rao",
                    "demo_coordinator",
                    "coordinator@ayutrack.demo",
                    "Participant registration, visits, recruitment, treatment and coordination"
            ),
            new DemoProfileSpec(
                    RoleName.CLINICAL_MONITOR,
                    "VI",
                    "Clinical Monitor",
                    "Vikram Iyer",
                    "demo_monitor",
                    "monitor@ayutrack.demo",
                    "Site monitoring, visit compliance, data quality and monitoring reports"
            ),
            new DemoProfileSpec(
                    RoleName.PHARMACOVIGILANCE,
                    "PM",
                    "Pharmacovigilance",
                    "Dr. Menon",
                    "demo_pv",
                    "pv@ayutrack.demo",
                    "Adverse events, SAEs, causality assessments and safety reports"
            ),
            new DemoProfileSpec(
                    RoleName.ETHICS_COMMITTEE,
                    "EC",
                    "Ethics Committee",
                    "Prof. Deshpande",
                    "demo_ethics",
                    "ethics@ayutrack.demo",
                    "Ethics approvals, protocols, consent status and safety oversight"
            ),
            new DemoProfileSpec(
                    RoleName.REGULATOR,
                    "SN",
                    "Regulator",
                    "S. Nair",
                    "demo_regulator",
                    "regulator@ayutrack.demo",
                    "Read-only oversight of trials, compliance, safety reports and audit logs"
            )
    );

    private static final Map<RoleName, DemoProfileSpec> BY_ROLE = PROFILES.stream()
            .collect(Collectors.toMap(DemoProfileSpec::role, Function.identity()));

    private DemoUserProfileCatalog() {}

    public static Optional<DemoProfileSpec> findByRole(RoleName role) {
        return Optional.ofNullable(BY_ROLE.get(role));
    }
}
