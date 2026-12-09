"""Live End-to-End Integration Test: Spring Boot Jar <-> FastAPI AI Service <-> Preserved AI Models.

Starts both real backend services as subprocesses on isolated test ports, runs the complete
Phase 11.4 clinical + AI + failure-handling workflow over HTTP, and cleans up both processes.
"""

import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import time
import httpx

REPO_ROOT = Path(__file__).resolve().parents[1]
JAR_PATH = REPO_ROOT / "backend" / "spring-boot" / "target" / "ayutrack-ctms-backend-1.0.0.jar"

AI_PORT = 18001
SB_PORT = 18081
INTERNAL_TOKEN = "e2e-internal-service-token-12345"


def wait_for_http(url: str, timeout_s: int = 45) -> None:
    deadline = time.time() + timeout_s
    while time.time() < deadline:
        try:
            r = httpx.get(url, timeout=2.0)
            if r.status_code == 200:
                return
        except Exception:
            pass
        time.sleep(0.5)
    raise TimeoutError(f"Service did not become healthy at {url} within {timeout_s}s")


def resolve_maven_cmd() -> str:
    for candidate in ("mvn.cmd", "mvn"):
        found = shutil.which(candidate)
        if found:
            return found
    wrapper = REPO_ROOT / "backend" / "spring-boot" / ("mvnw.cmd" if os.name == "nt" else "mvnw")
    if wrapper.exists():
        return str(wrapper)
    raise FileNotFoundError("Neither 'mvn' on PATH nor Maven Wrapper in backend/spring-boot was found.")


def main() -> int:
    if not JAR_PATH.exists():
        raise FileNotFoundError(f"Packaged Spring Boot jar not found: {JAR_PATH}")

    ai_env = os.environ.copy()
    ai_env["PYTHONPATH"] = str(REPO_ROOT)
    ai_env["AI_SERVICE_HOST"] = "127.0.0.1"
    ai_env["AI_SERVICE_PORT"] = str(AI_PORT)
    ai_env["AI_INTERNAL_SERVICE_TOKEN"] = INTERNAL_TOKEN

    sb_env = os.environ.copy()
    sb_env["SPRING_PROFILES_ACTIVE"] = "test"
    sb_env["SPRING_PORT"] = str(SB_PORT)
    sb_env["SERVER_PORT"] = str(SB_PORT)
    sb_env["AI_SERVICE_BASE_URL"] = f"http://127.0.0.1:{AI_PORT}"
    sb_env["AI_INTERNAL_SERVICE_TOKEN"] = INTERNAL_TOKEN
    sb_env["AYUTRACK_BOOTSTRAP_ADMIN_ENABLED"] = "true"
    sb_env["AYUTRACK_BOOTSTRAP_ADMIN_USERNAME"] = "e2e_admin"
    sb_env["AYUTRACK_BOOTSTRAP_ADMIN_EMAIL"] = "e2e_admin@ayutrack.test"
    sb_env["AYUTRACK_BOOTSTRAP_ADMIN_PASSWORD"] = "E2eAdminPass123!"
    sb_env["AYUTRACK_SEED_SYNTHETIC_ON_EMPTY"] = "false"

    ai_proc = None
    sb_proc = None
    sb_log_path = Path(tempfile.gettempdir()) / "ayutrack_e2e_springboot.log"
    sb_log_file = open(sb_log_path, "w", encoding="utf-8")
    try:
        print(f"[E2E] Starting FastAPI AI service on 127.0.0.1:{AI_PORT}...")
        ai_proc = subprocess.Popen(
            [sys.executable, str(REPO_ROOT / "ai_service" / "run.py")],
            cwd=str(REPO_ROOT),
            env=ai_env,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
        )
        wait_for_http(f"http://127.0.0.1:{AI_PORT}/ready", timeout_s=45)
        print("[E2E] FastAPI /ready == 200 OK")

        print(f"[E2E] Starting Spring Boot (test profile) on 127.0.0.1:{SB_PORT}...")
        maven_cmd = resolve_maven_cmd()
        sb_proc = subprocess.Popen(
            [
                maven_cmd,
                "-f",
                str(REPO_ROOT / "backend" / "spring-boot" / "pom.xml"),
                "spring-boot:run",
                "-Dspring-boot.run.useTestClasspath=true",
            ],
            cwd=str(REPO_ROOT),
            env=sb_env,
            stdout=sb_log_file,
            stderr=subprocess.STDOUT,
        )
        try:
            wait_for_http(f"http://127.0.0.1:{SB_PORT}/actuator/health", timeout_s=90)
        except TimeoutError:
            sb_log_file.flush()
            print("[E2E] Spring Boot log:\n", sb_log_path.read_text(encoding="utf-8", errors="replace"))
            raise
        print("[E2E] Spring Boot /actuator/health == 200 OK")

        base = f"http://127.0.0.1:{SB_PORT}"
        with httpx.Client(base_url=base, timeout=30.0) as client:
            # 1. Login as bootstrapped ADMIN (retry briefly in case CommandLineRunner is still finishing)
            login = None
            deadline = time.time() + 15
            while time.time() < deadline:
                login = client.post("/api/auth/login", json={"username": "e2e_admin", "password": "E2eAdminPass123!"})
                if login.status_code == 200:
                    break
                time.sleep(0.5)
            assert login is not None and login.status_code == 200, login.text if login is not None else "No login response"
            token = login.json()["data"]["accessToken"]
            headers = {"Authorization": f"Bearer {token}", "X-Request-ID": "e2e-flow-001"}

            # 2. Create Trial
            t_res = client.post(
                "/api/trials",
                headers=headers,
                json={
                    "trialCode": "TRIAL_0001",
                    "trialTitle": "E2E Ashwagandha Safety Trial",
                    "phase": "Phase III",
                    "protocolNumber": "PROTO-E2E-001",
                    "sponsor": "AIIA",
                    "startDate": "2026-01-17",
                    "plannedParticipants": 200,
                    "enrolledParticipants": 140,
                    "numberOfSites": 5,
                    "meanSiteActivationDelay": 18.5,
                    "protocolDeviations": 6,
                    "totalVisits": 400,
                    "completedVisits": 350,
                    "overdueVisits": 25,
                    "status": "RECRUITING",
                },
            )
            assert t_res.status_code == 201, t_res.text
            trial_id = t_res.json()["data"]["id"]

            # 3. Create Site & link to Trial
            s_res = client.post(
                "/api/sites",
                headers=headers,
                json={"siteCode": "SITE_001", "siteName": "AIIA New Delhi", "city": "New Delhi"},
            )
            assert s_res.status_code == 201, s_res.text
            site_id = s_res.json()["data"]["id"]
            assert client.post(f"/api/trials/{trial_id}/sites/{site_id}", headers=headers).status_code == 201

            # 4. Create Investigational Product & Treatment Arm
            pr_res = client.post(
                "/api/products",
                headers=headers,
                json={
                    "productCode": "PROD_E2E_01",
                    "productName": "AYU-SYNTH-RESP-02",
                    "formulationType": "Vati",
                    "productType": "Herbo_Mineral",
                    "productCategory": "Herbo_Mineral",
                },
            )
            assert pr_res.status_code == 201, pr_res.text
            product_id = pr_res.json()["data"]["id"]

            arm_res = client.post(
                f"/api/trials/{trial_id}/treatment-arms",
                headers=headers,
                json={
                    "armCode": "ARM_E2E_01",
                    "armName": "Investigational Arm",
                    "interventionType": "Investigational_Product",
                    "productId": product_id,
                    "plannedDose": 500.0,
                    "doseUnit": "mg",
                    "administrationRoute": "Oral",
                    "frequency": "BID",
                    "plannedDurationDays": 90,
                },
            )
            assert arm_res.status_code == 201, arm_res.text
            arm_id = arm_res.json()["data"]["id"]

            # 5. Enroll Participant & record Exposure + Visit
            p_res = client.post(
                "/api/participants",
                headers=headers,
                json={
                    "participantCode": "E2E_P001",
                    "trialId": trial_id,
                    "siteId": site_id,
                    "enrollmentDate": "2026-02-01",
                    "age": 42,
                    "medicalHistoryScore": 4,
                    "currentMedicationRisk": 1,
                },
            )
            assert p_res.status_code == 201, p_res.text
            participant_id = p_res.json()["data"]["id"]

            exp_res = client.post(
                "/api/treatment-exposures",
                headers=headers,
                json={
                    "exposureCode": "EXP_E2E_01",
                    "participantId": participant_id,
                    "productId": product_id,
                    "treatmentArmId": arm_id,
                    "dose": 500.0,
                    "doseUnit": "mg",
                    "route": "Oral",
                    "frequency": "BID",
                    "startDate": "2026-02-05",
                },
            )
            assert exp_res.status_code == 201, exp_res.text

            vis_res = client.post(
                "/api/visits",
                headers=headers,
                json={
                    "visitCode": "VIS_E2E_01",
                    "participantId": participant_id,
                    "visitNumber": 1,
                    "scheduledDate": "2026-03-01",
                    "actualDate": "2026-03-01",
                    "visitStatus": "COMPLETED",
                },
            )
            assert vis_res.status_code == 201, vis_res.text

            # 6. Execute REAL SAE Risk v3 Prediction via Spring Boot -> FastAPI -> safety_signal_v3_model.pkl + SHAP
            sae_res = client.post(
                "/api/predictions/sae-risk",
                headers={**headers, "X-Request-ID": "e2e-sae-001"},
                json={"participantId": participant_id, "predictionDate": "2026-03-15", "includeExplanation": True},
            )
            assert sae_res.status_code == 200, sae_res.text
            sae_data = sae_res.json()["data"]
            assert sae_data["predictionStatus"] == "SUCCESS"
            assert sae_data["modelName"] == "safety_signal_v3"
            assert sae_data["riskCategory"] in ("Low", "Medium", "High")
            assert len(sae_data["explanation"]) == 5
            assert len(sae_data["featureContributions"]) == 5
            print(f"[E2E] REAL SAE v3 Prediction: score={sae_data['riskScore']} category={sae_data['riskCategory']}")

            # 7. Trial Delay + Recruitment Shortfall + Digital Twin + Federated Learning
            td_res = client.post(
                "/api/predictions/trial-delay",
                headers={**headers, "X-Request-ID": "e2e-td-001"},
                json={"trialId": trial_id},
            )
            assert td_res.status_code == 200, td_res.text

            rec_res = client.post(
                "/api/predictions/recruitment-shortfall",
                headers={**headers, "X-Request-ID": "e2e-rec-001"},
                json={"trialId": trial_id},
            )
            assert rec_res.status_code == 200, rec_res.text

            twin_res = client.get(f"/api/ai/digital-twin/trials/{trial_id}", headers=headers)
            assert twin_res.status_code == 200, twin_res.text
            print(f"[E2E] Live Digital Twin Health Score: {twin_res.json()['data']['data']['summary_kpis']['health_score']}")

            fed_res = client.get("/api/ai/federated-learning/results", headers=headers)
            assert fed_res.status_code == 200, fed_res.text

            ai_health = client.get("/api/ai/health", headers=headers)
            assert ai_health.status_code == 200, ai_health.text
            assert ai_health.json()["data"]["status"] == "UP"

            ai_ready = client.get("/api/ai/readiness", headers=headers)
            assert ai_ready.status_code == 200, ai_ready.text
            assert ai_ready.json()["data"]["ready"] is True

            syn_trials = client.get("/api/predictions/synthetic-trials", headers=headers)
            assert syn_trials.status_code == 200, syn_trials.text
            assert syn_trials.json()["data"]["total"] >= 1

            syn_delay = client.post("/api/predictions/synthetic-trials/TRIAL_0001/trial-delay/predict", headers=headers)
            assert syn_delay.status_code == 200, syn_delay.text
            assert syn_delay.json()["data"]["model_name"] == "trial_delay"

            syn_pats = client.get("/api/predictions/synthetic-patients?limit=5", headers=headers)
            assert syn_pats.status_code == 200, syn_pats.text
            assert syn_pats.json()["data"]["returned"] == 5

            # 8. Verify Prediction History persisted in DB
            hist_res = client.get(f"/api/participants/{participant_id}/predictions", headers=headers)
            assert hist_res.status_code == 200, hist_res.text
            assert hist_res.json()["data"]["totalElements"] == 1

            # 9. Failure test: Stop FastAPI and verify graceful 503 + FAILED persistence + CTMS still works
            print("[E2E] Stopping FastAPI AI service to verify graceful failure handling...")
            ai_proc.terminate()
            ai_proc.wait(timeout=10)
            ai_proc = None

            fail_res = client.post(
                "/api/predictions/sae-risk",
                headers={**headers, "X-Request-ID": "e2e-sae-fail-001"},
                json={"participantId": participant_id, "predictionDate": "2026-03-16"},
            )
            assert fail_res.status_code == 503, fail_res.text
            assert fail_res.json()["errorCode"] == "AI_SERVICE_UNAVAILABLE"

            # Verify FAILED row stored, not SUCCESS
            all_hist = client.get(f"/api/participants/{participant_id}/predictions", headers=headers).json()["data"]["items"]
            statuses = [item["predictionStatus"] for item in all_hist]
            assert "SUCCESS" in statuses and "FAILED" in statuses, statuses

            # Verify CTMS endpoints keep working while AI service is down
            assert client.get(f"/api/trials/{trial_id}", headers=headers).status_code == 200
            print("[E2E] Failure handling & CTMS resilience verified!")

        print("[E2E] ALL END-TO-END INTEGRATION CHECKS PASSED!")
        return 0
    except Exception:
        sb_log_file.flush()
        if sb_log_path.exists():
            lines = sb_log_path.read_text(encoding="utf-8", errors="replace").splitlines()
            print("[E2E] Spring Boot log (last 60 lines):\n" + "\n".join(lines[-60:]))
        raise
    finally:
        if sb_proc is not None and sb_proc.poll() is None:
            subprocess.run(["taskkill", "/F", "/T", "/PID", str(sb_proc.pid)], capture_output=True)
            try:
                sb_proc.wait(timeout=5)
            except Exception:
                pass
        sb_log_file.close()
        try:
            if sb_log_path.exists():
                sb_log_path.unlink(missing_ok=True)
        except OSError:
            pass
        if ai_proc is not None and ai_proc.poll() is None:
            subprocess.run(["taskkill", "/F", "/T", "/PID", str(ai_proc.pid)], capture_output=True)
            try:
                ai_proc.wait(timeout=5)
            except Exception:
                pass


if __name__ == "__main__":
    raise SystemExit(main())
