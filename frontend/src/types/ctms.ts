export type RoleName =
  | 'ADMIN'
  | 'INVESTIGATOR'
  | 'RESEARCH_COORDINATOR'
  | 'CLINICAL_MONITOR'
  | 'PHARMACOVIGILANCE'
  | 'ETHICS_COMMITTEE'
  | 'REGULATOR'
  | 'VIEWER';

export interface DemoProfile {
  role: RoleName;
  initials: string;
  title: string;
  fullName: string;
  username: string;
  email: string;
  description: string;
}

export interface DemoConfigResponse {
  demoLoginEnabled: boolean;
  profiles: DemoProfile[];
}
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'LOCKED';
export type TrialStatus = 'PLANNED' | 'RECRUITING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'TERMINATED' | 'INACTIVE';
export type SiteStatus = 'ACTIVE' | 'INACTIVE' | 'PENDING_ACTIVATION' | 'SUSPENDED' | 'CLOSED';
export type EnrollmentStatus = 'SCREENED' | 'ENROLLED' | 'ACTIVE' | 'COMPLETED' | 'WITHDRAWN' | 'SCREEN_FAILED';
export type VisitStatus = 'SCHEDULED' | 'COMPLETED' | 'MISSED' | 'OVERDUE' | 'CANCELLED';
export type EventSeverity = 'MILD' | 'MODERATE' | 'SEVERE';
export type EventStatus = 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED' | 'CLOSED';
export type ProductStatus = 'ACTIVE' | 'INACTIVE' | 'DISCONTINUED';
export type ExposureStatus = 'ONGOING' | 'COMPLETED' | 'INTERRUPTED' | 'DISCONTINUED' | 'UNEXPOSED';
export type PredictionType = 'SAE_RISK_V3' | 'SAE_RISK_V1' | 'TRIAL_DELAY' | 'RECRUITMENT_SHORTFALL';
export type PredictionStatus = 'SUCCESS' | 'FAILED';

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
  requestId?: string;
  timestamp?: string;
  errorCode?: string;
  fieldErrors?: Record<string, string> | null;
}

export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  fullName: string;
  roles: RoleName[];
  lastLoginAt?: string | null;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresInSeconds: number;
  user: UserProfile;
}

export interface AdminUserRecord {
  id: number;
  username: string;
  email: string;
  fullName: string;
  status: UserStatus;
  enabled: boolean;
  roles: RoleName[];
  lastLoginAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface Trial {
  id: number;
  trialCode: string;
  trialTitle: string;
  description?: string | null;
  phase: string;
  studyType?: string | null;
  therapeuticArea?: string | null;
  protocolNumber: string;
  sponsor: string;
  startDate: string;
  endDate?: string | null;
  snapshotDate?: string | null;
  plannedParticipants: number;
  enrolledParticipants: number;
  recruitmentRate: number;
  numberOfSites: number;
  meanSiteActivationDelay: number;
  protocolDeviations: number;
  totalVisits: number;
  completedVisits: number;
  overdueVisits: number;
  visitCompletionRate: number;
  status: TrialStatus;
  synthetic: boolean;
  createdByUserId?: number | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ResearchSite {
  id: number;
  siteCode: string;
  siteName: string;
  tier?: string | null;
  qualityScore?: number | null;
  activeInvestigators: number;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  principalInvestigator?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  siteStatus: SiteStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface TrialSite {
  id: number;
  trialId: number;
  siteId: number;
  siteCode: string;
  siteName: string;
  plannedParticipants: number;
  enrolledParticipants: number;
  siteQuality?: number | null;
  activationDelayDays: number;
  protocolDeviations: number;
  siteStatus: SiteStatus;
  activationDate?: string | null;
}

export interface Participant {
  id: number;
  participantCode: string;
  trialId: number;
  trialCode: string;
  siteId: number;
  siteCode: string;
  enrollmentDate?: string | null;
  enrollmentStatus: EnrollmentStatus;
  age: number;
  sex?: string | null;
  medicalHistoryScore?: number | null;
  currentMedicationRisk?: number | null;
  synthetic: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface FormulationIngredient {
  id: number;
  ingredientCode: string;
  productId: number;
  ingredientName: string;
  botanicalOrChemicalName?: string | null;
  partUsed?: string | null;
  ingredientQuantity?: number | null;
  quantityUnit?: string | null;
  activeConstituent: boolean;
}

export interface InvestigationalProduct {
  id: number;
  productCode: string;
  productName: string;
  formulation?: string | null;
  formulationType?: string | null;
  productType: string;
  productCategory: string;
  compositionSummary?: string | null;
  manufacturer?: string | null;
  batchNumber?: string | null;
  description?: string | null;
  productStatus: ProductStatus;
  synthetic: boolean;
  ingredients: FormulationIngredient[];
  createdAt?: string;
  updatedAt?: string;
}

export interface TreatmentArm {
  id: number;
  armCode: string;
  trialId: number;
  armName: string;
  interventionType: string;
  productId: number;
  productCode: string;
  productName: string;
  plannedDose?: number | null;
  doseUnit?: string | null;
  administrationRoute?: string | null;
  frequency?: string | null;
  plannedDurationDays?: number | null;
  controlOrComparator: boolean;
}

export interface TreatmentExposure {
  id: number;
  exposureCode: string;
  participantId: number;
  participantCode: string;
  trialId: number;
  productId: number;
  productCode: string;
  productName: string;
  productCategory: string;
  formulationType?: string | null;
  treatmentArmId?: number | null;
  treatmentArm?: string | null;
  dose?: number | null;
  doseUnit?: string | null;
  route?: string | null;
  frequency?: string | null;
  startDate: string;
  endDate?: string | null;
  interruptionDate?: string | null;
  durationDays?: number | null;
  doseModification?: string | null;
  priorDoseModification: boolean;
  priorTreatmentInterruption: boolean;
  adherenceStatus?: string | null;
  exposureStatus: ExposureStatus;
  synthetic: boolean;
}

export interface ConcomitantMedication {
  id: number;
  medicationCode: string;
  participantId: number;
  trialId: number;
  medicationName?: string | null;
  formulation?: string | null;
  dose?: string | null;
  frequency?: string | null;
  route?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  indication?: string | null;
}

export interface Visit {
  id: number;
  visitCode: string;
  participantId: number;
  participantCode: string;
  trialId: number;
  siteId: number;
  visitNumber: number;
  visitType?: string | null;
  scheduledDate: string;
  actualDate?: string | null;
  visitStatus: VisitStatus;
  notes?: string | null;
  synthetic: boolean;
  createdAt?: string;
}

export interface AdverseEvent {
  id: number;
  eventCode: string;
  participantId: number;
  participantCode: string;
  trialId: number;
  siteId: number;
  exposureId?: number | null;
  eventTerm: string;
  eventDescription: string;
  eventDate: string;
  endDate?: string | null;
  severity: EventSeverity;
  seriousness?: string | null;
  serious: boolean;
  expectedness?: string | null;
  outcome?: string | null;
  actionTaken?: string | null;
  treatmentInterruption: boolean;
  hospitalizationIndicator: boolean;
  reportingDate?: string | null;
  reportingDeadline?: string | null;
  reportingStatus?: string | null;
  eventStatus: EventStatus;
  investigatorId?: number | null;
  synthetic: boolean;
  createdAt?: string;
}

export interface CausalityAssessment {
  id: number;
  assessmentCode: string;
  adverseEventId: number;
  eventCode: string;
  investigatorId?: number | null;
  investigatorUsername?: string | null;
  assessedByRole?: string | null;
  suspectedProductId?: number | null;
  assessmentDate: string;
  assessmentMethod: string;
  assessmentOutcome: string;
  assessmentStatus?: string | null;
  assessmentNotes?: string | null;
  simulatedCausality: boolean;
  createdAt?: string;
}

export interface FeatureContribution {
  feature: string;
  description: string;
  value: unknown;
  shapValue: number;
  direction: 'INCREASES_RISK' | 'DECREASES_RISK' | 'MINIMAL' | string;
}

export interface NormalizedPrediction {
  id?: number | null;
  requestId?: string | null;
  recordId: string;
  trialId?: number | null;
  trialCode?: string | null;
  participantId?: number | null;
  participantCode?: string | null;
  modelName: string;
  modelVersion: string;
  predictionType?: PredictionType | string | null;
  predictionHorizonDays?: number | null;
  predictedClass: number | null;
  predictedProbability: number | null;
  riskScore: number | null;
  riskCategory: 'Low' | 'Medium' | 'High' | string | null;
  predictionStatus?: PredictionStatus;
  shapAvailable: boolean;
  explanation: string[];
  featureContributions: FeatureContribution[];
  disclaimer?: string | null;
  timestamp?: string | null;
  errorDetails?: string | null;
}

export interface ShapExplainResult {
  requestId?: string;
  recordId: string;
  modelName: string;
  modelVersion: string;
  explanationMethod: string;
  explanation: string[];
  featureContributions: FeatureContribution[];
  disclaimer: string;
  timestamp: string;
}

export interface SyntheticTrialRecord {
  trial_id: string;
  trial_title: string;
  phase: string;
  therapeutic_area: string;
  trial_start_date?: string | null;
  snapshot_date?: string | null;
  planned_participants?: number | null;
  enrolled_participants?: number | null;
  recruitment_rate: number;
  number_of_sites: number;
  mean_site_activation_delay: number;
  protocol_deviations: number;
  total_visits?: number | null;
  completed_visits?: number | null;
  visit_completion_rate: number;
  overdue_visits: number;
  adverse_events?: number | null;
}

export interface SyntheticPatientRecord {
  participant_id: string;
  trial_id: string;
  site_id: string;
  prediction_date: string;
  age: number;
  medical_history_score: number;
  previous_adverse_events: number;
  previous_serious_events: number;
  visit_missed_count: number;
  days_since_last_visit: number;
  current_medication_risk: number;
  is_exposed_at_pred_date: number;
  product_category: string;
  formulation_type?: string | null;
  actual_dose?: number | null;
  administration_route?: string | null;
  frequency?: string | null;
  exposure_duration_days: number;
  prior_dose_modification: number;
  prior_treatment_interruption: number;
  concomitant_medication_count: number;
  is_control_or_placebo: number;
}

export interface DigitalTwinSiteBreakdown {
  site_id: string;
  site_name: string;
  planned_participants: number;
  enrolled_participants: number;
  recruitment_rate: number;
  activation_delay_days: number;
  protocol_deviations: number;
  site_quality: number;
  site_performance_score: number;
}

export interface DigitalTwinSnapshot {
  milestone_day: number;
  date?: string;
  enrolled_participants: number;
  total_visits?: number;
  overdue_visits?: number;
  protocol_deviations?: number;
  adverse_events?: number;
  trial_health_score: number;
}

export interface DigitalTwinPayload {
  request_id?: string;
  trial_id: string;
  source: string;
  timestamp: string;
  data: {
    trial_id?: string;
    trial_code?: string;
    trial_title: string;
    phase?: string;
    therapeutic_area?: string;
    trial_start_date?: string;
    snapshot_date?: string;
    summary_kpis: {
      health_score: number;
      health_tier: 'Optimal' | 'Watchlist' | 'Critical' | string;
      planned_participants: number;
      enrolled_participants: number;
      recruitment_rate: number;
      active_sites: number;
      visit_completion_rate: number;
      total_visits: number;
      overdue_visits: number;
      protocol_deviations: number;
      adverse_events_count: number;
      serious_adverse_events: number;
      overdue_regulatory_reports?: number;
    };
    sites?: DigitalTwinSiteBreakdown[];
    historical_snapshots?: DigitalTwinSnapshot[];
  };
}

export interface WhatIfSimulationResult {
  request_id?: string;
  trial_id: string;
  scenario: {
    recruitment_boost_pct: number;
    overdue_reduction_pct: number;
    add_tier1_sites: number;
  };
  baseline: {
    health_score: number;
    health_tier: string;
    recruitment_rate: number;
    enrolled_participants: number;
    overdue_visits: number;
    active_sites: number;
    visit_completion_rate?: number;
  };
  simulated: {
    health_score: number;
    health_tier: string;
    health_score_delta: number;
    recruitment_rate: number;
    enrolled_participants: number;
    overdue_visits: number;
    active_sites: number;
    visit_completion_rate?: number;
  };
  timestamp: string;
}

export interface FederatedClientNode {
  site_id: string;
  site_name: string;
  sample_count: number;
  dataset_fraction?: number;
  local_loss?: number;
  local_accuracy?: number;
}

export interface FederatedRoundMetric {
  round: number;
  global_auc: number;
  global_pr_auc: number;
  global_accuracy: number;
  global_precision: number;
  global_recall: number;
  global_f1: number;
  global_log_loss: number;
  confusion_matrix: number[][];
  client_metrics: FederatedClientNode[];
}

export interface FederatedSimulationResult {
  request_id?: string;
  experiment_id: string;
  task: string;
  algorithm: string;
  communication_rounds: number;
  participating_sites_count: number;
  total_local_samples: number;
  held_out_test_samples: number;
  client_breakdown: FederatedClientNode[];
  baseline_comparison: {
    centralized_pooled_auc: number;
    centralized_pooled_pr_auc: number;
    centralized_pooled_accuracy: number;
    centralized_pooled_precision: number;
    centralized_pooled_recall: number;
    centralized_pooled_f1: number;
    centralized_confusion_matrix: number[][];
    federated_global_auc: number;
    federated_global_pr_auc: number;
    federated_global_accuracy: number;
    federated_global_precision: number;
    federated_global_recall: number;
    federated_global_f1: number;
    federated_confusion_matrix: number[][];
    auc_retention_pct: number;
  };
  rounds_history: FederatedRoundMetric[];
  simulated_at: string;
  disclaimer: string;
}

export interface AuditLogEntry {
  id: number;
  userId?: number | null;
  username?: string | null;
  action: string;
  entityType?: string | null;
  entityId?: string | null;
  timestamp: string;
  requestId?: string | null;
  metadataJson?: string | null;
  outcome: string;
}

export interface ModelStatusInfo {
  model_name: string;
  model_version: string;
  loaded: boolean;
  artifact_path?: string;
  feature_count: number;
  pipeline_type?: string;
  error?: string | null;
}

export interface AiReadinessResponse {
  ready: boolean;
  service: string;
  version: string;
  models_loaded: number;
  models_total: number;
  shap_available: boolean;
  digital_twin_ready: boolean;
  details: ModelStatusInfo[];
  timestamp: string;
}
