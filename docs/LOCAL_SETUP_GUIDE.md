# AyuTrack Backend — Local Setup Guide (Windows PowerShell)

## 1. Prerequisites
1. **Java**: JDK 21+ (verified on Oracle JDK 27 with `<maven.compiler.release>21</maven.compiler.release>`).
2. **Apache Maven**: Maven 3.9+ (`mvn -version`).
3. **Python**: Python 3.13 or 3.14 (`python --version`, ensuring the real Python binary is ahead of the WindowsApps store alias).
4. **MySQL 8.0**: Running locally on `localhost:3306` (`MySQL80` Windows service).
5. **Docker (Optional)**: Docker Desktop if running containerized via `docker-compose.yml`.

---

## 2. Environment Configuration
```powershell
copy .env.example .env
```
Edit `.env` and fill in your real local `MYSQL_USERNAME`, `MYSQL_PASSWORD`, `JWT_SECRET` (32+ characters), `AI_INTERNAL_SERVICE_TOKEN`, and optional bootstrap admin credentials (`AYUTRACK_BOOTSTRAP_ADMIN_ENABLED=true`, `AYUTRACK_BOOTSTRAP_ADMIN_PASSWORD=...`).

---

## 3. MySQL 8 Database Initialization
Run in MySQL client / MySQL Workbench:
```sql
CREATE DATABASE IF NOT EXISTS ayutrack CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'ayutrack_user'@'localhost' IDENTIFIED BY 'your_mysql_password';
GRANT ALL PRIVILEGES ON ayutrack.* TO 'ayutrack_user'@'localhost';
FLUSH PRIVILEGES;
```
Flyway inside Spring Boot automatically creates all 18 tables (`V1`–`V11`) on first startup.

---

## 4. Independent FastAPI AI Service Setup & Startup (`:8000`)
```powershell
python -m venv ai_service\.venv
.\ai_service\.venv\Scripts\Activate.ps1
pip install -r ai_service\requirements.txt
$env:PYTHONPATH="."
python ai_service\run.py
```
Verify:
- Health: `http://localhost:8000/health`
- Readiness: `http://localhost:8000/ready`
- Swagger UI: `http://localhost:8000/docs`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

---

## 5. Spring Boot Main Backend Setup & Startup (`:8080`)
Load `.env` variables into the PowerShell session (or pass via IDE run configuration), then build & start:
```powershell
Get-Content .env | ForEach-Object {
  if ($_ -match '^\s*([^#][^=]+)=(.*)$') {
    [System.Environment]::SetEnvironmentVariable($matches[1].Trim(), $matches[2].Trim(), 'Process')
  }
}
mvn -f backend\spring-boot\pom.xml clean package
java -jar backend\spring-boot\target\ayutrack-ctms-backend-1.0.0.jar
```
Verify:
- Health: `http://localhost:8080/actuator/health`
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- OpenAPI JSON: `http://localhost:8080/v3/api-docs`

---

## 6. Optional: Seed Synthetic v3 Datasets into MySQL
After Spring Boot has run Flyway migrations (`V1`–`V11`):
```powershell
pip install mysql-connector-python pandas python-dotenv
python scripts\seed_mysql_from_csv.py --limit-trials 20 --limit-participants 500
```

---

## 7. Running Automated Tests
```powershell
# 1. FastAPI AI service unit + real-model tests
python -m pytest ai_service\tests\test_ai_service.py -v

# 2. Spring Boot unit, Flyway, RBAC, and AI integration tests (H2 MySQL-mode)
mvn -f backend\spring-boot\pom.xml test

# 3. Preserved ai_engine test suite
python -m pytest ai_engine\tests\test_suite.py -k "not test_sample_workbook_linkage_and_required_deliverables" -v

# 4. Live E2E test (starts FastAPI + Spring Boot jar together)
python scripts\e2e_integration_test.py
```

---

## 8. Optional: Docker Compose Execution
```powershell
docker compose up --build
```
