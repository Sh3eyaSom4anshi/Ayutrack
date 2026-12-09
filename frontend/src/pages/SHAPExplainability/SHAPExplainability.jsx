import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Brain, RotateCcw, Sparkles, TrendingDown, TrendingUp } from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import StatusBadge from "../../components/common/StatusBadge";
import { usePermissions } from "../../hooks/usePermissions";
import { aiService } from "../../services/aiService";
import { normalizeShapResult } from "../../utils/aiNormalizers";
import { extractApiErrorMessage } from "../../utils/validators";
import "./SHAPExplainability.css";

const SUPPORTED_MODELS = [
  {
    value: "trial_delay",
    label: "Trial Delay",
    version: "v1.0.0",
    maxTopN: 6,
    scope: "trial",
    defaults: {
      recruitment_rate: 0.7365,
      number_of_sites: 6,
      mean_site_activation_delay: 29.83,
      protocol_deviations: 8,
      visit_completion_rate: 0.8638,
      overdue_visits: 64,
    },
  },
  {
    value: "recruitment_shortfall",
    label: "Recruitment Shortfall",
    version: "v1.0.0",
    maxTopN: 3,
    scope: "trial",
    defaults: {
      recruitment_rate: 0.7365,
      number_of_sites: 6,
      mean_site_activation_delay: 29.83,
    },
  },
  {
    value: "safety_signal",
    label: "Safety Signal V1",
    version: "v1.0.0",
    maxTopN: 7,
    scope: "patient",
    defaults: {
      age: 54,
      medical_history_score: 4,
      previous_adverse_events: 1,
      previous_serious_events: 0,
      visit_missed_count: 1,
      days_since_last_visit: 29,
      current_medication_risk: 1,
    },
  },
  {
    value: "safety_signal_v3",
    label: "Safety Signal V3",
    version: "v3.0.0",
    maxTopN: 18,
    scope: "patient",
    defaults: {
      age: 54,
      medical_history_score: 4,
      previous_adverse_events: 1,
      previous_serious_events: 0,
      visit_missed_count: 1,
      days_since_last_visit: 29,
      current_medication_risk: 1,
      is_exposed_at_pred_date: 1,
      actual_dose: 30.0,
      exposure_duration_days: 45,
      prior_dose_modification: 0,
      prior_treatment_interruption: 0,
      concomitant_medication_count: 2,
      is_control_or_placebo: 0,
      product_category: "Standardized_Herbal_Extract",
      formulation_type: "Kwatha",
      administration_route: "Oral_Decoction",
      frequency: "BID",
    },
  },
];

export default function SHAPExplainability() {
  const { canRunTrialPredictions } = usePermissions();
  const availableModels = useMemo(
    () =>
      canRunTrialPredictions
        ? SUPPORTED_MODELS
        : SUPPORTED_MODELS.filter((m) => m.scope === "patient"),
    [canRunTrialPredictions],
  );
  const initialModel = availableModels[0] || SUPPORTED_MODELS[0];
  const [modelName, setModelName] = useState(initialModel.value);
  const [recordId, setRecordId] = useState(
    initialModel.scope === "trial" ? "TRIAL_0001" : "PART_00001",
  );
  const [featuresText, setFeaturesText] = useState(
    JSON.stringify(initialModel.defaults, null, 2),
  );
  const [topN, setTopN] = useState(Math.min(6, initialModel.maxTopN));

  const [syntheticTrials, setSyntheticTrials] = useState([]);
  const [syntheticPatients, setSyntheticPatients] = useState([]);
  const [selectedSampleId, setSelectedSampleId] = useState("");

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const activeModelSpec =
    SUPPORTED_MODELS.find((m) => m.value === modelName) || SUPPORTED_MODELS[0];

  useEffect(() => {
    let active = true;
    async function loadSamples() {
      const [trialsRes, patientsRes] = await Promise.all([
        aiService.getSyntheticTrials().catch(() => ({ items: [] })),
        aiService.getSyntheticPatients({ limit: 50 }).catch(() => ({ items: [] })),
      ]);
      if (!active) return;
      const t = trialsRes?.items || [];
      const p = patientsRes?.items || [];
      setSyntheticTrials(t);
      setSyntheticPatients(p);
      if (t.length > 0) setSelectedSampleId(t[0].trial_id);
    }
    loadSamples();
    return () => {
      active = false;
    };
  }, []);

  const applySampleRecord = (sampleId, targetModel = modelName) => {
    const spec = SUPPORTED_MODELS.find((m) => m.value === targetModel);
    if (!spec) return;

    if (spec.scope === "trial") {
      const trial = syntheticTrials.find((t) => t.trial_id === sampleId);
      if (!trial) return;
      setRecordId(trial.trial_id);
      const feat =
        targetModel === "recruitment_shortfall"
          ? {
              recruitment_rate: trial.recruitment_rate,
              number_of_sites: trial.number_of_sites,
              mean_site_activation_delay: trial.mean_site_activation_delay,
            }
          : {
              recruitment_rate: trial.recruitment_rate,
              number_of_sites: trial.number_of_sites,
              mean_site_activation_delay: trial.mean_site_activation_delay,
              protocol_deviations: trial.protocol_deviations,
              visit_completion_rate: trial.visit_completion_rate,
              overdue_visits: trial.overdue_visits,
            };
      setFeaturesText(JSON.stringify(feat, null, 2));
    } else {
      const pat = syntheticPatients.find((p) => p.participant_id === sampleId);
      if (!pat) return;
      setRecordId(pat.participant_id);
      const base = {
        age: pat.age,
        medical_history_score: pat.medical_history_score,
        previous_adverse_events: pat.previous_adverse_events,
        previous_serious_events: pat.previous_serious_events,
        visit_missed_count: pat.visit_missed_count,
        days_since_last_visit: pat.days_since_last_visit,
        current_medication_risk: pat.current_medication_risk,
      };
      const feat =
        targetModel === "safety_signal_v3"
          ? {
              ...base,
              is_exposed_at_pred_date: pat.is_exposed_at_pred_date,
              actual_dose: pat.actual_dose,
              exposure_duration_days: pat.exposure_duration_days,
              prior_dose_modification: pat.prior_dose_modification,
              prior_treatment_interruption: pat.prior_treatment_interruption,
              concomitant_medication_count: pat.concomitant_medication_count,
              is_control_or_placebo: pat.is_control_or_placebo,
              product_category: pat.product_category,
              formulation_type: pat.formulation_type,
              administration_route: pat.administration_route,
              frequency: pat.frequency,
            }
          : base;
      setFeaturesText(JSON.stringify(feat, null, 2));
    }
  };

  const handleModelChange = (nextModel) => {
    setModelName(nextModel);
    setResult(null);
    setError("");
    const spec = SUPPORTED_MODELS.find((m) => m.value === nextModel);
    if (!spec) return;
    setTopN(Math.min(spec.maxTopN, 5));
    if (spec.scope === "trial" && syntheticTrials.length > 0) {
      const firstId = syntheticTrials[0].trial_id;
      setSelectedSampleId(firstId);
      applySampleRecord(firstId, nextModel);
    } else if (spec.scope === "patient" && syntheticPatients.length > 0) {
      const firstId = syntheticPatients[0].participant_id;
      setSelectedSampleId(firstId);
      applySampleRecord(firstId, nextModel);
    } else {
      setRecordId(spec.scope === "trial" ? "TRIAL_0001" : "SITE_002_TRIAL_0001_P002");
      setFeaturesText(JSON.stringify(spec.defaults, null, 2));
    }
  };

  const explain = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);

    try {
      if (!recordId.trim()) {
        throw new Error("Please enter a valid Record ID.");
      }

      let parsedFeatures;
      try {
        parsedFeatures = JSON.parse(featuresText);
      } catch {
        throw new Error("Invalid JSON. Please correct your feature data.");
      }

      if (!parsedFeatures || typeof parsedFeatures !== "object" || Array.isArray(parsedFeatures)) {
        throw new Error("Feature data must be a valid JSON object.");
      }

      const numTopN = Number(topN);
      if (!Number.isInteger(numTopN) || numTopN < 1 || numTopN > 18) {
        throw new Error("Number of important features must be between 1 and 18.");
      }

      const raw = await aiService.explainPrediction({
        recordId: recordId.trim(),
        modelName,
        features: parsedFeatures,
        topN: Math.min(numTopN, activeModelSpec.maxTopN),
      });

      setResult(normalizeShapResult(raw));
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const contributions = result?.featureContributions || [];
  const maxContribution = Math.max(
    0,
    ...contributions.map((f) => Math.abs(f.shapValue || 0)),
  );

  const positiveDrivers = useMemo(
    () => contributions.filter((c) => c.shapValue > 0),
    [contributions],
  );
  const negativeDrivers = useMemo(
    () => contributions.filter((c) => c.shapValue < 0),
    [contributions],
  );

  const sampleList = activeModelSpec.scope === "trial" ? syntheticTrials : syntheticPatients;

  return (
    <div className="shap-page">
      <PageHeader
        kicker="AI INTELLIGENCE / EXPLAINABILITY"
        title="SHAP Explainability Workspace"
        subtitle="Transparent feature-level attribution revealing why each ML model produces a risk prediction."
        actions={
          <StatusBadge status="ACTIVE" label="SHAP Explainer Ready" dot />
        }
      />

      <div className="shap-model-pills">
        {availableModels.map((m) => (
          <button
            key={m.value}
            type="button"
            className={`shap-model-pill ${modelName === m.value ? "active" : ""}`}
            onClick={() => handleModelChange(m.value)}
            disabled={loading}
          >
            <strong>{m.label}</strong>
            <span className="mono">
              {m.value} &bull; {m.version}
            </span>
          </button>
        ))}
      </div>

      <div className="shap-layout">
        <form className="card shap-config-card" onSubmit={explain}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Explanation Parameters</h2>
              <p className="card-subtitle">
                Load a synthetic record or inspect custom feature values
              </p>
            </div>
          </div>

          <div className="card-body shap-form-stack">
            {sampleList.length > 0 && (
              <div className="form-field">
                <label className="form-label" htmlFor="shap-sample">
                  Load from Synthetic Dataset ({sampleList.length} records)
                </label>
                <select
                  id="shap-sample"
                  className="form-select"
                  value={selectedSampleId}
                  onChange={(e) => {
                    setSelectedSampleId(e.target.value);
                    applySampleRecord(e.target.value);
                  }}
                >
                  {sampleList.map((item) => {
                    const id = item.trial_id ?? item.participant_id;
                    const label = item.trial_id
                      ? `${item.trial_id} — ${item.trial_title}`
                      : `${item.participant_id} (${item.trial_id} • ${item.product_category})`;
                    return (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            <div className="shap-inline-row">
              <div className="form-field">
                <label className="form-label" htmlFor="shap-record-id">
                  Record Identifier
                </label>
                <input
                  id="shap-record-id"
                  className="form-input mono"
                  type="text"
                  value={recordId}
                  onChange={(e) => setRecordId(e.target.value)}
                  placeholder="TRIAL_0001"
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="shap-top-n">
                  Top Features (1–{activeModelSpec.maxTopN})
                </label>
                <input
                  id="shap-top-n"
                  className="form-input"
                  type="number"
                  min="1"
                  max={activeModelSpec.maxTopN}
                  value={topN}
                  onChange={(e) => setTopN(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-field">
              <div className="shap-label-row">
                <label className="form-label" htmlFor="shap-features">
                  Feature Payload (JSON)
                </label>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() =>
                    setFeaturesText(JSON.stringify(activeModelSpec.defaults, null, 2))
                  }
                >
                  <RotateCcw size={12} />
                  <span>Reset</span>
                </button>
              </div>
              <textarea
                id="shap-features"
                className="form-textarea mono shap-json-editor"
                rows={12}
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
                spellCheck="false"
                required
              />
            </div>

            <button type="submit" className="btn btn-primary shap-submit-btn" disabled={loading}>
              <Sparkles size={15} />
              <span>{loading ? "Computing SHAP Values..." : "Explain Prediction"}</span>
            </button>

            {error && (
              <div className="shap-error" role="alert">
                {error}
              </div>
            )}
          </div>
        </form>

        <section className="card shap-results-card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Feature Attribution &amp; Waterfall</h2>
              <p className="card-subtitle">
                Positive SHAP values push predicted risk higher; negative values reduce predicted risk
              </p>
            </div>
            {result && <StatusBadge status="ACTIVE" label={result.modelVersion} />}
          </div>

          <div className="card-body">
            {!result && !loading && (
              <div className="shap-empty">
                <div className="shap-empty-icon">
                  <Brain size={24} />
                </div>
                <h3>Awaiting SHAP Analysis</h3>
                <p>
                  Select a model and feature vector to inspect positive and negative risk
                  contributors.
                </p>
              </div>
            )}

            {loading && (
              <div className="shap-empty">
                <div className="shap-empty-icon shap-pulse">
                  <Brain size={24} />
                </div>
                <h3>Calculating Feature Attributions...</h3>
                <p>Computing exact SHAP values via FastAPI explainability pipeline.</p>
              </div>
            )}

            {result && (
              <div className="shap-result-content">
                <div className="shap-summary-strip">
                  <div className="shap-summary-cell">
                    <span>Model</span>
                    <strong className="mono">{result.modelName}</strong>
                  </div>
                  <div className="shap-summary-cell">
                    <span>Record</span>
                    <strong className="mono">{result.recordId}</strong>
                  </div>
                  <div className="shap-summary-cell">
                    <span>Risk-Increasing</span>
                    <strong className="shap-inc-text tabular">
                      <TrendingUp size={13} /> {positiveDrivers.length}
                    </strong>
                  </div>
                  <div className="shap-summary-cell">
                    <span>Risk-Decreasing</span>
                    <strong className="shap-dec-text tabular">
                      <TrendingDown size={13} /> {negativeDrivers.length}
                    </strong>
                  </div>
                </div>

                {/* Diverging Waterfall Bars */}
                <div className="shap-waterfall">
                  <div className="shap-waterfall-legend">
                    <span className="shap-dec-pill">&larr; Decreases Risk</span>
                    <span className="shap-axis-label">SHAP Impact (0.000)</span>
                    <span className="shap-inc-pill">Increases Risk &rarr;</span>
                  </div>

                  {contributions.map((c, idx) => {
                    const widthPct = maxContribution
                      ? Math.max(5, (Math.abs(c.shapValue) / maxContribution) * 100)
                      : 0;
                    const isInc = c.shapValue >= 0;
                    return (
                      <div key={`${c.feature}-${idx}`} className="shap-tornado-row">
                        <div className="shap-tornado-meta">
                          <span className="shap-rank tabular">#{idx + 1}</span>
                          <div>
                            <strong>{c.description}</strong>
                            <small className="mono">
                              {c.feature} = {String(c.value)}
                            </small>
                          </div>
                        </div>

                        <div className="shap-tornado-bars">
                          <div className="shap-half left">
                            {!isInc && (
                              <div
                                className="shap-tbar dec"
                                style={{ width: `${widthPct}%` }}
                              />
                            )}
                          </div>
                          <div className="shap-center-line" />
                          <div className="shap-half right">
                            {isInc && (
                              <div
                                className="shap-tbar inc"
                                style={{ width: `${widthPct}%` }}
                              />
                            )}
                          </div>
                        </div>

                        <div
                          className={`shap-tornado-val tabular ${isInc ? "shap-inc-text" : "shap-dec-text"}`}
                        >
                          {c.shapValue >= 0 ? "+" : ""}
                          {c.shapValue.toFixed(5)}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {result.explanation.length > 0 && (
                  <div className="shap-narrative">
                    <h3>Explanation Summary</h3>
                    {result.explanation.map((line, i) => (
                      <div className="shap-narrative-item" key={i}>
                        <span className="tabular">{i + 1}</span>
                        <p>{line}</p>
                      </div>
                    ))}
                  </div>
                )}

                {result.disclaimer && (
                  <div className="shap-disclaimer">
                    <AlertTriangle size={15} />
                    <span>{result.disclaimer}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
