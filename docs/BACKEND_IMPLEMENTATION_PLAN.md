# AyuTrack CTMS — Backend Implementation Plan

**Date**: December 5, 2026  
**Scope**: Ground-up implementation of the Spring Boot main CTMS backend (`backend/spring-boot/`), independent FastAPI AI service (`ai_service/`), and centralized MySQL 8 database (`ayutrack`), integrating the preserved `ai_engine/` models and synthetic datasets.

---

## 1. Existing vs. Target Architecture

### Existing Repository State
- `ai_engine/`: Contains trained `.pkl` models, prediction modules, SHAP explainer, Digital Twin engine, FedAvg simulation, synthetic datasets (`synthetic/`, `synthetic_v3/`), and a legacy unauthenticated prototype FastAPI script (`ai_engine/api/main.py`) + SQLite helper.
- `expert_validation/`: Clinical data dictionaries, case studies, and validation reports (preserved untouched).
- **Missing**: No Java Spring Boot CTMS backend, no JWT authentication/RBAC, no Flyway migrations, no MySQL `ayutrack` schema, no isolated `ai_service/` wrapper with internal service authentication, and no prediction persistence or audit logging in Spring Boot.

### Target System Architecture
```text
Frontend (HTML/CSS/Bootstrap/JS/Chart.js or React)
        │  HTTPS / REST / JSON + JWT Bearer Token
        ▼
Spring Boot Main CTMS Backend (Port 8080)
  ├── Auth & RBAC (ADMIN, INVESTIGATOR, RESEARCH_COORDINATOR, VIEWER)
  ├── Clinical CRUD (Trials, Sites, Trial-Sites, Participants, Products, Arms, Exposures, Visits)
  ├── Pharmacovigilance (Adverse Events & Separate Investigator Causality Assessments)
  ├── AI Integration Client (RestClient + X-Request-ID + Internal Service Token)
  ├── AI Prediction History Persistence & Audit Logs
  └── Flyway Schema Management
        │                                       │
        │ JDBC / JPA                            │ Internal REST / JSON + Service Bearer Token
        ▼                                       ▼
Central MySQL 8 Database (`ayutrack`)     Independent FastAPI AI Service (`ai_service/`, Port 8000)
  (Single authoritative clinical DB;        ├── Startup Model Registry & Readiness Check
   Spring Boot owns all clinical writes)    ├── SAE Risk (v3 18-feature + v1 7-feature)
                                            ├── Trial Delay & Recruitment Shortfall
                                            ├── SHAP Explainability (local feature attributions)
                                            ├── Digital Twin & What-If Simulation
                                            └── Federated Learning Simulation (FedAvg)
                                                    │
                                                    ▼
                                            Preserved `ai_engine/` (.pkl models, SHAP, Twin, FedAvg)
```

---

## 2. Preserved AI Components vs. New Backend Components

### Preserved Untouched
- `ai_engine/models/*.pkl` (`safety_signal_v3_model.pkl`, `safety_signal_model.pkl`, `trial_delay_model.pkl`, `recruitment_shortfall_model.pkl`)
- `ai_engine/src/*` (`prediction/`, `preprocessing/`, `risk_scoring/`, `explainability/`, `digital_twin/`, `federated/`)
- `ai_engine/data/synthetic/` and `ai_engine/data/synthetic_v3/` (matching `data_(2).zip`)
- `expert_validation/` documents

### New Components Built From Scratch
1. **Spring Boot 3.x Backend (`backend/spring-boot/`)**:
   - Modules (13 core modules + shared infrastructure):
     - `config/`, `security/`, `common/`, `exception/`
     - `auth/`, `user/`
     - `clinicaltrial/`
     - `researchsite/`
     - `participant/`
     - `investigationalproduct/` (products + formulation ingredients + treatment arms)
     - `treatmentexposure/`
     - `visit/`
     - `adverseevent/`
     - `causality/`
     - `aiintegration/` (RestClient + DTO contracts + timeout/error handling + internal token)
     - `prediction/` (persisted `ai_predictions` history + Digital Twin & FL proxy endpoints)
     - `audit/` (`audit_logs` service + recording across auth, clinical, safety, and AI events)
2. **Independent FastAPI AI Service (`ai_service/`)**:
   - `app/main.py`, `app/core/config.py`, `app/core/security.py`, `app/core/model_registry.py`
   - `app/schemas/` (strict Pydantic v2 contracts for predictions, SHAP, Digital Twin, FL, health/readiness)
   - `app/integrations/ai_engine_adapter.py` (clean adapter into `ai_engine.src.*` without modifying `ai_engine/`)
   - `app/services/` (prediction, explanation, digital twin, federated simulation)
   - `app/api/routes/` (`/health`, `/ready`, `/api/v1/ai/models`, `/api/v1/ai/sae-risk/predict`, `/api/v1/ai/sae-risk/v1/predict`, `/api/v1/ai/trial-delay/predict`, `/api/v1/ai/recruitment/predict`, `/api/v1/ai/shap/explain`, `/api/v1/ai/digital-twin/...`, `/api/v1/ai/federated-learning/simulate`)
   - `tests/` (Pytest suite with mocked + real saved-model inference tests)
3. **Database & Seeding (`db/migration/` + `scripts/`)**:
   - Flyway migrations `V1__create_users_and_roles.sql` through `V12__create_clinical_extensions.sql` (in `backend/spring-boot/src/main/resources/db/migration/`)
   - `scripts/seed_mysql_from_csv.py`: Optional idempotent loader to import synthetic v3 datasets from `ai_engine/data/synthetic_v3/` into `ayutrack` MySQL database.

---

## 3. Database Requirements (`ayutrack` MySQL 8)

- **Single authoritative database**: `ayutrack` (MySQL 8.0, UTF8MB4, InnoDB).
- **Schema ownership**: Flyway inside Spring Boot (`spring.jpa.hibernate.ddl-auto=validate`).
- **Core tables (matching Phase 3 & v3 clinical model)**:
  1. `users`, `roles`, `user_roles` (`ADMIN`, `INVESTIGATOR`, `RESEARCH_COORDINATOR`, `VIEWER`)
  2. `clinical_trials`
  3. `research_sites`, `trial_sites`
  4. `participants` (pseudonymous `participant_code`, trial & site FKs, clinical baseline attributes)
  5. `investigational_products`, `formulation_ingredients`, `treatment_arms`
  6. `treatment_exposures` (participant, trial, arm, product, dose, unit, route, frequency, dates, duration, modification/interruption flags)
  7. `visits`
  8. `adverse_events`
  9. `causality_assessments` (append-only investigator assessment history, never overwritten by AI)
  10. `ai_predictions` (full prediction & failure audit history with `request_id`, `prediction_status`, `model_name`, `model_version`, `risk_score`, `risk_category`, `actual_output_json`, `explanation_json`, `error_details`)
  11. `audit_logs`

---

## 4. Integration Strategy & Potential Technical Conflicts

### Integration Strategy
- **User Auth**: Browser/Frontend -> Spring Boot (`Authorization: Bearer <user_jwt>`).
- **Internal Service Auth**: Spring Boot -> FastAPI (`Authorization: Bearer <AI_INTERNAL_SERVICE_TOKEN>` + `X-Request-ID`). FastAPI rejects protected `/api/v1/ai/*` requests without a valid internal service token (`401`/`403`).
- **Temporal Leakage Protection**: When Spring Boot triggers SAE risk v3 prediction for a participant, it computes `previous_adverse_events`, `previous_serious_events`, `visit_missed_count`, `days_since_last_visit`, `exposure_duration_days`, `prior_dose_modification`, `prior_treatment_interruption` strictly `<= prediction_date` (or accepts validated override features for what-if simulation) before calling FastAPI.
- **Failure Isolation**: If FastAPI returns `401/403/422/500/503` or times out/refuses connection, Spring Boot records a `FAILED` prediction row (or error audit entry), never fabricates a prediction, never stores a failed attempt as `SUCCESS`, and returns a structured `502`/`503`/`422` error while keeping all CTMS workflows running.

### Identified Environment & Technical Conflicts
1. **Java 27 Runtime vs. Spring Boot 3.x**: The host machine has Oracle JDK 27 (`java version "27"`). Compiling with `<maven.compiler.release>21</maven.compiler.release>` and using Spring Boot `3.4.5` (or `3.5.x`) requires testing ByteBuddy/Mockito compatibility on JDK 27 (or configuring Surefire `-Dnet.bytebuddy.experimental=true` / avoiding older ASM-dependent libraries).
2. **Python 3.14.2 & Missing `shap` Package**: Host Python is `3.14.2` (`C:\Users\Vaishnavi\AppData\Local\Python\bin\python.exe`), while `ai_engine/requirements.txt` specifies `shap==0.54.1` (not yet installed in global Python 3.14). We will verify installing `shap` into a dedicated `ai_service/.venv` (or global Python if needed) and guard SHAP availability gracefully in readiness/explanation endpoints if `shap` fails to build on 3.14.
3. **MySQL 8.0 Service & Credentials**: `MySQL80` is running on Windows. Connection credentials must be supplied via `.env` / environment variables; H2 in MySQL compatibility mode (`MODE=MySQL`) can power fast isolated unit/repository tests while live MySQL integration tests run against `ayutrack_test` / `ayutrack` once credentials are configured.
4. **No Existing Frontend Directory**: Inspection of the repository shows no frontend HTML/JS folder exists yet in `Ayutrack/`. Backend endpoints will therefore expose clean RESTful JSON + OpenAPI/Swagger + CORS configuration ready for the HTML/CSS/Bootstrap/JS/Chart.js frontend shown in the architecture diagram.

---

## 5. Implementation Sequence

1. **Stage 1**: Audit & Plan (`docs/EXISTING_AI_ENGINE_AUDIT.md`, `docs/BACKEND_IMPLEMENTATION_PLAN.md`) — *Complete*.
2. **Stage 2**: Environment config (`.env.example`, `.gitignore`) & Spring Boot project skeleton (`backend/spring-boot/pom.xml`, `application.yml`, exception handling, response envelope).
3. **Stage 3**: Flyway MySQL 8 migrations (`V1`–`V12`) & JPA entities/repositories.
4. **Stage 4**: Spring Security, JWT auth, RBAC, User & Audit modules.
5. **Stage 5**: Core CTMS & Safety modules (Trials, Sites, Participants, Products/Ingredients/Arms, Exposures, Visits, Adverse Events, Causality Assessments).
6. **Stage 6**: Independent FastAPI AI service (`ai_service/`) connected to preserved `ai_engine/` + Pytest verification.
7. **Stage 7**: Spring Boot `aiintegration` + `prediction` persistence + Digital Twin / FL orchestration + failure handling.
8. **Stage 8**: Spring Boot tests, FastAPI tests, MySQL integration & E2E verification, Docker Compose & scripts.
9. **Stage 9**: Complete documentation (`README.md`, `API_DOCUMENTATION.md`, `BACKEND_ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `LOCAL_SETUP_GUIDE.md`, `SPRING_BOOT_FASTAPI_INTEGRATION.md`, `TEST_EXECUTION_REPORT.md`, `FINAL_BACKEND_IMPLEMENTATION_REPORT.md`).
