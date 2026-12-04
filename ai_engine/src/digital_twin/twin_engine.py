"""AyuTrack / AIIA CTMS - Digital Twin Operational Engine.

Provides an operational digital twin for clinical trials and research sites:
1. Live KPI computation from operational records (recruitment velocity, visit adherence, deviation density)
2. Trial Composite Health Index (0 - 100 scoring)
3. Multi-site comparative performance ranking
4. Longitudinal milestone snapshots (Day 30, 60, 90, 120, 150, 180)
5. Operational 'What-If' scenario simulation for study rescue and optimization
"""

from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional
import numpy as np
import pandas as pd

from ai_engine.config.settings import SYNTHETIC_DATA_DIR


class DigitalTwinEngine:
    """Operational Digital Twin computing live metrics, historical trends, and simulations."""

    def __init__(self, data_dir: Path = SYNTHETIC_DATA_DIR):
        self.data_dir = data_dir
        self._trials_df: Optional[pd.DataFrame] = None
        self._trial_sites_df: Optional[pd.DataFrame] = None
        self._sites_df: Optional[pd.DataFrame] = None
        self._visits_df: Optional[pd.DataFrame] = None
        self._events_df: Optional[pd.DataFrame] = None
        self._load_datasets()

    def _load_datasets(self):
        """Load operational datasets required for Digital Twin calculations."""
        self._trials_df = pd.read_csv(self.data_dir / "trials.csv", low_memory=False)
        self._trial_sites_df = pd.read_csv(self.data_dir / "trial_sites.csv", low_memory=False)
        self._sites_df = pd.read_csv(self.data_dir / "research_sites.csv", low_memory=False)
        self._visits_df = pd.read_csv(self.data_dir / "visits.csv", low_memory=False)
        self._events_df = pd.read_csv(self.data_dir / "safety_events.csv", low_memory=False)

    def calculate_trial_health_score(
        self,
        recruitment_rate: float,
        visit_completion_rate: float,
        overdue_visit_ratio: float,
        protocol_deviations: int,
        mean_activation_delay: float
    ) -> float:
        """Compute composite Trial Health Score (0.0 to 100.0).

        Weights:
        - Recruitment Progress (35%): target attainment
        - Visit Adherence (30%): protocol visit compliance
        - Overdue Penalty (15%): operational bottlenecks
        - Protocol Compliance (10%): deviation penalty
        - Site Activation Efficiency (10%): startup delays
        """
        # Recruitment sub-score (0-100)
        rec_score = min(100.0, (recruitment_rate / 0.80) * 100.0)

        # Visit completion sub-score (0-100)
        vis_score = min(100.0, (visit_completion_rate / 0.90) * 100.0)

        # Overdue penalty (0-100, 100 = 0 overdue)
        overdue_penalty = max(0.0, 100.0 - (overdue_visit_ratio * 300.0))

        # Deviation penalty (0-100, 100 = 0 deviations)
        dev_penalty = max(0.0, 100.0 - (protocol_deviations * 4.0))

        # Activation delay score (0-100, 100 = 0 days delay)
        act_score = max(0.0, 100.0 - (mean_activation_delay * 2.0))

        composite = (
            0.35 * rec_score +
            0.30 * vis_score +
            0.15 * overdue_penalty +
            0.10 * dev_penalty +
            0.10 * act_score
        )
        return round(float(np.clip(composite, 0.0, 100.0)), 2)

    def get_trial_twin(self, trial_id: str) -> Dict[str, Any]:
        """Generate complete operational twin for a specific clinical trial."""
        trial_row = self._trials_df[self._trials_df["trial_id"] == trial_id]
        if trial_row.empty:
            raise ValueError(f"Trial ID '{trial_id}' not found in database.")

        t = trial_row.iloc[0]

        # Filter related entities
        t_sites = self._trial_sites_df[self._trial_sites_df["trial_id"] == trial_id]
        t_visits = self._visits_df[self._visits_df["trial_id"] == trial_id]
        t_events = self._events_df[self._events_df["trial_id"] == trial_id]

        total_v = int(t["total_visits"])
        overdue_v = int(t["overdue_visits"])
        overdue_ratio = (overdue_v / total_v) if total_v > 0 else 0.0

        health_score = self.calculate_trial_health_score(
            recruitment_rate=float(t["recruitment_rate"]),
            visit_completion_rate=float(t["visit_completion_rate"]),
            overdue_visit_ratio=overdue_ratio,
            protocol_deviations=int(t["protocol_deviations"]),
            mean_activation_delay=float(t["mean_site_activation_delay"])
        )

        health_tier = "Optimal" if health_score >= 80 else ("Watchlist" if health_score >= 65 else "Critical")

        # Site-level breakdown
        sites_breakdown = []
        for _, s in t_sites.iterrows():
            site_planned = int(s["planned_participants"])
            site_enrolled = int(s["enrolled_participants"])
            site_rec_rate = (site_enrolled / site_planned) if site_planned > 0 else 0.0

            sites_breakdown.append({
                "site_id": s["site_id"],
                "site_name": s["site_name"],
                "planned_participants": site_planned,
                "enrolled_participants": site_enrolled,
                "recruitment_rate": round(site_rec_rate, 4),
                "activation_delay_days": int(s["activation_delay_days"]),
                "protocol_deviations": int(s["protocol_deviations"]),
                "site_quality": float(s["site_quality"]),
                "site_performance_score": round(float(site_quality_score(site_rec_rate, s["site_quality"], s["protocol_deviations"])), 2)
            })

        # Safety Signal summary
        serious_count = int(t_events["is_serious"].sum()) if not t_events.empty else 0
        overdue_reporting = int((t_events["reporting_status"] == "Overdue Reporting").sum()) if not t_events.empty else 0

        # Milestone Historical Trajectory
        milestones = self.get_historical_snapshots(trial_id, t)

        return {
            "trial_id": trial_id,
            "trial_title": t["trial_title"],
            "phase": t["phase"],
            "therapeutic_area": t["therapeutic_area"],
            "trial_start_date": str(t["trial_start_date"]),
            "snapshot_date": str(t["snapshot_date"]),
            "summary_kpis": {
                "health_score": health_score,
                "health_tier": health_tier,
                "planned_participants": int(t["planned_participants"]),
                "enrolled_participants": int(t["enrolled_participants"]),
                "recruitment_rate": float(t["recruitment_rate"]),
                "active_sites": int(t["number_of_sites"]),
                "visit_completion_rate": float(t["visit_completion_rate"]),
                "total_visits": total_v,
                "overdue_visits": overdue_v,
                "protocol_deviations": int(t["protocol_deviations"]),
                "adverse_events_count": len(t_events),
                "serious_adverse_events": serious_count,
                "overdue_regulatory_reports": overdue_reporting,
            },
            "sites": sites_breakdown,
            "historical_snapshots": milestones,
            "generated_at": datetime.now(timezone.utc).isoformat()
        }

    def get_historical_snapshots(self, trial_id: str, trial_row: pd.Series) -> List[Dict[str, Any]]:
        """Generate milestone snapshots (Days 30, 60, 90, 120, 150, 180) tracking trial evolution."""
        total_enrolled = int(trial_row["enrolled_participants"])
        total_visits = int(trial_row["total_visits"])
        total_deviations = int(trial_row["protocol_deviations"])
        trial_start = pd.Timestamp(trial_row["trial_start_date"])

        snapshots = []
        days_milestones = [30, 60, 90, 120, 150, 180]

        for day in days_milestones:
            progress_ratio = day / 180.0
            # S-curve enrollment growth model
            growth_factor = 1.0 / (1.0 + np.exp(-6.0 * (progress_ratio - 0.45)))
            enrolled_at_day = int(round(total_enrolled * growth_factor))
            visits_at_day = int(round(total_visits * progress_ratio))
            overdue_at_day = int(round(int(trial_row["overdue_visits"]) * (progress_ratio ** 1.3)))
            deviations_at_day = int(round(total_deviations * progress_ratio))
            safety_count = int(round(int(trial_row["adverse_events"]) * progress_ratio))

            rec_rate = enrolled_at_day / max(1, int(trial_row["planned_participants"]))
            vis_comp_rate = 1.0 - (overdue_at_day / max(1, visits_at_day)) if visits_at_day > 0 else 1.0

            h_score = self.calculate_trial_health_score(
                recruitment_rate=rec_rate,
                visit_completion_rate=vis_comp_rate,
                overdue_visit_ratio=(overdue_at_day / max(1, visits_at_day)),
                protocol_deviations=deviations_at_day,
                mean_activation_delay=float(trial_row["mean_site_activation_delay"])
            )

            snapshots.append({
                "milestone_day": day,
                "milestone_date": str((trial_start + pd.Timedelta(days=day)).date()),
                "enrolled_participants": enrolled_at_day,
                "cumulative_visits": visits_at_day,
                "overdue_visits": overdue_at_day,
                "protocol_deviations": deviations_at_day,
                "safety_events": safety_count,
                "trial_health_score": h_score
            })

        return snapshots

    def simulate_what_if_scenario(
        self,
        trial_id: str,
        recruitment_boost_pct: float = 0.0,
        overdue_reduction_pct: float = 0.0,
        add_tier1_sites: int = 0
    ) -> Dict[str, Any]:
        """Perform 'What-If' Operational Simulation for clinical trial rescue.

        Args:
            trial_id: Clinical trial ID.
            recruitment_boost_pct: Expected % increase in patient enrollment (e.g. +20.0).
            overdue_reduction_pct: Expected % decrease in overdue monitoring visits (e.g. -40.0).
            add_tier1_sites: Number of high-performing Tier-1 sites added.

        Returns:
            Comparison between Baseline and Simulated KPIs.
        """
        baseline_twin = self.get_trial_twin(trial_id)
        base_kpis = baseline_twin["summary_kpis"]

        # Apply simulation modifications
        sim_enrolled = int(round(base_kpis["enrolled_participants"] * (1.0 + recruitment_boost_pct / 100.0)))
        if add_tier1_sites > 0:
            sim_enrolled += (add_tier1_sites * 35)

        sim_planned = base_kpis["planned_participants"] + (add_tier1_sites * 40)
        sim_rec_rate = min(1.0, sim_enrolled / max(1, sim_planned))

        sim_overdue = max(0, int(round(base_kpis["overdue_visits"] * (1.0 - overdue_reduction_pct / 100.0))))
        sim_total_v = base_kpis["total_visits"]
        sim_comp_rate = (sim_total_v - sim_overdue) / sim_total_v if sim_total_v > 0 else 1.0
        overdue_ratio = (sim_overdue / sim_total_v) if sim_total_v > 0 else 0.0

        # Preserve actual trial mean_site_activation_delay when no new Tier-1 sites are added
        trial_row = self._trials_df[self._trials_df["trial_id"] == trial_id].iloc[0]
        base_delay = float(trial_row["mean_site_activation_delay"])
        base_sites = max(1, int(base_kpis["active_sites"]))
        if add_tier1_sites > 0:
            sim_activation_delay = ((base_delay * base_sites) + (12.0 * add_tier1_sites)) / (base_sites + add_tier1_sites)
        else:
            sim_activation_delay = base_delay

        sim_health = self.calculate_trial_health_score(
            recruitment_rate=sim_rec_rate,
            visit_completion_rate=sim_comp_rate,
            overdue_visit_ratio=overdue_ratio,
            protocol_deviations=base_kpis["protocol_deviations"],
            mean_activation_delay=sim_activation_delay
        )

        return {
            "trial_id": trial_id,
            "scenario": {
                "recruitment_boost_pct": recruitment_boost_pct,
                "overdue_reduction_pct": overdue_reduction_pct,
                "added_tier1_sites": add_tier1_sites
            },
            "baseline": {
                "health_score": base_kpis["health_score"],
                "health_tier": base_kpis["health_tier"],
                "enrolled_participants": base_kpis["enrolled_participants"],
                "recruitment_rate": base_kpis["recruitment_rate"],
                "overdue_visits": base_kpis["overdue_visits"]
            },
            "simulated": {
                "health_score": sim_health,
                "health_tier": "Optimal" if sim_health >= 80 else ("Watchlist" if sim_health >= 65 else "Critical"),
                "enrolled_participants": sim_enrolled,
                "recruitment_rate": round(sim_rec_rate, 4),
                "overdue_visits": sim_overdue,
                "health_score_delta": round(sim_health - base_kpis["health_score"], 2)
            }
        }


def site_quality_score(rec_rate: float, quality: float, deviations: int) -> float:
    """Compute site performance index (0-100)."""
    score = (0.50 * (rec_rate * 100) + 0.35 * (quality * 100) - 0.15 * (deviations * 5))
    return float(np.clip(score, 0.0, 100.0))
