-- =====================================================================
-- AyuTrack / AIIA CTMS - Seed Demonstration Data
-- Version: 2.1.0
-- =====================================================================

-- 1. Fictional Clinical Research Users
INSERT OR IGNORE INTO app_users (user_id, username, email, full_name, role, site_id) VALUES
('USR_001', 'pi_aiia', 'pi.aiia@ayutrack.ai', 'Dr. Rajesh Sharma, MD (Ayu)', 'Principal_Investigator', 'SITE_001'),
('USR_002', 'crc_delhi', 'crc.delhi@ayutrack.ai', 'Pooja Verma, M.Sc (Clin Res)', 'CRC', 'SITE_001'),
('USR_003', 'safety_lead', 'safety@ayutrack.ai', 'Dr. Anita Roy, Ph.D (Pharmaco)', 'Safety_Officer', 'SITE_002'),
('USR_004', 'auditor_sys', 'auditor@ayutrack.ai', 'Suresh Nair, Quality Lead', 'Auditor', NULL),
('USR_005', 'sponsor_rep', 'sponsor@ayutrack.ai', 'Dr. Arvind Joshi, Council Director', 'Sponsor', NULL);

-- 2. Persistent Clinical Research Sites
INSERT OR IGNORE INTO research_sites (site_id, site_name, tier, quality_score, active_investigators, city, state) VALUES
('SITE_001', 'All India Institute of Ayurveda (AIIA), New Delhi', 'Tier-1', 0.920, 8, 'New Delhi', 'Delhi'),
('SITE_002', 'AIIMS Department of Clinical Research, New Delhi', 'Tier-1', 0.900, 9, 'New Delhi', 'Delhi'),
('SITE_003', 'KEM Hospital Research Centre, Mumbai', 'Tier-1', 0.880, 7, 'Mumbai', 'Maharashtra'),
('SITE_004', 'Tata Memorial Centre Clinical Trials Unit, Mumbai', 'Tier-1', 0.910, 8, 'Mumbai', 'Maharashtra'),
('SITE_005', 'Post Graduate Institute of Medical Education & Research (PGIMER), Chandigarh', 'Tier-1', 0.890, 7, 'Chandigarh', 'Chandigarh'),
('SITE_006', 'NIMHANS Clinical Research Facility, Bengaluru', 'Tier-1', 0.870, 6, 'Bengaluru', 'Karnataka'),
('SITE_007', 'National Institute of Ayurveda (NIA), Jaipur', 'Tier-2', 0.820, 5, 'Jaipur', 'Rajasthan'),
('SITE_008', 'King George''s Medical University Clinical Trials Wing, Lucknow', 'Tier-2', 0.790, 5, 'Lucknow', 'Uttar Pradesh'),
('SITE_009', 'Madras Medical College Clinical Research Unit, Chennai', 'Tier-2', 0.800, 6, 'Chennai', 'Tamil Nadu'),
('SITE_010', 'Sree Chitra Tirunal Institute for Medical Sciences, Thiruvananthapuram', 'Tier-2', 0.840, 5, 'Thiruvananthapuram', 'Kerala'),
('SITE_011', 'Institute of Post-Graduate Ayurvedic Education & Research, Kolkata', 'Tier-2', 0.760, 4, 'Kolkata', 'West Bengal'),
('SITE_012', 'Government Ayurveda Medical College & Hospital, Mysuru', 'Tier-3', 0.730, 4, 'Mysuru', 'Karnataka'),
('SITE_013', 'Banaras Hindu University Faculty of Ayurveda Research Centre, Varanasi', 'Tier-2', 0.810, 5, 'Varanasi', 'Uttar Pradesh'),
('SITE_014', 'Gujarat Ayurved University Clinical Hospital, Jamnagar', 'Tier-2', 0.780, 4, 'Jamnagar', 'Gujarat'),
('SITE_015', 'Osmania General Hospital Clinical Research Centre, Hyderabad', 'Tier-3', 0.720, 4, 'Hyderabad', 'Telangana');

-- 3. Core Demonstration Clinical Trials
INSERT OR IGNORE INTO clinical_trials (
    trial_id, trial_title, phase, therapeutic_area, protocol_code,
    trial_start_date, snapshot_date, planned_participants, enrolled_participants,
    recruitment_rate, number_of_sites, mean_site_activation_delay, protocol_deviations,
    total_visits, completed_visits, overdue_visits, visit_completion_rate, adverse_events,
    trial_delay, recruitment_shortfall
) VALUES
('TRIAL_0001', 'Standardized Herbal Extract for Chronic Bronchitis', 'Phase III', 'Respiratory Health', 'AIIA-RESP-2026-01', '2026-01-15', '2026-07-15', 240, 185, 0.7708, 4, 14.50, 6, 420, 368, 52, 0.8762, 18, 0, 0),
('TRIAL_0002', 'Botanical Formulation in Type 2 Diabetes Management', 'Phase II', 'Metabolic Disorders', 'AIIA-MET-2026-02', '2026-02-01', '2026-08-01', 220, 110, 0.5000, 5, 28.00, 14, 310, 215, 95, 0.6935, 24, 1, 1),
('TRIAL_0003', 'Ayurvedic Adjuvant Protocol in Chemotherapy-Induced Fatigue', 'Phase II', 'Integrative Oncology', 'AIIA-ONC-2026-03', '2026-01-20', '2026-07-20', 180, 142, 0.7889, 4, 11.20, 4, 290, 268, 22, 0.9241, 12, 0, 0),
('TRIAL_0004', 'Polyherbal Formulation in Knee Osteoarthritis Relief', 'Phase III', 'Musculoskeletal', 'AIIA-ORTH-2026-04', '2026-03-01', '2026-09-01', 250, 198, 0.7920, 5, 18.40, 8, 480, 420, 60, 0.8750, 16, 0, 0),
('TRIAL_0042', 'Classical Rasayana Formulation in Post-Viral Convalescence', 'Phase II', 'Immunology', 'AIIA-IMM-2026-42', '2026-02-10', '2026-08-10', 200, 95, 0.4750, 4, 32.50, 16, 280, 180, 100, 0.6429, 29, 1, 1);

-- 4. Demonstration Compliance Tasks
INSERT OR IGNORE INTO compliance_tasks (task_id, trial_id, site_id, task_title, task_type, due_date, status, priority, assigned_to) VALUES
('TASK_001', 'TRIAL_0001', 'SITE_001', '100% Source Data Verification (SDV) for First 20 Patients', 'SDV', '2026-07-30', 'Completed', 'High', 'crc_delhi'),
('TASK_002', 'TRIAL_0001', 'SITE_001', 'Investigator Site File (ISF) Regulatory Binder Review', 'Audit', '2026-08-05', 'Completed', 'Medium', 'crc_delhi'),
('TASK_003', 'TRIAL_0002', 'SITE_003', 'Overdue Patient Visit Re-engagement Action Plan', 'Query_Resolution', '2026-08-10', 'In_Progress', 'Critical', 'pi_aiia'),
('TASK_004', 'TRIAL_0002', 'SITE_003', 'SAE Expedited Reporting Reconciliation with Safety Desk', 'Safety_Reporting', '2026-07-28', 'Completed', 'Critical', 'safety_lead'),
('TASK_005', 'TRIAL_0042', 'SITE_007', 'Site Activation Remediation & Patient Screening Push', 'Recruitment', '2026-08-15', 'Pending', 'High', 'crc_delhi');

-- 5. Digital Twin Milestones for Demonstration Trial TRIAL_0001
INSERT OR IGNORE INTO digital_twin_snapshots (
    snapshot_id, trial_id, snapshot_day, snapshot_date, enrolled_participants,
    recruitment_velocity, overdue_visit_ratio, deviation_density, safety_signal_count,
    trial_health_score, predicted_delay_risk
) VALUES
('TWIN_T1_D30',  'TRIAL_0001', 30,  '2026-02-15', 35,  0.5833, 0.0571, 0.0286, 1, 88.50, 15.20),
('TWIN_T1_D60',  'TRIAL_0001', 60,  '2026-03-15', 72,  0.6000, 0.0694, 0.0278, 3, 86.20, 18.40),
('TWIN_T1_D90',  'TRIAL_0001', 90,  '2026-04-15', 115, 0.6389, 0.0870, 0.0261, 6, 84.80, 21.00),
('TWIN_T1_D120', 'TRIAL_0001', 120, '2026-05-15', 148, 0.6167, 0.1014, 0.0270, 10, 83.10, 24.50),
('TWIN_T1_D150', 'TRIAL_0001', 150, '2026-06-15', 170, 0.5667, 0.1176, 0.0300, 14, 81.40, 28.20),
('TWIN_T1_D180', 'TRIAL_0001', 180, '2026-07-15', 185, 0.5139, 0.1238, 0.0324, 18, 79.50, 31.80);

-- 6. Initial Audit Log Entry
INSERT OR IGNORE INTO audit_logs (log_id, action, entity_type, entity_id, performed_by, details) VALUES
('LOG_001', 'SYSTEM_INITIALIZATION', 'DATABASE', 'SCHEMA_V2.1', 'SYSTEM', 'AyuTrack Master Relational CTMS Schema and Seed initialization completed.');
