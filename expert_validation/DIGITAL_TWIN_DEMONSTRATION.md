# AyuTrack / AIIA CTMS — Operational Digital Twin Demonstration

## 1. Implementation (`ai_engine/src/digital_twin/twin_engine.py`)
The `DigitalTwinEngine` computes operational trial and site metrics dynamically from `trials.csv`, `trial_sites.csv`, `research_sites.csv`, `visits.csv`, and `safety_events.csv` (no hardcoded dashboard numbers).

### Composite Trial Health Score (`calculate_trial_health_score`)
Weighted 0–100 operational index:
- **35% Recruitment Sub-score**: $\min(100, (\text{recruitment\_rate} / 0.80) \times 100)$
- **30% Visit Completion Sub-score**: $\min(100, (\text{visit\_completion\_rate} / 0.90) \times 100)$
- **15% Overdue Visit Penalty**: $\max(0, 100 - \text{overdue\_visit\_ratio} \times 300)$
- **10% Protocol Deviation Penalty**: $\max(0, 100 - \text{protocol\_deviations} \times 4)$
- **10% Site Activation Delay Sub-score**: $\max(0, 100 - \text{mean\_activation\_delay} \times 2)$

Health Tiers: `Optimal` ($\ge 80$), `Watchlist` ($65\text{--}<80$), `Critical` ($< 65$).

---

## 2. Live Demonstration Output (`TRIAL_0001` Observed Run)
- **Study**: `TRIAL_0001` — *Standardized Herbal Extract for Chronic Bronchitis* (Phase III, Respiratory Health)
- **Baseline KPIs**:
  - Planned Participants: `277` | Enrolled: `204` (`73.65%`)
  - Monitoring Visits: `470` Total | `64` Overdue (`86.38%` completion)
  - Protocol Deviations: `8`
  - **Live Composite Health Score**: **`80.72 / 100.0` (`Optimal`)**
- **Milestone Trajectory (`get_historical_snapshots`)**:
  - Day 30: `60.23` -> Day 60: `64.27` -> Day 90: `70.58` -> Day 120: `76.13` -> Day 150: `78.80` -> Day 180: `79.62`
- **What-If Rescue Simulation (`simulate_what_if_scenario`)**:
  - Scenario: `+15%` recruitment boost, `-35%` overdue visits, `+1` Tier-1 site
  - Simulated Health Score rises from `80.72` to **`90.38`** (**`+9.66` points**).

*Note*: Milestone curves in `get_historical_snapshots` are reconstructed via a documented S-curve interpolation across Day 30–180 because historical daily snapshots are not separately stored in CSV.
