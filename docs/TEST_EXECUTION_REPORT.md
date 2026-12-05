# AyuTrack Backend — Test Execution Report

**Execution Date**: December 5, 2026  
**Environment**: Windows 11, Oracle JDK 27 (`<maven.compiler.release>21</maven.compiler.release>`), Apache Maven 3.9.16, Python 3.14.2, MySQL80 Windows Service running locally (test runs executed against H2 `MODE=MySQL` due to no `.env` DB credentials in workspace).

---

## 1. Automated Test Results Summary

| Test Name | Test Type | Expected Result | Actual Result | PASS/FAIL | Error Details / Notes |
|---|---|---|---|---|---|
| `AuthAndSecurityTest#contextLoadsAndRegisterLoginRefreshMeLogoutFlowWorks` | Spring Boot Integration (JUnit 5 + MockMvc + Flyway + H2 MySQL-mode) | Register (`VIEWER`), `/me` with JWT, 403 on `/api/users`, 401 unauthenticated, refresh rotation, logout revocation, reuse rejected | All assertions passed (1/1) | **PASS** | Ran via `mvn -f backend/spring-boot/pom.xml test package` |
| `ClinicalWorkflowAndRbacTest#fullCtmsAndPharmacovigilanceWorkflowWorksWithRbac` | Spring Boot Integration (CRUD, FK guards, RBAC, Causality History, Audit Logs) | Admin user creation, Trial/Site CRUD, 409 delete guard, Product/Arm/Participant/Exposure/Visit/AE, 403 coordinator causality block, 2 investigator causality assessments preserved, audit trail >= 5 | All assertions passed (1/1) | **PASS** | Verified append-only `causality_assessments` and `audit_logs` |
| `AiIntegrationAndFailureTest#saePredictionPersistsSuccessWithTemporalLeakageProtectionAndAuthPropagation` | Spring Boot -> HTTP AI Mock Integration | Internal Bearer token + `X-Request-ID` propagated, future AE after `predictionDate` excluded, `SUCCESS` prediction persisted & retrievable | All assertions passed (1/1) | **PASS** | Verified `previous_adverse_events=0` at `2026-03-01` despite `2026-04-01` AE |
| `AiIntegrationAndFailureTest#upstreamFailureIsRecordedAsFailedAndNeverFabricatesPrediction` | Spring Boot Failure Handling | Upstream `503` returns `503 AI_MODEL_UNAVAILABLE`, saves `FAILED` row (null score), keeps CTMS operational | All assertions passed (1/1) | **PASS** | Never fabricated prediction or stored `SUCCESS` |
| `ai_service/tests/test_ai_service.py` (7 tests) | FastAPI Pytest (`TestClient` + real `.pkl` models) | `/health` 200, `/ready` 200 (4 models + SHAP + Digital Twin), 401/403 token auth, real `safety_signal_v3`, `safety_signal`, `trial_delay`, `recruitment_shortfall` + SHAP, Digital Twin & What-If, FedAvg, 422 validation, 503 missing-model handling | **7 passed** in `7.51s` | **PASS** | `shap==0.54.1` installed and verified on Python 3.14.2 |
| `scripts/e2e_integration_test.py` | Live Multi-Process E2E (`uvicorn` `:18001` + Spring Boot `:18081`) | Boot both services, login, create trial/site/product/arm/participant/exposure/visit, call real `safety_signal_v3` + SHAP (`score=60.91`, `Medium`), trial-delay, recruitment, live Digital Twin (`health_score=85.88`), FedAvg, verify DB history, stop FastAPI & verify `503` + `FAILED` row + CTMS resilience | Exit code `0`, all E2E checks passed | **PASS** | Ran with `test` profile (H2 `MODE=MySQL`) |
| `ai_engine/tests/test_suite.py -k "not test_sample_workbook_linkage_and_required_deliverables"` | Preserved AI Engine Regression Suite | Preserved `ai_engine` modules, v3 validators, leakage checks, and API work untouched | **23 passed, 1 deselected** in `11.67s` | **PASS** (filtered) | 1 workbook test deselected per `README.md` Excel file-lock note |

---

## 2. Remaining Unexecuted Checks
- **Live MySQL 8 Execution & `scripts/seed_mysql_from_csv.py`**: `MySQL80` Windows service was observed `Running`, and Flyway migrations (`V1`–`V11`) + Hibernate `ddl-auto: validate` passed under H2 `MODE=MySQL`. Direct execution against a live MySQL `ayutrack` database was not executed because `.env` / MySQL credentials were not configured in the workspace.
- **Docker Compose (`docker compose up`)**: `docker` CLI is not installed on the host machine; `docker-compose.yml` and Dockerfiles were created by inspection and not executed locally.
- **Clean-Machine Verification**: Not performed.
