# AyuTrack CTMS — MySQL 8 Database Schema (`ayutrack`)

**Database Engine**: MySQL 8.0+ (InnoDB, UTF8MB4)  
**Migration Owner**: Flyway inside Spring Boot (`backend/spring-boot/src/main/resources/db/migration/`)  
**Hibernate Mode**: `spring.jpa.hibernate.ddl-auto=validate`

---

## 1. Entity Relationship Overview

```text
roles ──< user_roles >── users ──< refresh_tokens
                           │
                           ├──< clinical_trials (created_by_user_id)
                           │       │
research_sites ──< trial_sites >───┼──< treatment_arms >── investigational_products ──< formulation_ingredients
       │                           │                              │
       └──────────────< participants >────────────────────────────┤
                           │                                      │
                           ├──< treatment_exposures ──────────────┘
                           ├──< concomitant_medications
                           ├──< visits
                           ├──< adverse_events ──< causality_assessments
                           └──< ai_predictions
users ──< audit_logs
```

---

## 2. Flyway Migration Inventory

| Migration | Tables Created | Purpose |
|---|---|---|
| `V1__create_users_and_roles.sql` | `roles`, `users`, `user_roles`, `refresh_tokens` | RBAC roles (`ADMIN`, `INVESTIGATOR`, `RESEARCH_COORDINATOR`, `VIEWER`), user credentials, revocable refresh tokens |
| `V2__create_clinical_trials.sql` | `clinical_trials` | Trial metadata, operational metrics, status, soft-delete flag |
| `V3__create_research_sites.sql` | `research_sites`, `trial_sites` | Multi-site registry and many-to-many trial-site metrics |
| `V4__create_participants.sql` | `participants` | Pseudonymous participants (`participant_code`), trial/site FKs, baseline clinical attributes |
| `V5__create_investigational_products.sql` | `investigational_products`, `formulation_ingredients`, `treatment_arms` | Ayurveda formulations, multi-ingredient botanical compositions, and trial arms |
| `V6__create_treatment_exposures.sql` | `treatment_exposures`, `concomitant_medications` | Dose, route, frequency, start/end/interruption dates, modifications, conmeds |
| `V7__create_visits.sql` | `visits` | Scheduled/actual monitoring visits and adherence status |
| `V8__create_adverse_events.sql` | `adverse_events` | AE/SAE records, seriousness, severity, regulatory deadlines |
| `V9__create_causality_assessments.sql` | `causality_assessments` | Append-only investigator causality history (WHO-UMC / Naranjo / Clinical Judgment) |
| `V10__create_ai_predictions.sql` | `ai_predictions` | Prediction & failure audit history with `request_id`, input snapshot, output JSON, SHAP JSON |
| `V11__create_audit_logs.sql` | `audit_logs` | Immutable action trail across auth, clinical CRUD, safety, and AI requests |

---

## 3. Key Constraints & Indexes
- **Unique constraints**: `users.username`, `users.email`, `clinical_trials.trial_code`, `clinical_trials.protocol_number`, `research_sites.site_code`, `trial_sites(trial_id, site_id)`, `participants.participant_code`, `investigational_products.product_code`, `treatment_exposures.exposure_code`, `visits.visit_code`, `adverse_events.event_code`, `causality_assessments.assessment_code`, `ai_predictions.request_id`.
- **Foreign-key protection**: `ON DELETE RESTRICT` on `research_sites`, `roles`, and `investigational_products` where referenced by clinical history; `ON DELETE CASCADE` for child clinical records under `clinical_trials` / `participants` / `adverse_events`; `ON DELETE SET NULL` for `ai_predictions` and `audit_logs` user/participant links so audit history survives.
- **Indexes**: Indexed on `trial_id`, `site_id`, `participant_id`, `adverse_event_id`, `prediction_type`, `prediction_status`, `prediction_timestamp`, `entity_type + entity_id`, `action`, `timestamp`.
