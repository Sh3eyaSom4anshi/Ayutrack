# AyuTrack CTMS — REST API Documentation

**Spring Boot Base URL**: `http://localhost:8080`  
**Spring Boot Swagger UI**: `http://localhost:8080/swagger-ui.html`  
**Spring Boot OpenAPI JSON**: `http://localhost:8080/v3/api-docs`  
**FastAPI Base URL**: `http://localhost:8000` (internal service; accessed by Spring Boot)  
**FastAPI Swagger UI**: `http://localhost:8000/docs`  
**FastAPI OpenAPI JSON**: `http://localhost:8000/openapi.json`

All Spring Boot API responses use the standard envelope:
```json
{
  "success": true,
  "message": "Success",
  "data": {},
  "requestId": "uuid",
  "timestamp": "2026-12-05T10:00:00Z"
}
```
Error responses use:
```json
{
  "success": false,
  "errorCode": "ERROR_CODE",
  "message": "Human-readable error",
  "fieldErrors": null,
  "requestId": "uuid",
  "timestamp": "2026-12-05T10:00:00Z"
}
```

---

## 1. Spring Boot Main CTMS Endpoints (`:8080`)

### 1.1 Authentication (`/api/auth`)
| Method | URL | Auth / Role | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register user (assigned `VIEWER` role) |
| `POST` | `/api/auth/login` | Public | Authenticate with username/password, issue JWT + refresh token |
| `POST` | `/api/auth/refresh` | Public | Rotate refresh token and issue new access token |
| `POST` | `/api/auth/logout` | Authenticated | Revoke refresh token(s) |
| `GET` | `/api/auth/me` | Authenticated | Return current authenticated user profile |

**Example `POST /api/auth/login` Request & Response (`200 OK`)**:
```json
{ "username": "investigator1", "password": "YourPassword123!" }
```
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "<jwt>",
    "refreshToken": "<refresh-uuid>",
    "tokenType": "Bearer",
    "expiresInSeconds": 3600,
    "user": { "id": 1, "username": "investigator1", "roles": ["INVESTIGATOR"] }
  }
}
```

### 1.2 User Management (`/api/users`) — `ADMIN` only
| Method | URL | Role | Purpose |
|---|---|---|---|
| `GET` | `/api/users?search=&page=0&size=20` | `ADMIN` | List/search users |
| `GET` | `/api/users/{id}` | `ADMIN` | Get user details |
| `POST` | `/api/users` | `ADMIN` | Create user with roles (`ADMIN`, `INVESTIGATOR`, `RESEARCH_COORDINATOR`, `VIEWER`) |
| `PUT` | `/api/users/{id}` | `ADMIN` | Update user profile & roles |
| `PATCH` | `/api/users/{id}/status` | `ADMIN` | Activate/deactivate/lock user |

### 1.3 Clinical Trials (`/api/trials`)
| Method | URL | Role | Purpose |
|---|---|---|---|
| `POST` | `/api/trials` | `ADMIN`, `RESEARCH_COORDINATOR` | Create clinical trial |
| `GET` | `/api/trials?search=&status=&phase=&page=0&size=20&sortBy=id&direction=DESC` | Any authenticated | Search, filter, paginate, sort trials |
| `GET` | `/api/trials/{id}` | Any authenticated | Get trial by ID |
| `PUT` | `/api/trials/{id}` | `ADMIN`, `RESEARCH_COORDINATOR` | Update trial |
| `PATCH` | `/api/trials/{id}/status` | `ADMIN`, `RESEARCH_COORDINATOR` | Update trial status (`PLANNED`, `RECRUITING`, `ACTIVE`, `ON_HOLD`, `COMPLETED`, `TERMINATED`, `INACTIVE`) |
| `DELETE` | `/api/trials/{id}` | `ADMIN` | Soft-delete/deactivate trial (preserves clinical history) |

### 1.4 Research Sites (`/api/sites`, `/api/trials/{trialId}/sites`)
| Method | URL | Role | Purpose |
|---|---|---|---|
| `POST` | `/api/sites` | `ADMIN`, `RESEARCH_COORDINATOR` | Create research site |
| `GET` | `/api/sites?search=&page=0&size=20` | Any authenticated | List/search sites |
| `GET` | `/api/sites/{id}` | Any authenticated | Get site |
| `PUT` | `/api/sites/{id}` | `ADMIN`, `RESEARCH_COORDINATOR` | Update site |
| `DELETE` | `/api/sites/{id}` | `ADMIN` | Delete site (blocked with `409` if linked to trials) |
| `POST` | `/api/trials/{trialId}/sites/{siteId}` | `ADMIN`, `RESEARCH_COORDINATOR` | Associate site with trial |
| `GET` | `/api/trials/{trialId}/sites` | Any authenticated | List sites for trial |

### 1.5 Participants (`/api/participants`)
| Method | URL | Role | Purpose |
|---|---|---|---|
| `POST` | `/api/participants` | `ADMIN`, `INVESTIGATOR`, `RESEARCH_COORDINATOR` | Enroll pseudonymous participant |
| `GET` | `/api/participants?trialId=&siteId=&status=&search=&page=0&size=20` | Any authenticated | Filter/search participants |
| `GET` | `/api/participants/{id}` | Any authenticated | Get participant |
| `PUT` | `/api/participants/{id}` | `ADMIN`, `INVESTIGATOR`, `RESEARCH_COORDINATOR` | Update participant |
| `PATCH` | `/api/participants/{id}/status` | `ADMIN`, `INVESTIGATOR`, `RESEARCH_COORDINATOR` | Update enrollment status |
| `GET` | `/api/trials/{trialId}/participants` | Any authenticated | List participants in trial |

### 1.6 Investigational Products & Arms (`/api/products`)
| Method | URL | Role | Purpose |
|---|---|---|---|
| `POST` | `/api/products` | `ADMIN`, `RESEARCH_COORDINATOR` | Create Ayurveda product/comparator/placebo |
| `GET` | `/api/products?search=&status=&page=0&size=20` | Any authenticated | List products + ingredients |
| `GET` | `/api/products/{id}` | Any authenticated | Get product details |
| `PUT` | `/api/products/{id}` | `ADMIN`, `RESEARCH_COORDINATOR` | Update product |
| `PATCH` | `/api/products/{id}/status` | `ADMIN`, `RESEARCH_COORDINATOR` | Update product status (`ACTIVE`, `INACTIVE`, `DISCONTINUED`) |
| `POST` | `/api/products/{id}/ingredients` | `ADMIN`, `RESEARCH_COORDINATOR` | Add botanical/chemical ingredient |
| `POST` | `/api/trials/{trialId}/treatment-arms` | `ADMIN`, `RESEARCH_COORDINATOR` | Create trial treatment arm |
| `GET` | `/api/trials/{trialId}/treatment-arms` | Any authenticated | List treatment arms for trial |

### 1.7 Treatment Exposures & Concomitant Medications (`/api/treatment-exposures`)
| Method | URL | Role | Purpose |
|---|---|---|---|
| `POST` | `/api/treatment-exposures` | `ADMIN`, `INVESTIGATOR`, `RESEARCH_COORDINATOR` | Record treatment exposure |
| `GET` | `/api/treatment-exposures?trialId=&participantId=&page=0&size=20` | Any authenticated | List exposures |
| `GET` | `/api/treatment-exposures/{id}` | Any authenticated | Get exposure |
| `PUT` | `/api/treatment-exposures/{id}` | `ADMIN`, `INVESTIGATOR`, `RESEARCH_COORDINATOR` | Update exposure |
| `GET` | `/api/participants/{id}/treatment-exposures` | Any authenticated | Participant exposure history |
| `POST` | `/api/concomitant-medications` | `ADMIN`, `INVESTIGATOR`, `RESEARCH_COORDINATOR` | Record concomitant medication |
| `GET` | `/api/participants/{id}/concomitant-medications` | Any authenticated | List participant conmeds |

### 1.8 Visits (`/api/visits`)
| Method | URL | Role | Purpose |
|---|---|---|---|
| `POST` | `/api/visits` | `ADMIN`, `INVESTIGATOR`, `RESEARCH_COORDINATOR` | Record visit (`SCHEDULED`, `COMPLETED`, `MISSED`, `OVERDUE`, `CANCELLED`) |
| `GET` | `/api/visits?trialId=&participantId=&status=&page=0&size=20` | Any authenticated | List visits |
| `GET` | `/api/visits/{id}` | Any authenticated | Get visit |
| `PUT` | `/api/visits/{id}` | `ADMIN`, `INVESTIGATOR`, `RESEARCH_COORDINATOR` | Update visit |
| `GET` | `/api/participants/{id}/visits` | Any authenticated | Participant visit history |

### 1.9 Adverse Events & Causality Assessments
| Method | URL | Role | Purpose |
|---|---|---|---|
| `POST` | `/api/adverse-events` | `ADMIN`, `INVESTIGATOR`, `RESEARCH_COORDINATOR` | Record AE/SAE |
| `GET` | `/api/adverse-events?trialId=&serious=&severity=&status=&page=0&size=20` | Any authenticated | Filter adverse events |
| `GET` | `/api/adverse-events/{id}` | Any authenticated | Get adverse event |
| `PUT` | `/api/adverse-events/{id}` | `ADMIN`, `INVESTIGATOR`, `RESEARCH_COORDINATOR` | Update adverse event |
| `GET` | `/api/participants/{id}/adverse-events` | Any authenticated | Participant AE history |
| `POST` | `/api/causality-assessments` | `ADMIN`, `INVESTIGATOR` | Append investigator causality assessment |
| `GET` | `/api/causality-assessments` | Any authenticated | List causality assessments |
| `GET` | `/api/adverse-events/{id}/causality-assessments` | Any authenticated | Assessment history for an AE |

### 1.10 AI Predictions, Digital Twin, Federated Learning & Audit Logs
| Method | URL | Role | Purpose |
|---|---|---|---|
| `POST` | `/api/predictions/sae-risk` | `ADMIN`, `INVESTIGATOR`, `RESEARCH_COORDINATOR` | Compute temporal features `<= predictionDate`, call FastAPI `safety_signal_v3`, persist prediction |
| `POST` | `/api/predictions/sae-risk/v1` | `ADMIN`, `INVESTIGATOR`, `RESEARCH_COORDINATOR` | Legacy v1 7-feature SAE prediction |
| `POST` | `/api/predictions/trial-delay` | `ADMIN`, `INVESTIGATOR`, `RESEARCH_COORDINATOR` | Trial delay prediction from live MySQL trial metrics |
| `POST` | `/api/predictions/recruitment-shortfall` | `ADMIN`, `INVESTIGATOR`, `RESEARCH_COORDINATOR` | Recruitment shortfall prediction |
| `POST` | `/api/predictions/shap/explain` | `ADMIN`, `INVESTIGATOR`, `RESEARCH_COORDINATOR` | Standalone SHAP explanation |
| `GET` | `/api/predictions` & `/api/predictions/{id}` | Any authenticated | Query persisted AI prediction history (`SUCCESS`/`FAILED`) |
| `GET` | `/api/participants/{id}/predictions` & `/api/trials/{id}/predictions` | Any authenticated | Participant/trial prediction history |
| `GET` | `/api/ai/models` | Any authenticated | Loaded AI models catalog |
| `GET` | `/api/ai/digital-twin/trials/{trialId}` | Any authenticated | Live MySQL trial Digital Twin health KPIs |
| `GET` | `/api/ai/digital-twin/synthetic/{trialCode}` | Any authenticated | Synthetic CSV Digital Twin + milestones |
| `POST` | `/api/ai/digital-twin/simulate` | `ADMIN`, `INVESTIGATOR`, `RESEARCH_COORDINATOR` | What-If scenario simulation |
| `POST` | `/api/ai/federated-learning/simulate` | `ADMIN`, `INVESTIGATOR` | Run local FedAvg simulation |
| `GET` | `/api/ai/federated-learning/results` | Any authenticated | Retrieve latest FedAvg results |
| `GET` | `/api/audit-logs` | `ADMIN` | Query immutable audit trail |

---

## 2. Independent FastAPI AI Service Endpoints (`:8000`)

All `/api/v1/ai/*` routes require `Authorization: Bearer <AI_INTERNAL_SERVICE_TOKEN>`.

| Method | URL | Auth | Purpose |
|---|---|---|---|
| `GET` | `/health` | Open | Process liveness probe |
| `GET` | `/ready` | Open | `200` if all 4 `.pkl` models loaded, `503` otherwise |
| `GET` | `/api/v1/ai/models` | Internal Token | Real loaded model metadata & feature lists |
| `POST` | `/api/v1/ai/sae-risk/predict` | Internal Token | 18-feature `safety_signal_v3` inference + SHAP |
| `POST` | `/api/v1/ai/sae-risk/v1/predict` | Internal Token | 7-feature `safety_signal` inference + SHAP |
| `POST` | `/api/v1/ai/trial-delay/predict` | Internal Token | 6-feature `trial_delay` inference + SHAP |
| `POST` | `/api/v1/ai/recruitment/predict` | Internal Token | 3-feature `recruitment_shortfall` inference + SHAP |
| `POST` | `/api/v1/ai/shap/explain` | Internal Token | Local SHAP statements + numeric feature contributions |
| `GET` | `/api/v1/ai/digital-twin/trials/{trial_id}` | Internal Token | Synthetic trial Digital Twin |
| `POST` | `/api/v1/ai/digital-twin/compute` | Internal Token | Live KPI Digital Twin health score calculation |
| `POST` | `/api/v1/ai/digital-twin/simulate` | Internal Token | What-If intervention simulation |
| `POST` | `/api/v1/ai/federated-learning/simulate` | Internal Token | Run local balanced FedAvg simulation |
| `GET` | `/api/v1/ai/federated-learning/results` | Internal Token | Latest FedAvg experiment JSON |
