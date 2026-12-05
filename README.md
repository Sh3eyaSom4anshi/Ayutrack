# AyuTrack — Ayurveda Clinical Trial Management System (CTMS)

AyuTrack is a modular Ayurveda Clinical Trial Management System (CTMS) combining a **Java Spring Boot** main CTMS backend, an **independent Python FastAPI** AI/ML inference service wrapping the preserved `ai_engine/`, and a **central MySQL 8** relational database.

> **SYNTHETIC DATA & NON-CLINICAL DISCLAIMER**  
> All datasets, hospital profiles, fictional product names (`AYU-SYNTH-*`), participant records, risk thresholds (`<40`, `40–<70`, `>=70`), and simulated causality labels in this repository are **synthetic** and intended solely for academic prototyping, software integration, and clinical expert review. They have **not** been clinically validated or granted regulatory/GCP approval and must **not** be used for medical diagnosis, patient treatment, or autonomous regulatory decisions.

---

## 1. System Architecture

```text
Frontend (HTML/CSS/Bootstrap/JS/Chart.js or React)
        │  HTTPS / REST / JSON + JWT Bearer Token
        ▼
Spring Boot Main Backend (`backend/spring-boot/`, Port 8080)
  ├── Auth & RBAC (`ADMIN`, `INVESTIGATOR`, `RESEARCH_COORDINATOR`, `VIEWER`)
  ├── Clinical Trials, Research Sites, Trial-Site Mapping
  ├── Participants, Investigational Products, Ingredients, Treatment Arms
  ├── Treatment Exposures, Concomitant Medications, Visits
  ├── Adverse Events & Append-Only Investigator Causality Assessments
  ├── AI Integration Client (`RestClient` + `X-Request-ID` + Internal Token)
  ├── AI Prediction History Persistence & Immutable Audit Logs
  └── Flyway Schema Management (`V1`..`V11`)
        │                                       │
        │ JDBC / JPA                            │ Internal REST / JSON
        ▼                                       ▼
Central MySQL 8 (`ayutrack`)            Independent FastAPI AI Service (`ai_service/`, Port 8000)
  (Single Source of Truth)                ├── Model Registry (`/health`, `/ready`, `/api/v1/ai/models`)
                                          ├── SAE Risk v3 (18-feature) & v1 (7-feature)
                                          ├── Trial Delay & Recruitment Shortfall Predictions
                                          ├── SHAP Explanations
                                          ├── Operational Digital Twin & What-If Simulation
                                          └── Federated Learning Simulation (FedAvg)
                                                  │
                                                  ▼
                                          Preserved `ai_engine/` (`.pkl` models & synthetic data)
```

---

## 2. Technology Stack
- **Main Backend**: Java 21 target (tested on Oracle JDK 27), Spring Boot 3.4.5, Spring Web, Spring Data JPA, Spring Security, JJWT 0.12.6, Spring Validation, Flyway, MySQL Connector/J, Spring Boot Actuator, Springdoc OpenAPI 2.8.6, JUnit 5, Mockito.
- **AI Service**: Python 3.13/3.14, FastAPI 0.138.2, Uvicorn 0.49.0, Pydantic 2.14.1, scikit-learn 1.9.1, SHAP 0.54.1, Pandas, NumPy, Joblib, Pytest, HTTPX.
- **Database**: MySQL 8.0+ (`ayutrack`), Flyway-managed schema (`ddl-auto=validate`).

---

## 3. Repository Structure
```text
Ayutrack/
├── backend/spring-boot/     # Main Java Spring Boot CTMS backend (built from scratch)
│   ├── src/main/java/com/ayutrack/
│   │   ├── aiintegration/   # RestClient, AI DTOs, internal token, timeout & error handling
│   │   ├── adverseevent/    # Adverse events & SAE filtering
│   │   ├── audit/           # Audit logs entity, service, controller
│   │   ├── auth/            # Register, login, refresh token rotation, logout, /me
│   │   ├── causality/       # Append-only investigator causality assessment history
│   │   ├── clinicaltrial/   # Trial CRUD, search, pagination, soft delete
│   │   ├── common/          # ApiResponse, PageResponse, RequestIdFilter
│   │   ├── config/          # AppProperties, OpenAPI, BootstrapAdminRunner
│   │   ├── exception/       # GlobalExceptionHandler & domain exceptions
│   │   ├── investigationalproduct/ # Products, formulation ingredients, treatment arms
│   │   ├── participant/     # Pseudonymous participant CRUD & validation
│   │   ├── prediction/      # Temporal feature builder, prediction history & AI endpoints
│   │   ├── researchsite/    # Research sites & trial-site associations
│   │   ├── security/        # JWT provider, filter, Spring Security config
│   │   ├── treatmentexposure/ # Exposures & concomitant medications
│   │   ├── user/            # User & role administration
│   │   └── visit/           # Visit tracking
│   ├── src/main/resources/db/migration/ # Flyway V1..V11 MySQL migrations
│   └── pom.xml
├── ai_service/              # Independent FastAPI AI service (built from scratch)
│   ├── app/                 # Core config, internal auth, model registry, routes, schemas, adapters
│   ├── tests/               # Pytest unit, auth, validation & real-model inference tests
│   ├── requirements.txt
│   └── run.py
├── ai_engine/               # Preserved ML models (.pkl), SHAP, Digital Twin, FedAvg & synthetic CSVs
├── expert_validation/       # Preserved clinical validation workbooks & documentation
├── scripts/
│   ├── seed_mysql_from_csv.py  # Imports synthetic_v3 CSVs into MySQL `ayutrack`
│   └── e2e_integration_test.py # Live end-to-end Spring Boot <-> FastAPI verification
├── docs/                    # Architecture, Schema, API, Integration, Setup & Test Reports
├── docker-compose.yml       # Optional containerized stack
├── .env.example             # Environment variable template
└── README.md
```

---

## 4. Service Responsibilities
- **Spring Boot (`:8080`)**: Authentication, JWT/RBAC, clinical trial/site/participant/product/exposure/visit/AE/causality management, audit logging, temporal AI feature extraction (`<= predictionDate`), FastAPI client orchestration, and prediction persistence.
- **FastAPI (`:8000`)**: Independent AI inference wrapper around preserved `ai_engine/` models (`safety_signal_v3_model.pkl`, `safety_signal_model.pkl`, `trial_delay_model.pkl`, `recruitment_shortfall_model.pkl`), SHAP explanations, Digital Twin health scoring & What-If simulation, and FedAvg simulation.
- **Database Ownership**: MySQL 8 `ayutrack` is the single authoritative database. Spring Boot owns all schema migrations (Flyway) and clinical writes; FastAPI never writes to clinical tables.

---

## 5. Quick Start (Windows PowerShell)

See [docs/LOCAL_SETUP_GUIDE.md](docs/LOCAL_SETUP_GUIDE.md) for complete step-by-step instructions.

### 5.1 Configure `.env` and MySQL
```powershell
copy .env.example .env
# Edit .env with your MySQL credentials, JWT_SECRET (>=32 chars), and AI_INTERNAL_SERVICE_TOKEN
```
Create the MySQL database:
```sql
CREATE DATABASE IF NOT EXISTS ayutrack CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 5.2 Start Independent FastAPI AI Service (`http://localhost:8000`)
```powershell
$env:PYTHONPATH="."
python ai_service\run.py
```
Swagger UI: `http://localhost:8000/docs` | OpenAPI: `http://localhost:8000/openapi.json`

### 5.3 Build & Start Spring Boot Main Backend (`http://localhost:8080`)
```powershell
Get-Content .env | ForEach-Object {
  if ($_ -match '^\s*([^#][^=]+)=(.*)$') {
    [System.Environment]::SetEnvironmentVariable($matches[1].Trim(), $matches[2].Trim(), 'Process')
  }
}
mvn -f backend\spring-boot\pom.xml clean package
java -jar backend\spring-boot\target\ayutrack-ctms-backend-1.0.0.jar
```
Swagger UI: `http://localhost:8080/swagger-ui.html` | OpenAPI: `http://localhost:8080/v3/api-docs`

### 5.4 Seed Synthetic v3 Datasets (Optional)
```powershell
python scripts\seed_mysql_from_csv.py --limit-trials 20 --limit-participants 500
```

---

## 6. Testing & Documentation
- **API Reference**: [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md)
- **Database Schema**: [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md)
- **Backend Architecture**: [docs/BACKEND_ARCHITECTURE.md](docs/BACKEND_ARCHITECTURE.md)
- **Spring Boot <-> FastAPI Integration**: [docs/SPRING_BOOT_FASTAPI_INTEGRATION.md](docs/SPRING_BOOT_FASTAPI_INTEGRATION.md)
- **Existing AI Engine Audit**: [docs/EXISTING_AI_ENGINE_AUDIT.md](docs/EXISTING_AI_ENGINE_AUDIT.md)
- **Test Execution Report**: [docs/TEST_EXECUTION_REPORT.md](docs/TEST_EXECUTION_REPORT.md)
- **Final Implementation Report**: [docs/FINAL_BACKEND_IMPLEMENTATION_REPORT.md](docs/FINAL_BACKEND_IMPLEMENTATION_REPORT.md)

---

## 7. Known Limitations
1. `trial_delay_model.pkl` and `recruitment_shortfall_model.pkl` were trained on v1 synthetic trials and show threshold shift on v2.1 data (documented in `docs/EXISTING_AI_ENGINE_AUDIT.md`).
2. `safety_signal_v3_model.pkl` has high recall (`66.85%`) but low precision (`10.50%`) at `6.89%` SAE prevalence; intended only for proactive monitoring triage.
3. No frontend directory exists in the repository; REST APIs + CORS + OpenAPI are ready for frontend connection.
4. `FederatedSimulationServer` is a single-process synthetic FedAvg proof of concept without differential privacy or multi-node networking.
