import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Brain,
  CheckCircle2,
  Cpu,
  Search,
  Sparkles,
} from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import StatusBadge from "../../components/common/StatusBadge";
import { usePermissions } from "../../hooks/usePermissions";
import { aiService } from "../../services/aiService";
import { normalizePredictionResult } from "../../utils/aiNormalizers";
import { extractApiErrorMessage } from "../../utils/validators";
import "./AIRiskPrediction.css";

const PREDICTION_CATEGORIES = [
  {
    key: "trial_delay",
    label: "Trial Delay",
    version: "v1.0.0",
    scope: "trial",
    featuresCount: 6,
    description:
      "Predicts operational timeline delay risk across recruitment, site activation, deviations, and overdue visits.",
  },
  {
    key: "recruitment_shortfall",
    label: "Recruitment Shortfall",
    version: "v1.0.0",
    scope: "trial",
    featuresCount: 3,
    description:
      "Predicts participant enrollment shortfall probability from recruitment rate, active sites, and activation delay.",
  },
  {
    key: "safety_signal_v3",
    label: "SAE Risk V3",
    version: "v3.0.0",
    scope: "patient",
    featuresCount: 18,
    description:
      "Exposure-aware 30-day Serious Adverse Event triage combining clinical history and Ayurvedic treatment exposure.",
  },
  {
    key: "safety_signal",
    label: "SAE Risk V1",
    version: "v1.0.0",
    scope: "patient",
    featuresCount: 7,
    description:
      "Baseline 7-feature 30-day Serious Adverse Event risk estimation model.",
  },
];

function RiskGauge({ score = 0, category = "Low" }) {
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const radius = 56;
  const circumference = Math.PI * radius; // semicircle
  const dash = (clamped / 100) * circumference;

  const tone =
    category === "High" || clamped >= 70
      ? "danger"
      : category === "Medium" || clamped >= 40
        ? "warning"
        : "success";

  const strokeColor =
    tone === "danger"
      ? "var(--color-danger)"
      : tone === "warning"
        ? "var(--color-warning)"
        : "var(--color-success)";

  return (
    <div className="risk-gauge">
      <svg viewBox="0 0 140 84" className="risk-gauge-svg" role="img" aria-label={`Risk score ${clamped.toFixed(1)} out of 100`}>
        <path
          d="M 14 72 A 56 56 0 0 1 126 72"
          fill="none"
          stroke="var(--border-color)"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M 14 72 A 56 56 0 0 1 126 72"
          fill="none"
          stroke={strokeColor}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          className="risk-gauge-arc"
        />
      </svg>
      <div className="risk-gauge-center">
        <span className="risk-gauge-value tabular">{clamped.toFixed(1)}</span>
        <span className="risk-gauge-sub">/ 100</span>
      </div>
    </div>
  );
}

export default function AIRiskPrediction() {
  const { canRunTrialPredictions } = usePermissions();
  const availableCategories = useMemo(
    () =>
      canRunTrialPredictions
        ? PREDICTION_CATEGORIES
        : PREDICTION_CATEGORIES.filter((c) => c.scope === "patient"),
    [canRunTrialPredictions],
  );

  const [category, setCategory] = useState(
    canRunTrialPredictions ? "trial_delay" : "safety_signal_v3",
  );
  const [dataSource, setDataSource] = useState("synthetic");

  const [syntheticTrials, setSyntheticTrials] = useState([]);
  const [liveTrials, setLiveTrials] = useState([]);
  const [syntheticPatients, setSyntheticPatients] = useState([]);
  const [liveParticipants, setLiveParticipants] = useState([]);
  const [readiness, setReadiness] = useState(null);

  const [trialSearch, setTrialSearch] = useState("");
  const [selectedTrialId, setSelectedTrialId] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [topN, setTopN] = useState(5);

  const [loadingData, setLoadingData] = useState(true);
  const [predicting, setPredicting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const activeCategory = useMemo(
    () => availableCategories.find((c) => c.key === category) || availableCategories[0],
    [availableCategories, category],
  );

  useEffect(() => {
    let active = true;
    async function loadInitialDatasets() {
      setLoadingData(true);
      setError("");
      try {
        const [synTrialsRes, liveTrialsRes, synPatientsRes, livePartRes, readyRes] =
          await Promise.all([
            aiService.getSyntheticTrials().catch(() => ({ items: [] })),
            aiService.getTrials().catch(() => ({ items: [] })),
            aiService.getSyntheticPatients({ limit: 100 }).catch(() => ({ items: [] })),
            aiService.getParticipants().catch(() => ({ items: [] })),
            aiService.readiness().catch(() => null),
          ]);
        if (!active) return;

        const synT = synTrialsRes?.items || [];
        const liveT = liveTrialsRes?.items || [];
        const synP = synPatientsRes?.items || [];
        const liveP = livePartRes?.items || [];

        setSyntheticTrials(synT);
        setLiveTrials(liveT);
        setSyntheticPatients(synP);
        setLiveParticipants(liveP);
        setReadiness(readyRes);

        if (synT.length > 0) {
          setSelectedTrialId(synT[0].trial_id);
        } else if (liveT.length > 0) {
          setDataSource("live");
          setSelectedTrialId(String(liveT[0].id));
        }

        if (synP.length > 0) {
          setSelectedPatientId(synP[0].participant_id);
        } else if (liveP.length > 0) {
          setSelectedPatientId(String(liveP[0].id));
        }
      } catch (err) {
        if (active) setError(extractApiErrorMessage(err));
      } finally {
        if (active) setLoadingData(false);
      }
    }
    loadInitialDatasets();
    return () => {
      active = false;
    };
  }, []);

  const filteredTrials = useMemo(() => {
    const list = dataSource === "synthetic" ? syntheticTrials : liveTrials;
    const q = trialSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter((t) => {
      const id = (t.trial_id || t.trialCode || "").toLowerCase();
      const title = (t.trial_title || t.trialTitle || "").toLowerCase();
      const phase = (t.phase || "").toLowerCase();
      const area = (t.therapeutic_area || t.therapeuticArea || "").toLowerCase();
      return id.includes(q) || title.includes(q) || phase.includes(q) || area.includes(q);
    });
  }, [dataSource, syntheticTrials, liveTrials, trialSearch]);

  const handleSourceChange = (nextSource) => {
    setDataSource(nextSource);
    setResult(null);
    setError("");
    if (activeCategory.scope === "trial") {
      const list = nextSource === "synthetic" ? syntheticTrials : liveTrials;
      setSelectedTrialId(
        list.length > 0 ? String(nextSource === "synthetic" ? list[0].trial_id : list[0].id) : "",
      );
    } else {
      const list = nextSource === "synthetic" ? syntheticPatients : liveParticipants;
      setSelectedPatientId(
        list.length > 0 ? String(nextSource === "synthetic" ? list[0].participant_id : list[0].id) : "",
      );
    }
  };

  const handleCategoryChange = (nextCat) => {
    setCategory(nextCat);
    setResult(null);
    setError("");
    const meta = PREDICTION_CATEGORIES.find((c) => c.key === nextCat);
    if (nextCat === "recruitment_shortfall") {
      setTopN((prev) => Math.min(3, prev));
    } else if (nextCat === "trial_delay") {
      setTopN((prev) => Math.min(6, prev));
    } else if (nextCat === "safety_signal") {
      setTopN((prev) => Math.min(7, prev));
    }
    if (meta?.scope === "trial") {
      const list = dataSource === "synthetic" ? syntheticTrials : liveTrials;
      if (list.length > 0) {
        setSelectedTrialId(String(dataSource === "synthetic" ? list[0].trial_id : list[0].id));
      }
    } else {
      const list = dataSource === "synthetic" ? syntheticPatients : liveParticipants;
      if (list.length > 0) {
        setSelectedPatientId(
          String(dataSource === "synthetic" ? list[0].participant_id : list[0].id),
        );
      }
    }
  };

  const selectedTrialRecord = useMemo(() => {
    const list = dataSource === "synthetic" ? syntheticTrials : liveTrials;
    return list.find((t) => String(t.trial_id ?? t.id) === String(selectedTrialId)) || null;
  }, [dataSource, syntheticTrials, liveTrials, selectedTrialId]);

  const selectedPatientRecord = useMemo(() => {
    const list = dataSource === "synthetic" ? syntheticPatients : liveParticipants;
    return list.find((p) => String(p.participant_id ?? p.id) === String(selectedPatientId)) || null;
  }, [dataSource, syntheticPatients, liveParticipants, selectedPatientId]);

  const handlePredict = async (e) => {
    e.preventDefault();
    setPredicting(true);
    setError("");
    setResult(null);

    try {
      let rawResponse;
      if (activeCategory.scope === "trial") {
        if (!selectedTrialId) throw new Error("Please select a clinical trial.");
        if (dataSource === "synthetic") {
          rawResponse =
            category === "trial_delay"
              ? await aiService.predictSyntheticTrialDelay(selectedTrialId, {
                  includeExplanation: true,
                  topN: Math.min(6, Number(topN)),
                })
              : await aiService.predictSyntheticRecruitment(selectedTrialId, {
                  includeExplanation: true,
                  topN: Math.min(3, Number(topN)),
                });
        } else {
          rawResponse =
            category === "trial_delay"
              ? await aiService.predictTrialDelay({
                  trialId: Number(selectedTrialId),
                  includeExplanation: true,
                  topNExplanations: Math.min(6, Number(topN)),
                })
              : await aiService.predictRecruitment({
                  trialId: Number(selectedTrialId),
                  includeExplanation: true,
                  topNExplanations: Math.min(3, Number(topN)),
                });
        }
      } else {
        if (!selectedPatientId) throw new Error("Please select a participant record.");
        if (dataSource === "synthetic") {
          rawResponse = await aiService.predictSyntheticSaeRisk(selectedPatientId, {
            modelName: category,
            includeExplanation: true,
            topN: Number(topN),
          });
        } else if (category === "safety_signal_v3") {
          rawResponse = await aiService.predictSafetyRisk({
            participantId: Number(selectedPatientId),
            includeExplanation: true,
            topNExplanations: Number(topN),
          });
        } else {
          rawResponse = await aiService.predictSafetyRiskV1({
            participantId: Number(selectedPatientId),
            includeExplanation: true,
            topNExplanations: Math.min(7, Number(topN)),
          });
        }
      }

      setResult(normalizePredictionResult(rawResponse));
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setPredicting(false);
    }
  };

  const maxShap = useMemo(() => {
    if (!result?.featureContributions?.length) return 0;
    return Math.max(...result.featureContributions.map((c) => Math.abs(c.shapValue || 0)));
  }, [result]);

  return (
    <div className="ai-page">
      <PageHeader
        kicker="AI INTELLIGENCE"
        title="AI Risk Intelligence"
        subtitle="Predictive operational and patient safety monitoring powered by trained ML pipelines and SHAP attribution."
        actions={
          <div className="ai-status-pill">
            <Cpu size={14} />
            <span>
              {readiness
                ? `${readiness.models_loaded}/${readiness.models_total} Models Online • SHAP ${readiness.shap_available ? "Ready" : "Off"}`
                : "Connected via Spring Boot"}
            </span>
          </div>
        }
      />

      <div className="ai-model-tabs" role="tablist" aria-label="Prediction model category">
        {availableCategories.map((c) => (
          <button
            key={c.key}
            type="button"
            role="tab"
            aria-selected={category === c.key}
            className={`ai-model-tab ${category === c.key ? "active" : ""}`}
            onClick={() => handleCategoryChange(c.key)}
            disabled={predicting}
          >
            <div className="ai-model-tab-top">
              <strong>{c.label}</strong>
              <span className="mono">{c.version}</span>
            </div>
            <small>{c.featuresCount} features &bull; {c.scope === "trial" ? "Study-level" : "Participant-level"}</small>
          </button>
        ))}
      </div>

      <div className="ai-content-grid">
        <form className="card ai-config-card" onSubmit={handlePredict}>
          <div className="card-header">
            <div>
              <h2 className="card-title">{activeCategory.label} Configuration</h2>
              <p className="card-subtitle">{activeCategory.description}</p>
            </div>
          </div>

          <div className="card-body ai-form-stack">
            <div className="ai-source-switch">
              <button
                type="button"
                className={`ai-source-btn ${dataSource === "synthetic" ? "active" : ""}`}
                onClick={() => handleSourceChange("synthetic")}
                disabled={predicting}
              >
                Synthetic CSV Dataset (
                {activeCategory.scope === "trial" ? syntheticTrials.length : syntheticPatients.length}
                )
              </button>
              <button
                type="button"
                className={`ai-source-btn ${dataSource === "live" ? "active" : ""}`}
                onClick={() => handleSourceChange("live")}
                disabled={predicting}
              >
                Live CTMS MySQL (
                {activeCategory.scope === "trial" ? liveTrials.length : liveParticipants.length})
              </button>
            </div>

            {activeCategory.scope === "trial" ? (
              <>
                <div className="ai-form-row">
                  <div className="form-field">
                    <label className="form-label" htmlFor="ai-trial-search">
                      Filter Trials
                    </label>
                    <div className="ai-search-box">
                      <Search size={14} />
                      <input
                        id="ai-trial-search"
                        type="text"
                        placeholder="Search Trial ID, title, phase, area..."
                        value={trialSearch}
                        onChange={(e) => setTrialSearch(e.target.value)}
                        disabled={loadingData || predicting}
                      />
                    </div>
                  </div>

                  <div className="form-field">
                    <label className="form-label" htmlFor="ai-topn-trial">
                      SHAP Features
                    </label>
                    <select
                      id="ai-topn-trial"
                      className="form-select"
                      value={topN}
                      onChange={(e) => setTopN(Number(e.target.value))}
                      disabled={predicting}
                    >
                      {(category === "recruitment_shortfall" ? [1, 2, 3] : [1, 2, 3, 4, 5, 6]).map(
                        (n) => (
                          <option key={n} value={n}>
                            Top {n} drivers
                          </option>
                        ),
                      )}
                    </select>
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="ai-trial-select">
                    Clinical Trial ({filteredTrials.length} matching)
                  </label>
                  <select
                    id="ai-trial-select"
                    className="form-select"
                    value={selectedTrialId}
                    onChange={(e) => setSelectedTrialId(e.target.value)}
                    disabled={loadingData || predicting}
                    required
                  >
                    {loadingData && <option value="">Loading trials...</option>}
                    {!loadingData && filteredTrials.length === 0 && (
                      <option value="">No trials available in selected source</option>
                    )}
                    {filteredTrials.map((trial) => {
                      const id = trial.trial_id ?? trial.id;
                      const code = trial.trial_id ?? trial.trialCode;
                      const title = trial.trial_title ?? trial.trialTitle;
                      const area = trial.therapeutic_area ? ` • ${trial.therapeutic_area}` : "";
                      return (
                        <option key={id} value={id}>
                          {code} — {title} ({trial.phase}{area})
                        </option>
                      );
                    })}
                  </select>
                </div>

                {selectedTrialRecord && (
                  <div className="ai-feature-preview">
                    <div className="ai-feature-preview-head">
                      <div>
                        <span className="mono ai-record-code">
                          {selectedTrialRecord.trial_id ?? selectedTrialRecord.trialCode}
                        </span>
                        <strong>
                          {selectedTrialRecord.trial_title ?? selectedTrialRecord.trialTitle}
                        </strong>
                      </div>
                      <StatusBadge status={selectedTrialRecord.phase} />
                    </div>
                    {selectedTrialRecord.therapeutic_area && (
                      <div className="ai-area-tag">
                        Therapeutic Area: <strong>{selectedTrialRecord.therapeutic_area}</strong>
                      </div>
                    )}
                    <div className="ai-feature-grid">
                      <div>
                        <span>Recruitment Rate</span>
                        <strong className="tabular">
                          {selectedTrialRecord.recruitment_rate ?? selectedTrialRecord.recruitmentRate}
                        </strong>
                      </div>
                      <div>
                        <span>Active Sites</span>
                        <strong className="tabular">
                          {selectedTrialRecord.number_of_sites ?? selectedTrialRecord.numberOfSites}
                        </strong>
                      </div>
                      <div>
                        <span>Activation Delay</span>
                        <strong className="tabular">
                          {selectedTrialRecord.mean_site_activation_delay ??
                            selectedTrialRecord.meanSiteActivationDelay}
                          d
                        </strong>
                      </div>
                      <div>
                        <span>Protocol Deviations</span>
                        <strong className="tabular">
                          {selectedTrialRecord.protocol_deviations ??
                            selectedTrialRecord.protocolDeviations}
                        </strong>
                      </div>
                      <div>
                        <span>Visit Completion</span>
                        <strong className="tabular">
                          {selectedTrialRecord.visit_completion_rate ??
                            selectedTrialRecord.visitCompletionRate}
                        </strong>
                      </div>
                      <div>
                        <span>Overdue Visits</span>
                        <strong className="tabular">
                          {selectedTrialRecord.overdue_visits ?? selectedTrialRecord.overdueVisits}
                        </strong>
                      </div>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="ai-form-row">
                  <div className="form-field">
                    <label className="form-label" htmlFor="ai-patient-select">
                      Select Participant (
                      {dataSource === "synthetic" ? syntheticPatients.length : liveParticipants.length})
                    </label>
                    <select
                      id="ai-patient-select"
                      className="form-select"
                      value={selectedPatientId}
                      onChange={(e) => setSelectedPatientId(e.target.value)}
                      disabled={loadingData || predicting}
                      required
                    >
                      {loadingData && <option value="">Loading participants...</option>}
                      {!loadingData &&
                        (dataSource === "synthetic" ? syntheticPatients : liveParticipants).length ===
                          0 && <option value="">No participants available</option>}
                      {(dataSource === "synthetic" ? syntheticPatients : liveParticipants).map((p) => {
                        const id = p.participant_id ?? p.id;
                        const label = p.participant_id
                          ? `${p.participant_id} (${p.trial_id} • Age ${p.age} • ${p.product_category})`
                          : `${p.participantCode} — Age ${p.age}`;
                        return (
                          <option key={id} value={id}>
                            {label}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="form-field">
                    <label className="form-label" htmlFor="ai-topn-pat">
                      SHAP Features
                    </label>
                    <select
                      id="ai-topn-pat"
                      className="form-select"
                      value={topN}
                      onChange={(e) => setTopN(Number(e.target.value))}
                      disabled={predicting}
                    >
                      {(category === "safety_signal" ? [3, 5, 7] : [3, 5, 7, 10, 15]).map((n) => (
                        <option key={n} value={n}>
                          Top {n} drivers
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {selectedPatientRecord && (
                  <div className="ai-feature-preview">
                    <div className="ai-feature-preview-head">
                      <div>
                        <span className="mono ai-record-code">
                          {selectedPatientRecord.participant_id ??
                            selectedPatientRecord.participantCode}
                        </span>
                        <strong>Age {selectedPatientRecord.age}</strong>
                      </div>
                      {selectedPatientRecord.product_category && (
                        <StatusBadge status={selectedPatientRecord.product_category} />
                      )}
                    </div>
                    <div className="ai-feature-grid">
                      <div>
                        <span>Trial ID</span>
                        <strong className="mono">{selectedPatientRecord.trial_id || "Live"}</strong>
                      </div>
                      <div>
                        <span>Medical History</span>
                        <strong className="tabular">
                          {selectedPatientRecord.medical_history_score ??
                            selectedPatientRecord.medicalHistoryScore}
                        </strong>
                      </div>
                      <div>
                        <span>Exposure Days</span>
                        <strong className="tabular">
                          {selectedPatientRecord.exposure_duration_days ?? "Computed"}
                        </strong>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            <button
              type="submit"
              className="btn btn-primary ai-submit-btn"
              disabled={
                predicting ||
                loadingData ||
                (activeCategory.scope === "trial" ? !selectedTrialId : !selectedPatientId)
              }
            >
              <Sparkles size={15} />
              <span>{predicting ? "Running Inference & SHAP..." : "Run Risk Prediction"}</span>
            </button>

            {error && <div className="ai-error">{error}</div>}
          </div>
        </form>

        <section className="card ai-results-card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Prediction Output &amp; Risk Drivers</h2>
              <p className="card-subtitle">
                Real-time classification, calibrated probability, and SHAP attribution
              </p>
            </div>
            {result && <StatusBadge status={result.riskCategory} dot />}
          </div>

          <div className="card-body">
            {!result && !predicting && (
              <div className="ai-empty">
                <div className="ai-empty-icon">
                  <Activity size={24} />
                </div>
                <h3>Ready for Risk Inference</h3>
                <p>
                  Select a study or participant record and click <strong>Run Risk Prediction</strong>{" "}
                  to generate a live model assessment.
                </p>
              </div>
            )}

            {predicting && (
              <div className="ai-empty">
                <div className="ai-empty-icon ai-pulse">
                  <Brain size={24} />
                </div>
                <h3>Computing ML Prediction &amp; SHAP...</h3>
                <p>Evaluating features via Spring Boot &rarr; FastAPI model registry.</p>
              </div>
            )}

            {result && (
              <div className="ai-result-body">
                <div className="ai-result-hero">
                  <RiskGauge score={result.riskScore} category={result.riskCategory} />

                  <div className="ai-result-metrics">
                    <div className="ai-metric-item">
                      <span>Record ID</span>
                      <strong className="mono">{result.recordId}</strong>
                    </div>
                    <div className="ai-metric-item">
                      <span>Risk Category</span>
                      <StatusBadge status={result.riskCategory} dot />
                    </div>
                    <div className="ai-metric-item">
                      <span>Prediction Probability</span>
                      <strong className="tabular">
                        {result.predictedProbability !== null
                          ? `${(result.predictedProbability * 100).toFixed(2)}%`
                          : "N/A"}
                      </strong>
                    </div>
                    <div className="ai-metric-item">
                      <span>Predicted Class</span>
                      <strong>
                        {result.predictedClass === 1
                          ? "Positive Signal (1)"
                          : "Baseline / Negative (0)"}
                      </strong>
                    </div>
                    <div className="ai-metric-item">
                      <span>Model &amp; Version</span>
                      <strong className="mono">
                        {result.modelName} ({result.modelVersion})
                      </strong>
                    </div>
                    <div className="ai-metric-item">
                      <span>Timestamp</span>
                      <strong>
                        {result.timestamp ? new Date(result.timestamp).toLocaleString() : "N/A"}
                      </strong>
                    </div>
                  </div>
                </div>

                {result.featureContributions.length > 0 && (
                  <div className="ai-shap-block">
                    <h3>SHAP Feature Contributions</h3>
                    <div className="ai-shap-bars">
                      {result.featureContributions.map((c) => {
                        const pct = maxShap
                          ? Math.max(6, (Math.abs(c.shapValue) / maxShap) * 100)
                          : 0;
                        const pos = c.shapValue >= 0;
                        return (
                          <div key={c.feature} className="ai-shap-row">
                            <div className="ai-shap-row-head">
                              <span>
                                <strong>{c.description}</strong>{" "}
                                <code className="mono">
                                  ({c.feature}={String(c.value)})
                                </code>
                              </span>
                              <span className={`tabular ${pos ? "shap-inc" : "shap-dec"}`}>
                                {pos ? "+" : ""}
                                {c.shapValue.toFixed(4)}
                              </span>
                            </div>
                            <div className="ai-shap-track">
                              <div
                                className={`ai-shap-fill ${pos ? "inc" : "dec"}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {result.explanation.length > 0 && (
                  <div className="ai-explanation-list">
                    <h3>Clinical / Operational Explanation</h3>
                    {result.explanation.map((line, idx) => (
                      <div key={idx} className="ai-explanation-item">
                        <CheckCircle2 size={15} />
                        <span>{line}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="ai-disclaimer-box">
                  <AlertTriangle size={15} />
                  <span>
                    {result.disclaimer ||
                      "Prototype statistical risk estimate for research monitoring only — not a clinical or regulatory decision."}
                  </span>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
