# AyuTrack — Ayurveda Clinical Trial Management System (CTMS)

AyuTrack is an integrated Ayurveda Clinical Trial Management System (CTMS) combining a **React + Vite** web frontend, a **Java Spring Boot** main CTMS backend, an **independent Python FastAPI** AI/ML inference microservice wrapping the preserved `ai_engine/`, a **central MySQL 8** relational database (with an H2 MySQL-mode `test` profile for isolated testing), and a complete **clinical expert validation package**.

> **SYNTHETIC DATA & NON-CLINICAL DISCLAIMER**  
> All datasets, hospital profiles, fictional product names (`AYU-SYNTH-*`), participant records, risk thresholds (`<40`, `40–<70`, `>=70`), and simulated causality labels in this repository are **synthetic** and intended solely for academic prototyping, software integration, and clinical expert review. They have **not** been clinically validated or granted regulatory/GCP approval and must **not** be used for medical diagnosis, patient treatment, or autonomous regulatory decisions.

---

## 1. Project Architecture

```text
React + Vite Frontend (`frontend/`, Port 3000)
  ├── Auth, RBAC-aware Navigation, Dashboard, Trials, Sites, Participants, Visits
  ├── Pharmacovigilance (AE/SAE + Append-Only Investigator Causality Assessments)
  ├── AI Risk Prediction, SHAP Explainability, Digital Twin, Federated Learning Analytics
  └── Compliance, Data Quality, Monitoring, Audit Trail, Integrations, Administration
        │  HTTP REST / JSON + JWT Bearer Token + X-Request-ID (Vite proxy /api & /actuator -> :8080)
        ▼
Spring Boot Main Backend (`backend/spring-boot/`, Port 8080)
  ├── Auth & RBAC (`ADMIN`, `INVESTIGATOR`, `RESEARCH_COORDINATOR`, `VIEWER`)
  ├── Clinical Trials, Research Sites, Trial-Site Mapping, Participants
  ├── Investigational Products, Formulation Ingredients, Treatment Arms, Exposures, ConMeds
  ├── Visits, Adverse Events & Append-Only Investigator Causality Assessments
  ├── AI Integration Client (`RestClient` + `X-Request-ID` + `AI_INTERNAL_SERVICE_TOKEN`)
  ├── AI Prediction History Persistence (`ai_predictions`) & Immutable Audit Logs (`audit_logs`)
  └── Flyway Schema Management (`V1`..`V11`, 18 tables)
        │                                       │
        │ JDBC / JPA                            │ Internal REST / JSON
        ▼                                       ▼
Central MySQL 8 (`ayutrack`, :3306)     Independent FastAPI AI Service (`ai_service/`, Port 8000)
  (Single Source of Truth;                ├── Health & Model Registry (`/health`, `/ready`, `/api/v1/ai/models`)
   H2 MySQL-mode in `test` profile)       ├── Live & Synthetic SAE Risk v3 (18-feat) & v1 (7-feat)
                                          ├── Live & Synthetic Trial Delay & Recruitment Shortfall
                                          ├── SHAP Explanations (`/api/v1/ai/shap/explain`)
                                          ├── Operational Digital Twin & What-If Simulation
                                          └── Federated Learning Simulation (FedAvg)
                                                  │
                                                  ▼
                                          Preserved `ai_engine/` (`.pkl` pipelines & synthetic CSVs)
                                                  ▲
                                                  │ Linked workbooks, dictionaries & clinical forms
                                          `expert_validation/`
```

---

## 2. Module Descriptions

| Module | Path | Responsibility |
|---|---|---|
| **Frontend SPA** | `frontend/` | React 18 + Vite 6 application providing CTMS workflows, AI risk dashboards, SHAP waterfalls, Digital Twin simulations, FedAvg analytics, compliance, audit logs, and RBAC admin. |
| **Spring Boot Backend** | `backend/spring-boot/` | Java 21 / Spring Boot 3.4.5 authoritative backend owning MySQL schema (Flyway `V1`–`V11`), JWT authentication, RBAC, clinical CRUD, temporal feature extraction (`<= predictionDate`), prediction persistence, and audit logging. Includes Maven Wrapper (`mvnw`, `mvnw.cmd`). |
| **FastAPI AI Service** | `ai_service/` | Independent Python FastAPI inference microservice (`:8000`) loading the four `.pkl` models once at startup, enforcing `AI_INTERNAL_SERVICE_TOKEN`, exposing live + synthetic prediction routes, SHAP explanations, Digital Twin KPIs/What-If, and FedAvg simulation. |
| **Preserved AI Engine** | `ai_engine/` | Core scikit-learn `.pkl` pipelines (`safety_signal_v3_model.pkl`, `safety_signal_model.pkl`, `trial_delay_model.pkl`, `recruitment_shortfall_model.pkl`), input validator, SHAP explainer, DigitalTwinEngine, FederatedSimulationServer, and synthetic v1/v2.1/v3 datasets. |
| **Expert Validation** | `expert_validation/` | Clinical review package (Excel workbooks, data dictionaries, Word questionnaires/feedback forms, architecture/workflow docs) linked to `ai_engine/data/synthetic_v3/`. |
| **Automation & Seeding** | `scripts/` | `seed_mysql_from_csv.py` (imports `synthetic_v3` CSVs into MySQL `ayutrack`) and `e2e_integration_test.py` (automated Spring Boot ↔ FastAPI end-to-end test). |
| **Documentation & Docker** | `docs/` | Architecture, API, Database Schema, Local Setup, Integration guides, Audit/Test reports, and optional `docs/docker-compose.yml`. |

---

## 3. Prerequisites (Running Without Docker)

Docker Desktop is **not required**. Install these native local tools:
1. **Java JDK 21+** (tested on Oracle JDK 26 with `<maven.compiler.release>21</maven.compiler.release>`). Ensure `JAVA_HOME` points to your JDK directory (e.g. `C:\Program Files\Java\jdk-26.0.2.1`).
2. **Maven**: Optional globally because `backend/spring-boot/mvnw.cmd` (Maven Wrapper 3.3.4 / Maven 3.9.9) is included in the repository.
3. **Python 3.13 or 3.14** (recommended for prebuilt `shap`, `numpy`, `pandas`, `scikit-learn` wheels on Windows).
4. **Node.js 18+ & npm** (tested on Node v24.21.0 / npm 11.19.0).
5. **MySQL 8.0** running locally on `localhost:3306` (e.g., Windows service `MySQL80`) for `dev` mode. *(Note: The Spring Boot `test` profile uses an embedded H2 database in MySQL compatibility mode if you want to test or demo without configuring MySQL first.)*

---

## 4. Dependency Installation (Windows PowerShell)

From the repository root (`Ayutrack/`):

### 4.1 Python Virtual Environment (`ai_service` + `ai_engine` + `scripts`)
```powershell
py -3.14 -m venv ai_service\.venv
.\ai_service\.venv\Scripts\python.exe -m pip install --upgrade pip
.\ai_service\.venv\Scripts\python.exe -m pip install -r ai_service\requirements.txt mysql-connector-python openpyxl
```
> **Windows Application Control Note**: If `pytest ai_engine\tests\test_suite.py` fails importing `sqlalchemy._collections_cy` due to Windows Application Control, install pure-Python SQLAlchemy 2.0.x from source:
> ```powershell
> .\ai_service\.venv\Scripts\python.exe -m pip install --force-reinstall --no-binary sqlalchemy "sqlalchemy==2.0.51"
> ```

### 4.2 Frontend (`frontend/`)
```powershell
npm --prefix frontend install
```

### 4.3 Spring Boot Backend (`backend/spring-boot/`)
Verify Java and Maven Wrapper build + unit/integration tests:
```powershell
$env:JAVA_HOME="C:\Program Files\Java\jdk-26.0.2.1"   # adjust to your JDK path
.\backend\spring-boot\mvnw.cmd -f backend\spring-boot\pom.xml clean package
```

---

## 5. Environment Configuration

Copy `.env.example` to `.env` (never commit `.env` or real credentials):
```powershell
copy .env.example .env
```
Edit `.env` with your local values:
- `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_DATABASE`, `MYSQL_USERNAME`, `MYSQL_PASSWORD`
- `JWT_SECRET` (at least 32 characters)
- `AI_INTERNAL_SERVICE_TOKEN` (must match between Spring Boot and FastAPI)
- Optional initial admin bootstrap (for fresh DB initialization):
  ```ini
  AYUTRACK_BOOTSTRAP_ADMIN_ENABLED=true
  AYUTRACK_BOOTSTRAP_ADMIN_USERNAME=admin
  AYUTRACK_BOOTSTRAP_ADMIN_EMAIL=admin@ayutrack.local
  AYUTRACK_BOOTSTRAP_ADMIN_PASSWORD=<strong-local-password>
  ```

---

## 6. Database Setup (MySQL 8)

1. Ensure MySQL 8 (`MySQL80`) is running on `localhost:3306`.
2. Create the database and application user in MySQL Workbench or `mysql`:
   ```sql
   CREATE DATABASE IF NOT EXISTS ayutrack CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER IF NOT EXISTS 'ayutrack_user'@'localhost' IDENTIFIED BY '<your_mysql_password>';
   GRANT ALL PRIVILEGES ON ayutrack.* TO 'ayutrack_user'@'localhost';
   FLUSH PRIVILEGES;
   ```
3. Start Spring Boot once — **Flyway (`V1`–`V11`)** automatically creates all 18 tables.
4. *(Optional)* Seed synthetic v3 clinical data into MySQL:
   ```powershell
   .\ai_service\.venv\Scripts\python.exe scripts\seed_mysql_from_csv.py --limit-trials 20 --limit-participants 500
   ```

---

## 7. Running Each Service Independently

### 7.1 Independent FastAPI AI Service (`http://localhost:8000`)
```powershell
$env:PYTHONPATH="."
.\ai_service\.venv\Scripts\python.exe ai_service\run.py
```
Verify: `http://localhost:8000/health` | `http://localhost:8000/ready` | `http://localhost:8000/docs`

### 7.2 Spring Boot Main Backend (`http://localhost:8080`)
Load `.env` into your PowerShell session and start the packaged jar (MySQL `dev` profile):
```powershell
Get-Content .env | ForEach-Object {
  if ($_ -match '^\s*([^#][^=]+)=(.*)$') {
    [System.Environment]::SetEnvironmentVariable($matches[1].Trim(), $matches[2].Trim(), 'Process')
  }
}
java -jar backend\spring-boot\target\ayutrack-ctms-backend-1.0.0.jar
```
Verify: `http://localhost:8080/actuator/health` | `http://localhost:8080/swagger-ui.html`

> **Alternative without MySQL (Embedded H2 `test` profile for evaluation/testing)**:
> ```powershell
> $env:JAVA_HOME="C:\Program Files\Java\jdk-26.0.2.1"
> $env:SPRING_PROFILES_ACTIVE="test"
> $env:SPRING_PORT="8080"
> $env:AI_SERVICE_BASE_URL="http://127.0.0.1:8000"
> $env:AI_INTERNAL_SERVICE_TOKEN="ayutrack-dev-internal-token-override"
> $env:AYUTRACK_BOOTSTRAP_ADMIN_ENABLED="true"
> $env:AYUTRACK_BOOTSTRAP_ADMIN_PASSWORD="<temp-dev-password>"
> .\backend\spring-boot\mvnw.cmd -f backend\spring-boot\pom.xml spring-boot:run "-Dspring-boot.run.useTestClasspath=true"
> ```

### 7.3 React + Vite Frontend (`http://localhost:3000`)
```powershell
npm --prefix frontend run dev
```
Vite proxies `/api/*` and `/actuator/*` to `http://localhost:8080` and `/ai-api/*` to `http://127.0.0.1:8000`.

---

## 8. Starting the Complete Application Without Docker

Open **three PowerShell terminals** at the repository root (`Ayutrack/`):

1. **Terminal 1 — FastAPI AI Service (`:8000`)**:
   ```powershell
   $env:PYTHONPATH="."
   .\ai_service\.venv\Scripts\python.exe ai_service\run.py
   ```
2. **Terminal 2 — Spring Boot Backend (`:8080`)**:
   ```powershell
   Get-Content .env | ForEach-Object {
     if ($_ -match '^\s*([^#][^=]+)=(.*)$') {
       [System.Environment]::SetEnvironmentVariable($matches[1].Trim(), $matches[2].Trim(), 'Process')
     }
   }
   java -jar backend\spring-boot\target\ayutrack-ctms-backend-1.0.0.jar
   ```
3. **Terminal 3 — React Frontend (`:3000`)**:
   ```powershell
   npm --prefix frontend run dev
   ```
4. Open `http://localhost:3000` in your browser and sign in.

*(Optional containerized configuration is preserved at [docs/docker-compose.yml](docs/docker-compose.yml) for environments where Docker Desktop is available.)*

---

## 9. Testing Instructions

```powershell
# 1. FastAPI AI service tests (8 tests: auth, readiness, real models, SHAP, Digital Twin, FedAvg, synthetic routes)
$env:PYTHONPATH="."
.\ai_service\.venv\Scripts\python.exe -m pytest ai_service\tests\test_ai_service.py -v

# 2. Preserved ai_engine + expert_validation suite (24 tests)
$env:PYTHONPATH="."
.\ai_service\.venv\Scripts\python.exe -m pytest ai_engine\tests\test_suite.py -v

# 3. Spring Boot backend unit, Flyway, RBAC & AI integration tests (5 tests)
$env:JAVA_HOME="C:\Program Files\Java\jdk-26.0.2.1"
.\backend\spring-boot\mvnw.cmd -f backend\spring-boot\pom.xml test

# 4. Frontend production build check
npm --prefix frontend run build

# 5. Live End-to-End integration test (starts FastAPI :18001 + Spring Boot :18081 and verifies full workflow + 503 resilience)
$env:JAVA_HOME="C:\Program Files\Java\jdk-26.0.2.1"
.\ai_service\.venv\Scripts\python.exe scripts\e2e_integration_test.py
```

---

## 10. Common Errors & Solutions

| Error | Cause | Solution |
|---|---|---|
| `The JAVA_HOME environment variable is not defined correctly` | `JAVA_HOME` is unset or points to a moved/quoted JDK path. | Set `$env:JAVA_HOME="C:\Program Files\Java\jdk-26.0.2.1"` (no extra embedded quotes) in PowerShell. |
| `Unknown lifecycle phase ".run.useTestClasspath=true"` | PowerShell splits `-Dspring-boot.run...` on dots when unquoted. | Quote the JVM/Maven flag: `"-Dspring-boot.run.useTestClasspath=true"`. |
| `ImportError: DLL load failed while importing _collections_cy` | Windows Application Control blocks unsigned Cython `.pyd` in SQLAlchemy 2.1.x. | Install pure-Python SQLAlchemy: `pip install --force-reinstall --no-binary sqlalchemy "sqlalchemy==2.0.51"`. |
| `ModuleNotFoundError: No module named 'ai_engine'` | `PYTHONPATH` is not set to repo root when running FastAPI or pytest. | Run `$env:PYTHONPATH="."` from `Ayutrack/` before starting `ai_service\run.py` or `pytest`. |
| `AI_AUTH_ERROR` (`502`) from Spring Boot | `AI_INTERNAL_SERVICE_TOKEN` differs between Spring Boot and FastAPI `.env`. | Ensure both services share the exact same `AI_INTERNAL_SERVICE_TOKEN` value. |
| `Access denied for user` on MySQL `:3306` | `ayutrack` DB/user not created or `.env` password mismatch. | Create DB/user per Section 6 and verify `.env` `MYSQL_*` credentials, or use `SPRING_PROFILES_ACTIVE=test` for H2 evaluation. |
| Port `3000`, `8000`, or `8080` already in use | Stale local process bound to port. | Check with `Get-NetTCPConnection -LocalPort 8080` and stop the old PID or override `SPRING_PORT` / `AI_SERVICE_PORT`. |

---

## 11. Reference Documentation & Limitations
- **API Reference**: [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md)
- **Database Schema**: [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md)
- **Backend Architecture**: [docs/BACKEND_ARCHITECTURE.md](docs/BACKEND_ARCHITECTURE.md)
- **Spring Boot ↔ FastAPI Integration**: [docs/SPRING_BOOT_FASTAPI_INTEGRATION.md](docs/SPRING_BOOT_FASTAPI_INTEGRATION.md)
- **Existing AI Engine Audit**: [docs/EXISTING_AI_ENGINE_AUDIT.md](docs/EXISTING_AI_ENGINE_AUDIT.md)
- **Known Limitations**:
  1. `trial_delay_model.pkl` and `recruitment_shortfall_model.pkl` were trained on v1 synthetic trials and show threshold shift on v2.1 data (documented in `docs/EXISTING_AI_ENGINE_AUDIT.md`).
  2. `safety_signal_v3_model.pkl` has high recall (`66.85%`) and low precision (`10.50%`) at `6.89%` SAE prevalence; intended only for proactive monitoring triage.
  3. `FederatedSimulationServer` is a single-process synthetic FedAvg proof of concept without differential privacy or multi-node networking.
  4. `Documents` (`documentService.js`) persists eTMF metadata in browser `localStorage` because no dedicated documents table exists in Flyway `V1`–`V11`.
