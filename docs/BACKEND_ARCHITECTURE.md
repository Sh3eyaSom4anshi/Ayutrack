# AyuTrack CTMS — Backend Architecture

## 1. Overview
AyuTrack is an Ayurveda Clinical Trial Management System (CTMS) built with a three-tier, decoupled backend architecture:

```text
Frontend (HTML/CSS/Bootstrap/JS/Chart.js or React)
        │
        │ HTTPS / REST / JSON + JWT Bearer Token + X-Request-ID
        ▼
┌─────────────────────────────────────────────────────────────┐
│ Spring Boot Main CTMS Backend (`backend/spring-boot`, :8080)│
│  - Auth & RBAC (JWT + Refresh Tokens + BCrypt)              │
│  - Clinical Trials, Research Sites, Trial-Site Mapping      │
│  - Participants, Investigational Products, Ingredients, Arms│
│  - Treatment Exposures, Concomitant Meds, Visits            │
│  - Adverse Events & Separate Causality Assessment History   │
│  - AI Integration Client (`aiintegration/` RestClient)      │
│  - AI Prediction History Persistence & Audit Logs           │
│  - Flyway Database Schema Ownership                         │
└───────────────┬─────────────────────────────┬───────────────┘
                │ JDBC / JPA                  │ Internal REST / JSON
                │ (Authoritative Writes)      │ + AI_INTERNAL_SERVICE_TOKEN
                ▼                             ▼
┌───────────────────────────┐   ┌──────────────────────────────────────────┐
│ Central MySQL 8 (`ayutrack`)│  │ Independent FastAPI AI Service           │
│  - Single Source of Truth │   │ (`ai_service/`, :8000)                   │
│  - 18 Normalized Tables   │   │  - Model Registry & Readiness (/ready)   │
│  - Managed by Flyway      │   │  - SAE Risk v3 & v1, Trial Delay,        │
│    (V1..V11 migrations)   │   │    Recruitment Shortfall Predictions     │
└───────────────────────────┘   │  - SHAP Explanations                     │
                                │  - Operational Digital Twin & What-If    │
                                │  - Federated Learning Simulation (FedAvg)│
                                └─────────────────────┬────────────────────┘
                                                      │ Python Module Import
                                                      ▼
                                ┌──────────────────────────────────────────┐
                                │ Preserved `ai_engine/`                   │
                                │  - Saved `.pkl` Pipelines                │
                                │  - SHAP Explainer, DigitalTwinEngine,    │
                                │    FederatedSimulationServer             │
                                │  - Synthetic v2.1 & v3.0 Datasets        │
                                └──────────────────────────────────────────┘
```

---

## 2. Responsibility Boundaries

### Spring Boot (`backend/spring-boot/`)
- Owns **all** clinical database writes, user authentication, role-based access control (`ADMIN`, `INVESTIGATOR`, `RESEARCH_COORDINATOR`, `VIEWER`), and Flyway schema migrations.
- Enforces pseudonymous participant identifiers (`participant_code`) when sending features to FastAPI.
- Computes temporal safety features strictly `<= prediction_date` from MySQL before requesting SAE risk predictions.
- Persists prediction outcomes (`SUCCESS` or `FAILED`) in `ai_predictions` and logs security/clinical/AI events in `audit_logs`.
- Never allows AI predictions to overwrite or auto-populate `causality_assessments`.

### FastAPI (`ai_service/`)
- Runs independently without Spring Boot (`http://localhost:8000`).
- Loads the four preserved `.pkl` pipelines once at application startup via lifespan context (`ModelRegistry`) — zero retraining and zero per-request model reloading.
- Enforces internal service authentication (`Authorization: Bearer <AI_INTERNAL_SERVICE_TOKEN>`) on all `/api/v1/ai/*` endpoints.
- Propagates `X-Request-ID` headers for end-to-end distributed request tracing.
- Never writes directly to MySQL clinical tables, avoiding competing database ownership.

### Central MySQL 8 (`ayutrack`)
- Single authoritative relational database.
- Schema managed exclusively by Flyway (`V1`–`V11`), with `spring.jpa.hibernate.ddl-auto=validate`.

---

## 3. Security & Academic Prototype Limitations
1. **Authentication**: Stateless HS256 JWT access tokens + hashed revocable refresh tokens stored in `refresh_tokens`. Passwords hashed with BCrypt.
2. **RBAC**: Method-level `@PreAuthorize` enforcement on every write/administrative/AI endpoint.
3. **Internal Service Security**: Dedicated `AI_INTERNAL_SERVICE_TOKEN` checked with constant-time comparison (`hmac.compare_digest`).
4. **Prototype Limitations**:
   - Local development defaults to HTTP (`http://localhost:8080`, `http://localhost:8000`); TLS/HTTPS termination at a reverse proxy is required outside localhost.
   - All synthetic datasets (`data_(2).zip` / `ai_engine/data/synthetic_v3`), risk thresholds (`<40`, `40–<70`, `>=70`), and causality labels are for academic prototyping only and have **not** received clinical validation or regulatory/GCP certification.
   - No formal differential privacy or multi-node cryptographic aggregation is implemented in `FederatedSimulationServer` (single-process FedAvg proof of concept).
