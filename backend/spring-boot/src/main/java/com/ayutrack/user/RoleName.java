package com.ayutrack.user;

public enum RoleName {
    ADMIN,
    INVESTIGATOR,
    RESEARCH_COORDINATOR,
    CLINICAL_MONITOR,
    ETHICS_COMMITTEE,
    PHARMACOVIGILANCE,
    REGULATOR,
    VIEWER;

    public boolean isSelfRequestable() {
        return this != ADMIN;
    }

    public boolean isProfessionalRequestable() {
        return this != ADMIN && this != VIEWER;
    }
}
