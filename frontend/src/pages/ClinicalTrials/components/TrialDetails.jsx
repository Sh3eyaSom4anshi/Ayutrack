import React, { useEffect, useState } from 'react';
import { Sparkles, Trash2, Pencil } from 'lucide-react';
import Modal from '../../../components/common/Modal';
import StatusBadge from '../../../components/common/StatusBadge';
import Loading from '../../../components/common/Loading';
import { trialService } from '../../../services/trialService';
import { analyticsService } from '../../../services/analyticsService';
import { useNotifications } from '../../../context/NotificationContext';
import { formatDate, formatPercent } from '../../../utils/formatDate';
import { extractApiErrorMessage } from '../../../utils/validators';

export default function TrialDetails({
  trial,
  onClose,
  onEdit,
  onDeactivate,
  canManage,
  canDelete,
  canRunAi,
  onRefreshList,
}) {
  const { notify } = useNotifications();
  const [tab, setTab] = useState('overview');
  const [sites, setSites] = useState([]);
  const [arms, setArms] = useState([]);
  const [predictions, setPredictions] = useState([]);
  const [twin, setTwin] = useState(null);
  const [loadingSub, setLoadingSub] = useState(false);
  const [runningAi, setRunningAi] = useState(false);

  useEffect(() => {
    if (!trial) return;
    setTab('overview');
    setLoadingSub(true);
    Promise.all([
      trialService.listSites(trial.id).catch(() => []),
      trialService.listTreatmentArms(trial.id).catch(() => []),
      analyticsService.listForTrial(trial.id, { page: 0, size: 10 }).catch(() => ({ items: [] })),
      analyticsService.getLiveDigitalTwin(trial.id).catch(() => null),
    ])
      .then(([s, a, p, tw]) => {
        setSites(s || []);
        setArms(a || []);
        setPredictions(p?.items || []);
        setTwin(tw);
      })
      .finally(() => setLoadingSub(false));
  }, [trial]);

  if (!trial) return null;

  const runPrediction = async (kind) => {
    setRunningAi(true);
    try {
      const res =
        kind === 'delay'
          ? await analyticsService.predictTrialDelay({ trialId: trial.id, includeExplanation: true, topNExplanations: 5 })
          : await analyticsService.predictRecruitmentShortfall({ trialId: trial.id, includeExplanation: true, topNExplanations: 3 });

      notify.success('AI Prediction completed', `${res.modelName}: ${res.riskCategory} (${res.riskScore}/100)`);
      const hist = await analyticsService.listForTrial(trial.id, { page: 0, size: 10 }).catch(() => null);
      if (hist?.items) setPredictions(hist.items);
      onRefreshList?.();
    } catch (err) {
      notify.error('AI service error', extractApiErrorMessage(err));
    } finally {
      setRunningAi(false);
    }
  };

  const twinKpis = twin?.data?.summary_kpis;

  return (
    <Modal
      isOpen={Boolean(trial)}
      onClose={onClose}
      title={trial.trialCode}
      subtitle={trial.trialTitle}
      size="xl"
      footer={
        <>
          {canDelete && (
            <button type="button" className="btn btn-danger" onClick={() => onDeactivate(trial)}>
              <Trash2 size={14} />
              <span>Deactivate</span>
            </button>
          )}
          {canManage && (
            <button type="button" className="btn btn-secondary" onClick={() => onEdit(trial)}>
              <Pencil size={14} />
              <span>Edit trial</span>
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      <div className="trial-details-tabs">
        <div className="tab-pills">
          <button type="button" className={`tab-pill ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>
            Overview
          </button>
          <button type="button" className={`tab-pill ${tab === 'sites' ? 'active' : ''}`} onClick={() => setTab('sites')}>
            Sites ({sites.length})
          </button>
          <button type="button" className={`tab-pill ${tab === 'arms' ? 'active' : ''}`} onClick={() => setTab('arms')}>
            Treatment Arms ({arms.length})
          </button>
          <button type="button" className={`tab-pill ${tab === 'ai' ? 'active' : ''}`} onClick={() => setTab('ai')}>
            AI &amp; Digital Twin
          </button>
        </div>
      </div>

      {tab === 'overview' && (
        <div className="detail-kv-grid">
          <div className="detail-kv">
            <div className="detail-kv-label">Status</div>
            <div className="detail-kv-value"><StatusBadge status={trial.status} dot /></div>
          </div>
          <div className="detail-kv">
            <div className="detail-kv-label">Phase &amp; Type</div>
            <div className="detail-kv-value">{trial.phase} &bull; {trial.studyType || 'Interventional'}</div>
          </div>
          <div className="detail-kv">
            <div className="detail-kv-label">Protocol Number</div>
            <div className="detail-kv-value mono">{trial.protocolNumber}</div>
          </div>
          <div className="detail-kv">
            <div className="detail-kv-label">Sponsor</div>
            <div className="detail-kv-value">{trial.sponsor}</div>
          </div>
          <div className="detail-kv">
            <div className="detail-kv-label">Therapeutic Area</div>
            <div className="detail-kv-value">{trial.therapeuticArea || 'Ayurveda'}</div>
          </div>
          <div className="detail-kv">
            <div className="detail-kv-label">Timeline</div>
            <div className="detail-kv-value">{formatDate(trial.startDate)} → {formatDate(trial.endDate)}</div>
          </div>
          <div className="detail-kv">
            <div className="detail-kv-label">Enrollment</div>
            <div className="detail-kv-value tabular">{trial.enrolledParticipants ?? 0} / {trial.plannedParticipants ?? 0} ({formatPercent(trial.recruitmentRate)})</div>
          </div>
          <div className="detail-kv">
            <div className="detail-kv-label">Visit Completion</div>
            <div className="detail-kv-value tabular">{trial.completedVisits ?? 0} / {trial.totalVisits ?? 0} ({trial.overdueVisits ?? 0} overdue)</div>
          </div>
          <div className="detail-kv">
            <div className="detail-kv-label">Protocol Deviations</div>
            <div className="detail-kv-value tabular">{trial.protocolDeviations ?? 0}</div>
          </div>
        </div>
      )}

      {tab === 'sites' && (
        loadingSub ? <Loading /> : (
          sites.length === 0 ? (
            <p className="form-hint">No sites linked to this trial yet. Use the Sites module to associate a research site.</p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Site</th>
                  <th>Enrolled / Planned</th>
                  <th>Quality</th>
                  <th>Delay</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {sites.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div className="cell-primary mono">{s.siteCode}</div>
                      <div className="cell-sub">{s.siteName}</div>
                    </td>
                    <td className="tabular">{s.enrolledParticipants ?? 0} / {s.plannedParticipants ?? 0}</td>
                    <td className="tabular">{formatPercent(s.siteQuality)}</td>
                    <td className="tabular">{s.activationDelayDays ?? 0}d</td>
                    <td><StatusBadge status={s.siteStatus} dot /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        )
      )}

      {tab === 'arms' && (
        loadingSub ? <Loading /> : (
          arms.length === 0 ? (
            <p className="form-hint">No treatment arms configured for this study yet.</p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Arm</th>
                  <th>Product</th>
                  <th>Dose</th>
                  <th>Route / Freq</th>
                  <th>Duration</th>
                </tr>
              </thead>
              <tbody>
                {arms.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <div className="cell-primary">{a.armName}</div>
                      <div className="cell-sub mono">{a.armCode}</div>
                    </td>
                    <td>
                      <div>{a.productName}</div>
                      <div className="cell-sub mono">{a.productCode}</div>
                    </td>
                    <td className="tabular">{a.plannedDose ?? '—'} {a.doseUnit || ''}</td>
                    <td>{a.administrationRoute || '—'} / {a.frequency || '—'}</td>
                    <td className="tabular">{a.plannedDurationDays ? `${a.plannedDurationDays} days` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        )
      )}

      {tab === 'ai' && (
        <div className="trial-ai-panel">
          {twinKpis && (
            <div className="trial-prediction-card">
              <div className="trial-prediction-head">
                <div>
                  <strong>Live Digital Twin Health Score</strong>
                  <div className="cell-sub">Computed directly from MySQL trial KPIs</div>
                </div>
                <StatusBadge status={twinKpis.health_tier} label={`${twinKpis.health_score}/100 • ${twinKpis.health_tier}`} />
              </div>
              <div className="detail-kv-grid">
                <div className="detail-kv">
                  <div className="detail-kv-label">Active Sites</div>
                  <div className="detail-kv-value tabular">{twinKpis.active_sites}</div>
                </div>
                <div className="detail-kv">
                  <div className="detail-kv-label">Adverse Events</div>
                  <div className="detail-kv-value tabular">{twinKpis.adverse_events_count} ({twinKpis.serious_adverse_events} SAE)</div>
                </div>
                <div className="detail-kv">
                  <div className="detail-kv-label">Overdue Visits</div>
                  <div className="detail-kv-value tabular">{twinKpis.overdue_visits}</div>
                </div>
              </div>
            </div>
          )}

          {canRunAi && (
            <div className="trial-ai-actions">
              <button type="button" className="btn btn-teal" disabled={runningAi} onClick={() => runPrediction('delay')}>
                <Sparkles size={14} />
                <span>{runningAi ? 'Running...' : 'Run Trial Delay Prediction'}</span>
              </button>
              <button type="button" className="btn btn-primary" disabled={runningAi} onClick={() => runPrediction('recruitment')}>
                <Sparkles size={14} />
                <span>{runningAi ? 'Running...' : 'Run Recruitment Shortfall Prediction'}</span>
              </button>
            </div>
          )}

          {predictions.map((p) => (
            <div key={p.id} className="trial-prediction-card">
              <div className="trial-prediction-head">
                <div>
                  <span className="mono" style={{ fontWeight: 600 }}>{p.predictionType}</span>
                  <span className="cell-sub" style={{ marginLeft: 8 }}>{p.modelName} ({p.modelVersion})</span>
                </div>
                <StatusBadge
                  status={p.riskCategory || p.predictionStatus}
                  label={p.riskScore != null ? `${p.riskCategory} (${p.riskScore}/100)` : p.predictionStatus}
                />
              </div>
              {Array.isArray(p.explanation) && p.explanation.length > 0 && (
                <ul className="trial-explanation-list">
                  {p.explanation.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
