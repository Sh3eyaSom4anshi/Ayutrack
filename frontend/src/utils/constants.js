export const TRIAL_STATUSES = [
  'PLANNED',
  'RECRUITING',
  'ACTIVE',
  'ON_HOLD',
  'COMPLETED',
  'TERMINATED',
  'INACTIVE',
];

export const TRIAL_PHASES = [
  'Phase I',
  'Phase II',
  'Phase III',
  'Phase IV',
  'Observational',
];

export const SITE_STATUSES = [
  'ACTIVE',
  'INACTIVE',
  'PENDING_ACTIVATION',
  'SUSPENDED',
  'CLOSED',
];

export const ENROLLMENT_STATUSES = [
  'SCREENED',
  'ENROLLED',
  'ACTIVE',
  'COMPLETED',
  'WITHDRAWN',
  'SCREEN_FAILED',
];

export const VISIT_STATUSES = [
  'SCHEDULED',
  'COMPLETED',
  'MISSED',
  'OVERDUE',
  'CANCELLED',
];

export const EVENT_SEVERITIES = ['MILD', 'MODERATE', 'SEVERE'];

export const EVENT_STATUSES = ['OPEN', 'UNDER_REVIEW', 'RESOLVED', 'CLOSED'];

export const PRODUCT_STATUSES = ['ACTIVE', 'INACTIVE', 'DISCONTINUED'];

export const EXPOSURE_STATUSES = [
  'ONGOING',
  'COMPLETED',
  'INTERRUPTED',
  'DISCONTINUED',
  'UNEXPOSED',
];

export const ROLES = [
  'ADMIN',
  'INVESTIGATOR',
  'RESEARCH_COORDINATOR',
  'CLINICAL_MONITOR',
  'ETHICS_COMMITTEE',
  'PHARMACOVIGILANCE',
  'REGULATOR',
  'VIEWER',
];

export const REQUESTABLE_PROFESSIONAL_ROLES = [
  'INVESTIGATOR',
  'RESEARCH_COORDINATOR',
  'CLINICAL_MONITOR',
  'ETHICS_COMMITTEE',
  'PHARMACOVIGILANCE',
  'REGULATOR',
];

export const USER_STATUSES = ['ACTIVE', 'INACTIVE', 'LOCKED'];

export const PREDICTION_TYPES = [
  'SAE_RISK_V3',
  'SAE_RISK_V1',
  'TRIAL_DELAY',
  'RECRUITMENT_SHORTFALL',
];

export const CAUSALITY_METHODS = [
  'WHO-UMC',
  'Naranjo',
  'Ayurveda-Modified-WHO',
  'Investigator Clinical Judgment',
];

export const CAUSALITY_OUTCOMES = [
  'Certain',
  'Probable',
  'Possible',
  'Unlikely',
  'Conditional',
  'Unassessable',
];

export const ROLE_LABELS = {
  ADMIN: 'Administrator',
  INVESTIGATOR: 'Principal Investigator',
  RESEARCH_COORDINATOR: 'Study Coordinator',
  CLINICAL_MONITOR: 'Clinical Monitor',
  ETHICS_COMMITTEE: 'Ethics Committee',
  PHARMACOVIGILANCE: 'Pharmacovigilance',
  REGULATOR: 'Regulator',
  VIEWER: 'Viewer',
};

export const ROLE_SCOPES = {
  ADMIN: 'Full platform access, user & role approvals, trial/site scope management, configuration, and immutable audit trail.',
  INVESTIGATOR: 'Clinical trials, assigned sites, participants, visits, safety events, causality assessments, and trial analytics.',
  RESEARCH_COORDINATOR: 'Assigned trials, sites, participant enrollment, visits, recruitment tracking, and operational AI insights.',
  CLINICAL_MONITOR: 'Assigned sites, monitoring visits, data quality discrepancies, protocol deviations, and compliance oversight.',
  ETHICS_COMMITTEE: 'Ethics submissions, informed consent documents, protocol reviews, amendments, and compliance readiness.',
  PHARMACOVIGILANCE: 'Adverse events, serious adverse events, causality assessments, safety signals, and pharmacovigilance analytics.',
  REGULATOR: 'Read-only regulatory oversight, compliance reports, approved eTMF documentation, safety listings, and audit trail.',
  VIEWER: 'Restricted read-only access to explicitly permitted general trial portfolio information.',
};

export const STATUS_LABELS = {
  PLANNED: 'Planned',
  RECRUITING: 'Recruiting',
  ACTIVE: 'Active',
  ON_HOLD: 'On Hold',
  COMPLETED: 'Completed',
  TERMINATED: 'Terminated',
  INACTIVE: 'Inactive',
  PENDING_ACTIVATION: 'Pending Activation',
  SUSPENDED: 'Suspended',
  CLOSED: 'Closed',
  SCREENED: 'Screened',
  ENROLLED: 'Enrolled',
  WITHDRAWN: 'Withdrawn',
  SCREEN_FAILED: 'Screen Failed',
  SCHEDULED: 'Scheduled',
  MISSED: 'Missed',
  OVERDUE: 'Overdue',
  CANCELLED: 'Cancelled',
  MILD: 'Mild',
  MODERATE: 'Moderate',
  SEVERE: 'Severe',
  OPEN: 'Open',
  UNDER_REVIEW: 'Under Review',
  RESOLVED: 'Resolved',
  LOCKED: 'Locked',
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  SUCCESS: 'Success',
  FAILED: 'Failed',
};
