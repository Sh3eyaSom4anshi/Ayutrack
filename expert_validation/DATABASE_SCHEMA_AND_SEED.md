# AyuTrack / AIIA CTMS — Database Schema & Seed Data Guide

## 1. Dual-Engine Architecture Overview

To balance **enterprise scalability** with **immediate, zero-dependency demonstration readiness**, AyuTrack implements a **Dual-Engine Database Layer**:

```
┌────────────────────────────────────────────────────────┐
│                   AyuTrack Backend                     │
└──────────────────────────┬─────────────────────────────┘
                           │
             ┌─────────────┴─────────────┐
             ▼                           ▼
    [Primary Production]        [Local Demo Fallback]
          MySQL 8.0+                   SQLite
    (Multi-user, 21 CFR Part 11)   (Self-contained, Instant)
```

1. **Production Engine (MySQL 8.0+)**: Configured via `.env` (`AYUTRACK_DB_HOST`, `AYUTRACK_DB_USER`, `AYUTRACK_DB_PASSWORD`, `AYUTRACK_DB_NAME`). Provides ACID transactions, role-based security, and multi-user concurrent access.
2. **Local Fallback Engine (SQLite)**: Automatically activates if MySQL is offline or not yet provisioned. The local database file resides at `ai_engine/data/ayutrack_local.db`, ensuring that presentations and offline demonstrations never fail due to missing database daemons.

---

## 2. CTMS Relational Entity Map

The database defines 13 specialized clinical trial management tables:

| Table Name | Description | Key Relationships |
|---|---|---|
| `app_users` | Role-based clinical trial users (PI, CRC, Safety Lead, Auditor) | Optional link to `research_sites(site_id)` |
| `research_sites` | Persistent clinical research institutions & hospitals | Referenced by `trial_sites`, `participants`, `visits` |
| `clinical_trials` | Master study protocol details and high-level KPIs | Parent of `trial_sites`, `participants`, `digital_twin_snapshots` |
| `trial_sites` | Many-to-many link connecting trials to persistent hospitals | Bridge between `clinical_trials` and `research_sites` |
| `participants` | Subject demographics, status, and baseline risk factors | Child of `clinical_trials` and `research_sites` |
| `visits` | Protocol monitoring visit records and adherence status | Child of `participants`, `clinical_trials`, `research_sites` |
| `protocol_deviations` | Protocol non-compliance logs, severity, and resolution | Linked to `clinical_trials` and `research_sites` |
| `adverse_events` | Adverse safety events and regulatory deadline tracking | Child of `participants`, `clinical_trials`, `research_sites` |
| `compliance_tasks` | Clinical Research Associate (CRA) monitoring action items | Linked to `clinical_trials` and `research_sites` |
| `ai_predictions` | Audit log of all model inferences, risk scores, and XAI outputs | Log table for ML auditability |
| `digital_twin_snapshots` | Milestone snapshots (Day 30, 60, ..., 180) of study health | Child of `clinical_trials` |
| `federated_experiments` | Multi-site federated learning run metadata and global metrics | Master experiment table |
| `federated_client_metrics` | Round-by-round local client training loss and accuracy | Child of `federated_experiments` and `research_sites` |
| `audit_logs` | Immutable audit trail for 21 CFR Part 11 compliance | System-wide audit table |

---

## 3. CSV-to-Database Mapping

The operational database directly maps to the synthetic CSV datasets:

| CSV Source File | Target SQL Table | Primary Key | Notes |
|---|---|---|---|
| `trials.csv` | `clinical_trials` | `trial_id` | Full study metrics & target labels |
| `research_sites.csv` | `research_sites` | `site_id` | Persistent hospital network |
| `trial_sites.csv` | `trial_sites` | `trial_site_id` | Site-study allocation parameters |
| `participants.csv` | `participants` | `participant_id` | Demographics and status |
| `visits.csv` | `visits` | `visit_id` | Longitudinal visit logs |
| `safety_events.csv` | `adverse_events` | `event_id` | AEs, SAEs, reporting deadlines |
| `patient_risk.csv` | ML Feature Store | `participant_id` | Pre-computed ML features for SAE task |

---

## 4. Execution Commands

### Running Migrations and Seeding
To initialize the schema and populate baseline seed records:
```powershell
$env:PYTHONPATH="."
python ai_engine/src/database/db_service.py
```

### Importing Full Synthetic Datasets into Database
To bulk import all CSV records into the active database engine:
```python
from ai_engine.src.database.db_service import get_db_service

db = get_db_service(force_sqlite=True)
db.run_migrations()
db.import_csv_to_database(limit_rows=10000)
```
