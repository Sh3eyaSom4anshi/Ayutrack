import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Building2,
  ClipboardCheck,
  HeartPulse,
  Play,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import StatCard from "../../components/common/StatCard";
import StatusBadge from "../../components/common/StatusBadge";
import LineChart from "../../components/charts/LineChart";
import BarChart from "../../components/charts/BarChart";
import { aiService } from "../../services/aiService";
import { extractApiErrorMessage } from "../../utils/validators";
import "./DigitalTwin.css";

export default function DigitalTwin() {
  const [sourceMode, setSourceMode] = useState("synthetic");
  const [syntheticTrials, setSyntheticTrials] = useState([]);
  const [liveTrials, setLiveTrials] = useState([]);
  const [selectedTrialId, setSelectedTrialId] = useState("TRIAL_0001");

  const [scenario, setScenario] = useState({
    recruitmentBoostPct: 20,
    overdueReductionPct: 35,
    addTier1Sites: 2,
  });

  const [twin, setTwin] = useState(null);
  const [simulation, setSimulation] = useState(null);
  const [loadingTrials, setLoadingTrials] = useState(true);
  const [loadingTwin, setLoadingTwin] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadOptions() {
      setLoadingTrials(true);
      const [synRes, liveRes] = await Promise.all([
        aiService.getSyntheticTrials().catch(() => ({ items: [] })),
        aiService.getTrials().catch(() => ({ items: [] })),
      ]);
      if (!active) return;
      const syn = synRes?.items || [];
      const live = liveRes?.items || [];
      setSyntheticTrials(syn);
      setLiveTrials(live);
      if (syn.length > 0) {
        const firstId = syn[0].trial_id;
        setSelectedTrialId(firstId);
        // Auto-load initial twin so the workspace immediately displays real data
        setLoadingTwin(true);
        aiService
          .getDigitalTwin(firstId)
          .then((res) => active && setTwin(res))
          .catch(() => {})
          .finally(() => active && setLoadingTwin(false));
      } else if (live.length > 0) {
        setSourceMode("live");
        setSelectedTrialId(String(live[0].id));
      }
      setLoadingTrials(false);
    }
    loadOptions();
    return () => {
      active = false;
    };
  }, []);

  const handleModeChange = (mode) => {
    setSourceMode(mode);
    setTwin(null);
    setSimulation(null);
    setError("");
    if (mode === "synthetic") {
      setSelectedTrialId(syntheticTrials[0]?.trial_id || "");
    } else {
      setSelectedTrialId(liveTrials[0] ? String(liveTrials[0].id) : "");
    }
  };

  const loadTwin = async () => {
    if (!selectedTrialId) return;
    setLoadingTwin(true);
    setError("");
    setSimulation(null);
    try {
      const response =
        sourceMode === "synthetic"
          ? await aiService.getDigitalTwin(selectedTrialId)
          : await aiService.getLiveDigitalTwin(selectedTrialId);
      setTwin(response);
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setLoadingTwin(false);
    }
  };

  const runSimulation = async () => {
    if (!selectedTrialId || sourceMode !== "synthetic") return;
    setSimulating(true);
    setError("");
    try {
      const response = await aiService.simulateDigitalTwin({
        trialCode: selectedTrialId,
        recruitmentBoostPct: scenario.recruitmentBoostPct,
        overdueReductionPct: scenario.overdueReductionPct,
        addTier1Sites: scenario.addTier1Sites,
      });
      setSimulation(response);
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setSimulating(false);
    }
  };

  const twinData = twin?.data || null;
  const kpis = twinData?.summary_kpis || null;

  const trajectoryData = useMemo(() => {
    const snaps = twinData?.historical_snapshots || [];
    return snaps.map((s) => ({
      label: `Day ${s.milestone_day}`,
      enrolled: s.enrolled_participants,
      health: s.trial_health_score,
    }));
  }, [twinData]);

  const comparisonChartData = useMemo(() => {
    if (!simulation) return [];
    return [
      {
        label: "Health Score",
        baseline: simulation.baseline.health_score,
        simulated: simulation.simulated.health_score,
      },
      {
        label: "Recruitment %",
        baseline: Number((simulation.baseline.recruitment_rate * 100).toFixed(1)),
        simulated: Number((simulation.simulated.recruitment_rate * 100).toFixed(1)),
      },
      {
        label: "Overdue Visits",
        baseline: simulation.baseline.overdue_visits,
        simulated: simulation.simulated.overdue_visits,
      },
    ];
  }, [simulation]);

  return (
    <div className="twin-page">
      <PageHeader
        kicker="AI INTELLIGENCE / DIGITAL TWIN"
        title="Operational Digital Twin"
        subtitle="Real-time study health telemetry, longitudinal milestone curves, and what-if rescue simulations."
        actions={
          kpis && <StatusBadge status={kpis.health_tier} label={`Health Tier: ${kpis.health_tier}`} dot />
        }
      />

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Study Twin Selector</h2>
            <p className="card-subtitle">
              Inspect a synthetic trial twin (with site breakdown &amp; milestones) or live MySQL CTMS study
            </p>
          </div>
        </div>
        <div className="card-body twin-selector-row">
          <div className="form-field">
            <label className="form-label">Twin Source</label>
            <select
              className="form-select"
              value={sourceMode}
              onChange={(e) => handleModeChange(e.target.value)}
            >
              <option value="synthetic">
                Synthetic Operational Twin ({syntheticTrials.length} trials)
              </option>
              <option value="live">
                Live CTMS MySQL Twin ({liveTrials.length} trials)
              </option>
            </select>
          </div>

          <div className="form-field">
            <label className="form-label">Clinical Trial</label>
            <select
              className="form-select"
              value={selectedTrialId}
              onChange={(e) => setSelectedTrialId(e.target.value)}
              disabled={loadingTrials}
            >
              {sourceMode === "synthetic"
                ? syntheticTrials.map((t) => (
                    <option key={t.trial_id} value={t.trial_id}>
                      {t.trial_id} — {t.trial_title} ({t.phase})
                    </option>
                  ))
                : liveTrials.map((t) => (
                    <option key={t.id} value={String(t.id)}>
                      {t.trialCode} — {t.trialTitle} ({t.phase})
                    </option>
                  ))}
              {((sourceMode === "synthetic" && syntheticTrials.length === 0) ||
                (sourceMode === "live" && liveTrials.length === 0)) && (
                <option value="">No trials available</option>
              )}
            </select>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={loadTwin}
            disabled={loadingTwin || !selectedTrialId}
          >
            <RefreshCw size={14} />
            <span>{loadingTwin ? "Loading Twin..." : "Load Digital Twin"}</span>
          </button>
        </div>
      </section>

      {error && <div className="twin-error">{error}</div>}

      {kpis && (
        <>
          <div className="twin-overview-banner">
            <div>
              <span className="mono twin-code">{twinData.trial_id || twinData.trial_code}</span>
              <h3>{twinData.trial_title}</h3>
              <p>
                {twinData.phase || "Live Study"}
                {twinData.therapeutic_area ? ` • ${twinData.therapeutic_area}` : ""} &bull; Source:{" "}
                <code>{twin.source}</code>
              </p>
            </div>
            <StatusBadge status={kpis.health_tier} dot />
          </div>

          <div className="twin-kpi-grid">
            <StatCard
              label="Trial Health Score"
              value={`${kpis.health_score}`}
              caption={`Tier: ${kpis.health_tier}`}
              tone={kpis.health_score >= 75 ? "teal" : "amber"}
              accent="blue"
              icon={HeartPulse}
            />
            <StatCard
              label="Recruitment Rate"
              value={`${(kpis.recruitment_rate * 100).toFixed(1)}%`}
              caption={`${kpis.enrolled_participants} / ${kpis.planned_participants} enrolled`}
              tone="teal"
              accent="teal"
              icon={Users}
            />
            <StatCard
              label="Visit Completion"
              value={`${(kpis.visit_completion_rate * 100).toFixed(1)}%`}
              caption={`${kpis.total_visits} total visits`}
              tone="teal"
              accent="blue"
              icon={ClipboardCheck}
            />
            <StatCard
              label="Overdue Visits"
              value={kpis.overdue_visits}
              caption={`${kpis.protocol_deviations} protocol deviations`}
              tone={kpis.overdue_visits > 50 ? "amber" : "neutral"}
              accent="amber"
              icon={Activity}
            />
            <StatCard
              label="Active Sites"
              value={kpis.active_sites}
              caption="Participating research centers"
              tone="neutral"
              accent="teal"
              icon={Building2}
            />
            <StatCard
              label="Safety Events"
              value={kpis.adverse_events_count}
              caption={`${kpis.serious_adverse_events} serious AEs`}
              tone={kpis.serious_adverse_events > 0 ? "danger" : "neutral"}
              accent="danger"
              icon={ShieldAlert}
            />
          </div>
        </>
      )}

      <div className="twin-workspace-grid">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">What-If Rescue Simulator</h2>
              <p className="card-subtitle">
                Adjust operational levers and compare baseline vs simulated outcomes
              </p>
            </div>
            <SlidersHorizontal size={16} style={{ color: "var(--text-muted)" }} />
          </div>

          <div className="card-body twin-sim-body">
            <div className="twin-slider-group">
              <div className="twin-slider-head">
                <label htmlFor="twin-boost">Recruitment Boost</label>
                <strong className="tabular">{scenario.recruitmentBoostPct}%</strong>
              </div>
              <input
                id="twin-boost"
                type="range"
                min="-50"
                max="200"
                value={scenario.recruitmentBoostPct}
                onChange={(e) =>
                  setScenario((prev) => ({
                    ...prev,
                    recruitmentBoostPct: Number(e.target.value),
                  }))
                }
              />
            </div>

            <div className="twin-slider-group">
              <div className="twin-slider-head">
                <label htmlFor="twin-overdue">Overdue Visit Reduction</label>
                <strong className="tabular">{scenario.overdueReductionPct}%</strong>
              </div>
              <input
                id="twin-overdue"
                type="range"
                min="0"
                max="100"
                value={scenario.overdueReductionPct}
                onChange={(e) =>
                  setScenario((prev) => ({
                    ...prev,
                    overdueReductionPct: Number(e.target.value),
                  }))
                }
              />
            </div>

            <div className="twin-slider-group">
              <div className="twin-slider-head">
                <label htmlFor="twin-sites">Additional Tier-1 Sites</label>
                <strong className="tabular">+{scenario.addTier1Sites} sites</strong>
              </div>
              <input
                id="twin-sites"
                type="range"
                min="0"
                max="10"
                value={scenario.addTier1Sites}
                onChange={(e) =>
                  setScenario((prev) => ({
                    ...prev,
                    addTier1Sites: Number(e.target.value),
                  }))
                }
              />
            </div>

            <button
              type="button"
              className="btn btn-teal twin-sim-btn"
              onClick={runSimulation}
              disabled={simulating || !selectedTrialId || sourceMode !== "synthetic"}
            >
              <Play size={14} />
              <span>
                {simulating
                  ? "Simulating Scenario..."
                  : sourceMode !== "synthetic"
                    ? "Switch to Synthetic Twin to Simulate"
                    : "Run What-If Simulation"}
              </span>
            </button>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                {simulation ? "Baseline vs Simulated Comparison" : "180-Day Longitudinal Trajectory"}
              </h2>
              <p className="card-subtitle">
                {simulation
                  ? `Scenario impact for ${simulation.trial_id}`
                  : "Enrollment S-curve and composite health score across trial milestones"}
              </p>
            </div>
          </div>
          <div className="card-body">
            {simulation ? (
              <div className="twin-sim-results">
                <div className="twin-delta-cards">
                  <div className="twin-delta-card">
                    <span>Baseline Health</span>
                    <strong className="tabular">{simulation.baseline.health_score}</strong>
                    <StatusBadge status={simulation.baseline.health_tier} />
                  </div>
                  <div className="twin-delta-card highlight">
                    <span>Simulated Health</span>
                    <strong className="tabular">{simulation.simulated.health_score}</strong>
                    <StatusBadge
                      status={simulation.simulated.health_tier}
                      label={`${simulation.simulated.health_tier} (${
                        simulation.simulated.health_score_delta >= 0 ? "+" : ""
                      }${simulation.simulated.health_score_delta})`}
                    />
                  </div>
                  <div className="twin-delta-card">
                    <span>Enrolled</span>
                    <strong className="tabular">
                      {simulation.baseline.enrolled_participants} &rarr;{" "}
                      {simulation.simulated.enrolled_participants}
                    </strong>
                    <small>
                      {(simulation.simulated.recruitment_rate * 100).toFixed(1)}% rate
                    </small>
                  </div>
                  <div className="twin-delta-card">
                    <span>Overdue Visits</span>
                    <strong className="tabular">
                      {simulation.baseline.overdue_visits} &rarr;{" "}
                      {simulation.simulated.overdue_visits}
                    </strong>
                    <small>Reduced by {scenario.overdueReductionPct}%</small>
                  </div>
                </div>

                <BarChart
                  data={comparisonChartData}
                  xKey="label"
                  series={[
                    { key: "baseline", label: "Baseline", color: "#64748b" },
                    { key: "simulated", label: "Simulated", color: "#14969e" },
                  ]}
                />
              </div>
            ) : (
              <LineChart
                data={trajectoryData}
                xKey="label"
                series={[
                  { key: "enrolled", label: "Enrolled Participants", color: "#1d4f8c", area: true },
                  { key: "health", label: "Health Score", color: "#14969e" },
                ]}
              />
            )}
          </div>
        </section>
      </div>

      {twinData?.sites?.length > 0 && (
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Site-Level Digital Twin Performance</h2>
              <p className="card-subtitle">
                Comparative site recruitment, activation delay, and quality metrics
              </p>
            </div>
          </div>
          <div className="card-body twin-table-wrap">
            <table className="twin-table">
              <thead>
                <tr>
                  <th>Site ID</th>
                  <th>Site Name</th>
                  <th>Enrolled / Planned</th>
                  <th>Recruitment</th>
                  <th>Activation Delay</th>
                  <th>Deviations</th>
                  <th>Performance Score</th>
                </tr>
              </thead>
              <tbody>
                {twinData.sites.map((s) => (
                  <tr key={s.site_id}>
                    <td className="mono">{s.site_id}</td>
                    <td>{s.site_name}</td>
                    <td className="tabular">
                      {s.enrolled_participants} / {s.planned_participants}
                    </td>
                    <td className="tabular">{(s.recruitment_rate * 100).toFixed(1)}%</td>
                    <td className="tabular">{s.activation_delay_days}d</td>
                    <td className="tabular">{s.protocol_deviations}</td>
                    <td>
                      <StatusBadge
                        status={s.site_performance_score >= 70 ? "Optimal" : "Watchlist"}
                        label={`${s.site_performance_score}`}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
