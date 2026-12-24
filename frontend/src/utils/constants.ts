import type { RoleName } from "@/types/ctms";

export const TRIAL_STATUSES = [
  "PLANNED",
  "RECRUITING",
  "ACTIVE",
  "ON_HOLD",
  "COMPLETED",
  "TERMINATED",
  "INACTIVE",
] as const;

export const TRIAL_PHASES = [
  "Phase I",
  "Phase II",
  "Phase III",
  "Phase IV",
  "Observational",
] as const;

export const SITE_STATUSES = [
  "ACTIVE",
  "INACTIVE",
  "PENDING_ACTIVATION",
  "SUSPENDED",
  "CLOSED",
] as const;

export const ENROLLMENT_STATUSES = [
  "SCREENED",
  "ENROLLED",
  "ACTIVE",
  "COMPLETED",
  "WITHDRAWN",
  "SCREEN_FAILED",
] as const;

export const VISIT_STATUSES = [
  "SCHEDULED",
  "COMPLETED",
  "MISSED",
  "OVERDUE",
  "CANCELLED",
] as const;

export const EVENT_SEVERITIES = ["MILD", "MODERATE", "SEVERE"] as const;
export const EVENT_STATUSES = ["OPEN", "UNDER_REVIEW", "RESOLVED", "CLOSED"] as const;
export const PRODUCT_STATUSES = ["ACTIVE", "INACTIVE", "DISCONTINUED"] as const;
export const PRODUCT_CATEGORIES = [
  "Classical_Ayurvedic",
  "Standardized_Herbal_Extract",
  "Herbo_Mineral",
  "Comparator",
  "Placebo",
  "Unexposed",
] as const;

export const EXPOSURE_STATUSES = [
  "ONGOING",
  "COMPLETED",
  "INTERRUPTED",
  "DISCONTINUED",
  "UNEXPOSED",
] as const;

export const ASSIGNABLE_ROLES: RoleName[] = [
  "ADMIN",
  "INVESTIGATOR",
  "RESEARCH_COORDINATOR",
  "CLINICAL_MONITOR",
  "PHARMACOVIGILANCE",
  "ETHICS_COMMITTEE",
  "REGULATOR",
];

export const ROLES: RoleName[] = ASSIGNABLE_ROLES;

export const USER_STATUSES = ["ACTIVE", "INACTIVE", "LOCKED"] as const;

export const CAUSALITY_METHODS = [
  "WHO-UMC",
  "Naranjo",
  "Ayurveda-Modified-WHO",
  "Investigator Clinical Judgment",
] as const;

export const CAUSALITY_OUTCOMES = [
  "Related",
  "Certain",
  "Probable",
  "Possibly related",
  "Possible",
  "Unlikely related",
  "Unrelated",
  "Unassessable",
  "Not yet assessed",
] as const;

export const ROLE_LABELS: Record<RoleName, string> = {
  ADMIN: "Administrator",
  INVESTIGATOR: "Principal Investigator",
  RESEARCH_COORDINATOR: "Study Coordinator",
  CLINICAL_MONITOR: "Clinical Monitor",
  PHARMACOVIGILANCE: "Pharmacovigilance",
  ETHICS_COMMITTEE: "Ethics Committee",
  REGULATOR: "Regulator",
  VIEWER: "Read-only Access",
};

export const ROLE_SCOPES: Record<RoleName, string> = {
  ADMIN: "Full platform governance, immutable audit logs, user provisioning, research intelligence and safety oversight.",
  INVESTIGATOR: "Participant oversight, visits, SAE safety reporting, causality determination and research intelligence.",
  RESEARCH_COORDINATOR: "Trial setup, site coordination, participant onboarding, investigational products and scenario simulation.",
  CLINICAL_MONITOR: "Assigned-site monitoring, visit compliance, data quality and monitoring reports.",
  PHARMACOVIGILANCE: "Adverse events, serious adverse events, safety assessments and causality review.",
  ETHICS_COMMITTEE: "Ethics approvals, protocol oversight, informed consent status and safety review.",
  REGULATOR: "Read-only regulatory oversight across trials, compliance status, safety reports and permitted audit logs.",
  VIEWER: "Read-only clinical portfolio visibility across trials and sites.",
};

export const AI_DECISION_SUPPORT_DISCLAIMER =
  "AI-generated risk estimates are decision-support outputs for expert review and do not constitute medical diagnosis or autonomous regulatory decisions.";

export const FEDERATED_DEMO_SITES = [
  { siteId: "SITE_001", label: "SITE-001", name: "Apex Clinical Research Centre (Synthetic Node 1)" },
  { siteId: "SITE_002", label: "SITE-002", name: "Beacon BioHealth Institute (Synthetic Node 2)" },
  { siteId: "SITE_003", label: "SITE-003", name: "Crestview Health Sciences (Synthetic Node 3)" },
  { siteId: "SITE_004", label: "SITE-004", name: "Dhanvantari Ayurveda Research Hub (Synthetic Node 4)" },
  { siteId: "SITE_005", label: "SITE-005", name: "Evolve Integrative Trials Unit (Synthetic Node 5)" },
] as const;
