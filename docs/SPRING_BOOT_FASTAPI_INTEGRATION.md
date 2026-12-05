# Spring Boot <-> FastAPI Integration Guide

## 1. End-to-End Request Flow
1. Authenticated frontend user calls Spring Boot (`POST /api/predictions/sae-risk`) with user JWT and optional `X-Request-ID`.
2. Spring Security validates JWT and checks `@PreAuthorize("hasAnyRole('ADMIN', 'INVESTIGATOR', 'RESEARCH_COORDINATOR')")`.
3. `PredictionService` queries MySQL for the participant, adverse events, visits, treatment exposures, and concomitant medications strictly `<= predictionDate` (preventing temporal leakage).
4. `PredictionService` builds `AiClientDtos.SaeRiskV3AiRequest` using the pseudonymous `participantCode` as `record_id` (no PII).
5. `AiServiceClient` sends `POST http://localhost:8000/api/v1/ai/sae-risk/predict` with:
   - `Authorization: Bearer ${AI_INTERNAL_SERVICE_TOKEN}`
   - `X-Request-ID: <requestId>`
   - Connect timeout (`5000ms`) & read timeout (`15000ms`).
6. FastAPI verifies the internal Bearer token, validates exact feature types/bounds via Pydantic + `ai_engine.src.preprocessing.validator`, executes the pre-loaded `safety_signal_v3_model.pkl` + SHAP explainer, and returns structured JSON.
7. Spring Boot validates the response, persists `AiPrediction` (`predictionStatus = SUCCESS`) + `AI_PREDICTION_SUCCESS` audit log in MySQL, and returns `PredictionResponse` to the caller.

---

## 2. Contract Parity
| Field | Spring Boot (`AiClientDtos`) | FastAPI (`ai_service/app/schemas/prediction.py`) |
|---|---|---|
| Request ID header | `X-Request-ID` | `X-Request-ID` middleware |
| Internal Auth | `Authorization: Bearer <token>` | `verify_internal_service_token` |
| SAE v3 Features | 18 fields (`record_id`, 13 mandatory numeric, nullable `actual_dose`, `product_category`, 3 nullable categorical) | Identical Pydantic v2 fields & bounds |
| Response Fields | `predicted_class`, `predicted_probability`, `risk_score`, `risk_category`, `shap_available`, `explanation`, `feature_contributions`, `model_name`, `model_version`, `disclaimer`, `timestamp` | Identical JSON keys via `@JsonProperty` |

---

## 3. Failure & Resilience Handling
- **FastAPI Down / Connection Refused / Timeout**: `AiServiceClient` catches `ResourceAccessException` -> throws `AiServiceException(503, "AI_SERVICE_UNAVAILABLE")`.
- **Missing Model (`503`)**: Translated to `503 AI_MODEL_UNAVAILABLE`.
- **Invalid Input (`422`)**: Translated to `422 AI_VALIDATION_ERROR`.
- **Invalid Internal Token (`401`/`403`)**: Translated to `502 AI_AUTH_ERROR`.
- **Persistence Guarantee**: `PredictionPersistenceHelper.saveFailedAttempt(...)` runs in `Propagation.REQUIRES_NEW` to store a `FAILED` record with `errorDetails` (never `SUCCESS`, never fabricated numbers) and logs `AI_PREDICTION_FAILURE` in `audit_logs`.
- **Idempotency**: Duplicate retries carrying the same `X-Request-ID` after a `SUCCESS` return the previously persisted prediction without re-invoking FastAPI.
