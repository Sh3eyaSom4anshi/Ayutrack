import React, { useCallback, useEffect, useState } from "react";
import { Cpu, Network, Play, RefreshCw, ShieldCheck } from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import Loading from "../../components/common/Loading";
import ErrorMessage from "../../components/feedback/ErrorMessage";
import LineChart from "../../components/charts/LineChart";
import StatusBadge from "../../components/common/StatusBadge";
import { aiService } from "../../services/aiService";
import { usePermissions } from "../../hooks/usePermissions";
import { extractApiErrorMessage } from "../../utils/validators";
import "./Analytics.css";

const AVAILABLE_SITES = [
  { id: "SITE_001", label: "SITE_001 — AIIA New Delhi" },
  { id: "SITE_002", label: "SITE_002 — NIMHANS Bengaluru" },
  { id: "SITE_003", label: "SITE_003 — KEM Hospital Pune" },
  { id: "SITE_004", label: "SITE_004 — Tata Memorial Mumbai" },
  { id: "SITE_005", label: "SITE_005 — PGIMER Chandigarh" },
];

export default function Analytics() {
  const { canRunFederated } = usePermissions();
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [error, setError] = useState("");
  const [simError, setSimError] = useState("");

  const [federated, setFederated] = useState(null);
  const [modelsCatalog, setModelsCatalog] = useState(null);
  const [history, setHistory] = useState([]);

  const [selectedSites, setSelectedSites] = useState([
    "SITE_001",
    "SITE_002",
    "SITE_003",
    "SITE_004",
    "SITE_005",
  ]);
  const [numRounds, setNumRounds] = useState(5);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [fedRes, modelsRes, histRes] = await Promise.all([
        aiService.getFederatedResults(),
        aiService.getModels(),
        aiService.listPredictionHistory({ page: 0, size: 15 }).catch(() => ({ items: [] })),
      ]);
      setFederated(fedRes);
      setModelsCatalog(modelsRes);
      setHistory(histRes?.items || []);
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const toggleSite = (siteId) => {
    setSelectedSites((prev) =>
      prev.includes(siteId) ? prev.filter((s) => s !== siteId) : [...prev, siteId],
    );
  };

  const handleRunSimulation = async (e) => {
    e.preventDefault();
    setSimError("");
    if (selectedSites.length < 2) {
      setSimError("Select at least 2 hospital research sites for FedAvg aggregation.");
      return;
    }
    setSimulating(true);
    try {
      const res = await aiService.runFederatedSimulation({
        clientSiteIds: selectedSites,
        numRounds: Number(numRounds),
      });
      setFederated(res);
    } catch (err) {
      setSimError(extractApiErrorMessage(err));
    } finally {
      setSimulating(false);
    }
  };

  if (loading) {
    return <Loading text="Loading AI Analytics & Federated Learning workspace..." />;
  }

  const roundsChartData = (federated?.rounds_history || []).map((r) => ({
    label: `Round ${r.round}`,
    auc: Number((r.global_auc * 100).toFixed(2)),
    accuracy: Number((r.global_accuracy * 100).toFixed(2)),
  }));

  const baseline = federated?.baseline_comparison || {};

  return (
    <div className="analytics-page">
      <PageHeader
        kicker="INTELLIGENCE & FEDERATED LEARNING"
        title="Research Analytics & Federated Learning"
        subtitle="Multi-site FedAvg privacy-preserving learning simulation, AI model registry status, and live prediction audit."
        actions={
          <button type="button" className="btn btn-secondary" onClick={loadAnalytics}>
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
        }
      />

      <ErrorMessage message={error} onRetry={loadAnalytics} />

      {federated && (
        <section className="card analytics-section">
          <div className="card-header">
            <div>
              <h3 className="card-title">Federated Learning (FedAvg) Multi-Site Simulation</h3>
              <p className="card-subtitle">
                Experiment {federated.experiment_id} &bull; {federated.algorithm} &bull;{" "}
                {federated.task}
              </p>
            </div>
            <span className="analytics-pill">
              <Network size={14} />
              <span>{federated.participating_sites_count} Sites</span>
            </span>
          </div>

          <div className="card-body">
            <div className="analytics-kpi-grid">
              <div className="analytics-kpi">
                <span>Federated Global AUC</span>
                <strong>{Number(baseline.federated_global_auc ?? 0).toFixed(4)}</strong>
                <small>Centralized: {Number(baseline.centralized_pooled_auc ?? 0).toFixed(4)}</small>
              </div>
              <div className="analytics-kpi">
                <span>AUC Retention vs Pooled</span>
                <strong>{Number(baseline.auc_retention_pct ?? 0).toFixed(2)}%</strong>
                <small>{federated.communication_rounds} communication rounds</small>
              </div>
              <div className="analytics-kpi">
                <span>Total Local Samples</span>
                <strong>{federated.total_local_samples}</strong>
                <small>Held-out test: {federated.held_out_test_samples}</small>
              </div>
              <div className="analytics-kpi">
                <span>Federated F1 / Recall</span>
                <strong>
                  {Number(baseline.federated_global_f1 ?? 0).toFixed(4)} /{" "}
                  {Number(baseline.federated_global_recall ?? 0).toFixed(4)}
                </strong>
                <small>Accuracy: {(Number(baseline.federated_global_accuracy ?? 0) * 100).toFixed(1)}%</small>
              </div>
            </div>

            <div className="analytics-grid-2">
              <div className="analytics-subcard">
                <h4>Global Convergence Across Rounds (%)</h4>
                <LineChart
                  data={roundsChartData}
                  xKey="label"
                  valueSuffix="%"
                  series={[
                    { key: "auc", label: "Global ROC-AUC (%)", color: "#0e4f8b", area: true },
                    { key: "accuracy", label: "Global Accuracy (%)", color: "#0d9488" },
                  ]}
                />
              </div>

              <form className="analytics-subcard" onSubmit={handleRunSimulation}>
                <h4>Run Live FedAvg Simulation</h4>
                <p className="analytics-muted">
                  Select participating sites and rounds to execute local SGD training + FedAvg
                  aggregation on the FastAPI AI engine.
                </p>

                <div className="analytics-site-checks">
                  {AVAILABLE_SITES.map((s) => (
                    <label key={s.id} className="analytics-check">
                      <input
                        type="checkbox"
                        checked={selectedSites.includes(s.id)}
                        onChange={() => toggleSite(s.id)}
                        disabled={!canRunFederated || simulating}
                      />
                      <span>{s.label}</span>
                    </label>
                  ))}
                </div>

                <div className="analytics-sim-controls">
                  <label className="form-field">
                    <span className="form-label">Communication Rounds (1–20)</span>
                    <input
                      type="number"
                      className="form-input"
                      min={1}
                      max={20}
                      value={numRounds}
                      onChange={(e) => setNumRounds(e.target.value)}
                      disabled={!canRunFederated || simulating}
                    />
                  </label>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={!canRunFederated || simulating}
                  >
                    <Play size={14} />
                    <span>
                      {simulating
                        ? "Simulating FedAvg..."
                        : canRunFederated
                          ? "Run Simulation"
                          : "Admin / Investigator Required"}
                    </span>
                  </button>
                </div>

                {simError && <div className="analytics-error">{simError}</div>}
              </form>
            </div>

            <div className="analytics-table-wrap">
              <h4>Participating Research Sites Breakdown</h4>
              <table className="analytics-table">
                <thead>
                  <tr>
                    <th>Site ID</th>
                    <th>Site Name</th>
                    <th>Local Samples</th>
                    <th>Dataset Share</th>
                  </tr>
                </thead>
                <tbody>
                  {(federated.client_breakdown || []).map((c) => (
                    <tr key={c.site_id}>
                      <td>{c.site_id}</td>
                      <td>{c.site_name}</td>
                      <td className="tabular">{c.sample_count}</td>
                      <td className="tabular">{(Number(c.dataset_fraction) * 100).toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {federated.disclaimer && (
              <div className="analytics-disclaimer">{federated.disclaimer}</div>
            )}
          </div>
        </section>
      )}

      <div className="analytics-grid-2">
        <section className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Deployed AI Model Registry</h3>
              <p className="card-subtitle">
                Live status from FastAPI via Spring Boot ({modelsCatalog?.models?.length || 0} models)
              </p>
            </div>
            <Cpu size={18} />
          </div>
          <div className="card-body">
            <div className="analytics-model-list">
              {(modelsCatalog?.models || []).map((m) => (
                <div key={m.model_name} className="analytics-model-row">
                  <div>
                    <strong>
                      {m.model_name} ({m.model_version})
                    </strong>
                    <div className="analytics-muted">
                      {m.feature_count} features &bull; {m.pipeline_type} &bull;{" "}
                      {m.shap_supported ? "SHAP Ready" : "SHAP Unavailable"}
                    </div>
                  </div>
                  <StatusBadge status={m.loaded ? "ACTIVE" : "FAILED"} dot />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Recent Persisted AI Predictions</h3>
              <p className="card-subtitle">Live audit records stored in AyuTrack MySQL</p>
            </div>
            <ShieldCheck size={18} />
          </div>
          <div className="card-body">
            {history.length === 0 ? (
              <p className="analytics-muted">
                No persisted live-entity predictions yet. Predictions on MySQL trials/participants
                are stored here automatically.
              </p>
            ) : (
              <div className="analytics-model-list">
                {history.map((p) => (
                  <div key={p.id} className="analytics-model-row">
                    <div>
                      <strong>
                        {p.predictionType} ({p.trialCode || p.participantCode || p.modelName})
                      </strong>
                      <div className="analytics-muted">
                        Risk: {p.riskCategory} ({p.riskScore}/100) &bull;{" "}
                        {new Date(p.predictionTimestamp).toLocaleString()}
                      </div>
                    </div>
                    <StatusBadge status={p.predictionStatus} dot />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
