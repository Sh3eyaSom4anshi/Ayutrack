import React, { useEffect, useState } from 'react';
import { Pencil, Sparkles } from 'lucide-react';
import Modal from '../../../components/common/Modal';
import StatusBadge from '../../../components/common/StatusBadge';
import Loading from '../../../components/common/Loading';
import BarChart from '../../../components/charts/BarChart';
import { participantService } from '../../../services/participantService';
import { analyticsService } from '../../../services/analyticsService';
import { useNotifications } from '../../../context/NotificationContext';
import { formatDate } from '../../../utils/formatDate';
import { extractApiErrorMessage } from '../../../utils/validators';

export default function ParticipantDetails({
  participant,
  onClose,
  onEdit,
  canManage,
  canRunAi,
}) {
  const { notify } = useNotifications();
  const [tab, setTab] = useState('overview');
  const [visits, setVisits] = useState([]);
  const [exposures, setExposures] = useState([]);
  const [conMeds, setConMeds] = useState([]);
  const [aes, setAes] = useState([]);
  const [predictions, setPredictions] = useState([]);
  const [loadingSub, setLoadingSub] = useState(false);
  const [runningAi, setRunningAi] = useState(false);

  useEffect(() => {
    if (!participant) return;
    setTab('overview');
    setLoadingSub(true);
    Promise.all([
      participantService.listVisits(participant.id).catch(() => []),
      participantService.listExposures(participant.id).catch(() => []),
      participantService.listConMeds(participant.id).catch(() => []),
      participantService.listAdverseEvents(participant.id).catch(() => []),
      participantService.listPredictions(participant.id, { page: 0, size: 10 }).catch(() => ({ items: [] })),
    ])
      .then(([v, ex, cm, ae, pr]) => {
        setVisits(v || []);
        setExposures(ex || []);
        setConMeds(cm || []);
        setAes(ae || []);
        setPredictions(pr?.items || []);
      })
      .finally(() => setLoadingSub(false));
  }, [participant]);

  if (!participant) return null;

  const handleRunSaeV3 = async () => {
    setRunningAi(true);
    try {
      const res = await analyticsService.predictSaeRisk({
        participantId: participant.id,
        predictionHorizonDays: 30,
        includeExplanation: true,
        topNExplanations: 5,
      });
      notify.success('SAE Risk v3 Computed', `${res.riskCategory} risk (${res.riskScore}/100)`);
      const hist = await participantService.listPredictions(participant.id, { page: 0, size: 10 }).catch(() => null);
      if (hist?.items) setPredictions(hist.items);
    } catch (err) {
      notify.error('AI Prediction failed', extractApiErrorMessage(err));
    } finally {
      setRunningAi(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(participant)}
      onClose={onClose}
      title={participant.participantCode}
      subtitle={`${participant.trialCode || ''} • ${participant.siteCode || ''}`}
      size="xl"
      footer={
        <>
          {canManage && (
            <button type="button" className="btn btn-secondary" onClick={() => onEdit(participant)}>
              <Pencil size={14} />
              <span>Edit</span>
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      <div className="participant-tabs">
        <div className="tab-pills">
          <button type="button" className={`tab-pill ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>
            Overview
          </button>
          <button type="button" className={`tab-pill ${tab === 'visits' ? 'active' : ''}`} onClick={() => setTab('visits')}>
            Visits ({visits.length})
          </button>
          <button type="button" className={`tab-pill ${tab === 'exposures' ? 'active' : ''}`} onClick={() => setTab('exposures')}>
            Exposures &amp; ConMeds ({exposures.length + conMeds.length})
          </button>
          <button type="button" className={`tab-pill ${tab === 'safety' ? 'active' : ''}`} onClick={() => setTab('safety')}>
            Adverse Events ({aes.length})
          </button>
          <button type="button" className={`tab-pill ${tab === 'ai' ? 'active' : ''}`} onClick={() => setTab('ai')}>
            SAE Risk v3 ({predictions.length})
          </button>
        </div>
      </div>

      {tab === 'overview' && (
        <div className="detail-kv-grid">
          <div className="detail-kv">
            <div className="detail-kv-label">Enrollment Status</div>
            <div className="detail-kv-value"><StatusBadge status={participant.enrollmentStatus} dot /></div>
          </div>
          <div className="detail-kv">
            <div className="detail-kv-label">Enrollment Date</div>
            <div className="detail-kv-value">{formatDate(participant.enrollmentDate)}</div>
          </div>
          <div className="detail-kv">
            <div className="detail-kv-label">Age / Sex</div>
            <div className="detail-kv-value">{participant.age} yrs &bull; {participant.sex || '—'}</div>
          </div>
          <div className="detail-kv">
            <div className="detail-kv-label">Medical History Score</div>
            <div className="detail-kv-value tabular">{participant.medicalHistoryScore ?? 0}</div>
          </div>
          <div className="detail-kv">
            <div className="detail-kv-label">Medication Risk Flag</div>
            <div className="detail-kv-value">{participant.currentMedicationRisk === 1 ? 'Yes (1)' : 'No (0)'}</div>
          </div>
          <div className="detail-kv">
            <div className="detail-kv-label">Trial / Site</div>
            <div className="detail-kv-value mono">{participant.trialCode} / {participant.siteCode}</div>
          </div>
        </div>
      )}

      {tab === 'visits' && (
        loadingSub ? <Loading /> : (
          !visits.length ? <p className="form-hint">No visits logged for this participant.</p> : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Visit Code</th>
                  <th>Type</th>
                  <th>Scheduled</th>
                  <th>Actual</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {visits.map((v) => (
                  <tr key={v.id}>
                    <td className="mono">{v.visitCode}</td>
                    <td>{v.visitType || `Visit #${v.visitNumber || 1}`}</td>
                    <td>{formatDate(v.scheduledDate)}</td>
                    <td>{formatDate(v.actualDate)}</td>
                    <td><StatusBadge status={v.visitStatus} dot /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        )
      )}

      {tab === 'exposures' && (
        loadingSub ? <Loading /> : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <h4 style={{ fontSize: 13.5, marginBottom: 8 }}>Treatment Exposures ({exposures.length})</h4>
              {!exposures.length ? <p className="form-hint">No investigational product exposures logged.</p> : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Product</th>
                      <th>Dose / Route</th>
                      <th>Start Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {exposures.map((ex) => (
                      <tr key={ex.id}>
                        <td className="mono">{ex.exposureCode}</td>
                        <td>{ex.productName} ({ex.formulationType || ex.productCategory})</td>
                        <td>{ex.dose ?? '—'} {ex.doseUnit || ''} • {ex.route || '—'}</td>
                        <td>{formatDate(ex.startDate)}</td>
                        <td><StatusBadge status={ex.exposureStatus} dot /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div>
              <h4 style={{ fontSize: 13.5, marginBottom: 8 }}>Concomitant Medications ({conMeds.length})</h4>
              {!conMeds.length ? <p className="form-hint">No concomitant medications recorded.</p> : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Medication</th>
                      <th>Dose / Freq</th>
                      <th>Indication</th>
                    </tr>
                  </thead>
                  <tbody>
                    {conMeds.map((m) => (
                      <tr key={m.id}>
                        <td className="mono">{m.medicationCode}</td>
                        <td>{m.medicationName}</td>
                        <td>{m.dose || '—'} • {m.frequency || '—'}</td>
                        <td>{m.indication || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )
      )}

      {tab === 'safety' && (
        loadingSub ? <Loading /> : (
          !aes.length ? <p className="form-hint">No adverse events logged for this participant.</p> : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Date</th>
                  <th>Severity</th>
                  <th>Serious</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {aes.map((ae) => (
                  <tr key={ae.id}>
                    <td>
                      <div className="cell-primary">{ae.eventTerm}</div>
                      <div className="cell-sub mono">{ae.eventCode}</div>
                    </td>
                    <td>{formatDate(ae.eventDate)}</td>
                    <td><StatusBadge status={ae.severity} /></td>
                    <td><StatusBadge status={ae.serious ? 'CRITICAL' : 'LOW'} label={ae.serious ? 'SAE' : 'Non-SAE'} /></td>
                    <td><StatusBadge status={ae.eventStatus} dot /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        )
      )}

      {tab === 'ai' && (
        <div>
          {canRunAi && (
            <div className="participant-ai-bar">
              <div>
                <div style={{ fontWeight: 600, fontSize: 13.5 }}>18-Feature SAE Risk v3 Inference + SHAP</div>
                <div className="cell-sub">Computes temporal clinical features up to today and persists prediction history.</div>
              </div>
              <button type="button" className="btn btn-teal" disabled={runningAi} onClick={handleRunSaeV3}>
                <Sparkles size={14} />
                <span>{runningAi ? 'Predicting...' : 'Run SAE Risk v3'}</span>
              </button>
            </div>
          )}

          {!predictions.length ? (
            <p className="form-hint">No AI predictions run for this participant yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {predictions.map((p) => (
                <div key={p.id} className="trial-prediction-card">
                  <div className="trial-prediction-head">
                    <div>
                      <span className="mono" style={{ fontWeight: 600 }}>{p.predictionType}</span>
                      <span className="cell-sub" style={{ marginLeft: 8 }}>{p.modelName}</span>
                    </div>
                    <StatusBadge
                      status={p.riskCategory || p.predictionStatus}
                      label={p.riskScore != null ? `${p.riskCategory} (${p.riskScore}/100)` : p.predictionStatus}
                    />
                  </div>
                  {Array.isArray(p.featureContributions) && p.featureContributions.length > 0 && (
                    <div style={{ marginTop: 10 }}>
                      <BarChart
                        horizontal
                        xKey="label"
                        series={[{ key: 'impact', label: '|SHAP|' }]}
                        data={p.featureContributions.map((c) => ({
                          label: `${c.description || c.feature} (${c.value ?? '—'})`,
                          impact: Math.abs(c.shapValue || 0),
                          displayValue: `${c.shapValue > 0 ? '+' : ''}${Number(c.shapValue || 0).toFixed(3)}`,
                          color: c.direction === 'INCREASES_RISK' ? '#dc2626' : '#0d9488',
                        }))}
                      />
                    </div>
                  )}
                  {Array.isArray(p.explanation) && p.explanation.length > 0 && (
                    <ul className="trial-explanation-list" style={{ marginTop: 10 }}>
                      {p.explanation.map((line, idx) => (
                        <li key={idx}>{line}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
