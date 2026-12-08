import React, { useEffect, useState } from 'react';
import { Pencil, ShieldCheck } from 'lucide-react';
import Modal from '../../../components/common/Modal';
import StatusBadge from '../../../components/common/StatusBadge';
import Loading from '../../../components/common/Loading';
import { safetyService } from '../../../services/safetyService';
import { useNotifications } from '../../../context/NotificationContext';
import { CAUSALITY_METHODS, CAUSALITY_OUTCOMES } from '../../../utils/constants';
import { formatDate, formatDateTime } from '../../../utils/formatDate';
import { extractApiErrorMessage, isRequired } from '../../../utils/validators';

export default function SafetyWorkflow({
  event,
  products = [],
  canAssess,
  canEdit,
  onClose,
  onEdit,
}) {
  const { notify } = useNotifications();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    assessmentCode: '',
    assessmentMethod: 'WHO-UMC',
    assessmentOutcome: 'Possible',
    suspectedProductId: '',
    assessmentDate: new Date().toISOString().slice(0, 10),
    assessmentNotes: '',
  });

  useEffect(() => {
    if (!event) return;
    setForm({
      assessmentCode: `CAUS-${event.id}-${Date.now().toString().slice(-4)}`,
      assessmentMethod: 'WHO-UMC',
      assessmentOutcome: 'Possible',
      suspectedProductId: products[0]?.id ? String(products[0].id) : '',
      assessmentDate: new Date().toISOString().slice(0, 10),
      assessmentNotes: '',
    });
    setLoading(true);
    safetyService
      .listCausalityForEvent(event.id)
      .then((res) => setHistory(res || []))
      .catch(() => setHistory([]))
      .finally(() => setLoading(false));
  }, [event, products]);

  if (!event) return null;

  const handleAppendAssessment = async (e) => {
    e.preventDefault();
    if (!isRequired(form.assessmentCode) || !isRequired(form.assessmentDate)) {
      notify.error('Validation', 'Assessment code and date are required.');
      return;
    }
    setSubmitting(true);
    try {
      await safetyService.createCausalityAssessment({
        assessmentCode: form.assessmentCode.trim(),
        adverseEventId: event.id,
        suspectedProductId: form.suspectedProductId ? Number(form.suspectedProductId) : null,
        assessmentDate: form.assessmentDate,
        assessmentMethod: form.assessmentMethod,
        assessmentOutcome: form.assessmentOutcome,
        assessmentStatus: 'FINALIZED',
        assessmentNotes: form.assessmentNotes.trim(),
      });
      notify.success('Causality recorded', 'Append-only investigator causality assessment saved.');
      const updated = await safetyService.listCausalityForEvent(event.id).catch(() => []);
      setHistory(updated || []);
      setForm((p) => ({
        ...p,
        assessmentCode: `CAUS-${event.id}-${Date.now().toString().slice(-4)}`,
        assessmentNotes: '',
      }));
    } catch (err) {
      notify.error('Submission failed', extractApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(event)}
      onClose={onClose}
      title={`${event.eventCode} — ${event.eventTerm}`}
      subtitle={`Participant ${event.participantCode || `#${event.participantId}`} • Onset ${formatDate(event.eventDate)}`}
      size="xl"
      footer={
        <>
          {canEdit && (
            <button type="button" className="btn btn-secondary" onClick={() => onEdit(event)}>
              <Pencil size={14} />
              <span>Edit case</span>
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      <div className="detail-kv-grid" style={{ marginBottom: 18 }}>
        <div className="detail-kv">
          <div className="detail-kv-label">Classification</div>
          <div className="detail-kv-value">
            <StatusBadge status={event.serious ? 'CRITICAL' : 'LOW'} label={event.serious ? 'Serious (SAE)' : 'Non-Serious AE'} />
          </div>
        </div>
        <div className="detail-kv">
          <div className="detail-kv-label">Severity &amp; Status</div>
          <div className="detail-kv-value" style={{ display: 'flex', gap: 8 }}>
            <StatusBadge status={event.severity} />
            <StatusBadge status={event.eventStatus} dot />
          </div>
        </div>
        <div className="detail-kv">
          <div className="detail-kv-label">Reporting Deadline</div>
          <div className="detail-kv-value">{formatDate(event.reportingDeadline)}</div>
        </div>
        <div className="detail-kv" style={{ gridColumn: '1 / -1' }}>
          <div className="detail-kv-label">Clinical Narrative</div>
          <div className="detail-kv-value" style={{ fontWeight: 400 }}>{event.eventDescription}</div>
        </div>
      </div>

      <h4 style={{ fontSize: 14, fontWeight: 600, marginBottom: 10 }}>
        Investigator Causality Assessment History (Append-Only)
      </h4>

      {loading ? (
        <Loading />
      ) : !history.length ? (
        <p className="form-hint" style={{ marginBottom: 16 }}>
          No investigator causality assessments recorded for this safety event yet.
        </p>
      ) : (
        <div className="causality-history-list">
          {history.map((item) => (
            <div key={item.id} className="causality-entry">
              <div className="causality-entry-head">
                <div>
                  <span className="mono" style={{ fontWeight: 600 }}>{item.assessmentCode}</span>
                  <span className="cell-sub" style={{ marginLeft: 8 }}>
                    {item.assessmentMethod} &bull; {formatDate(item.assessmentDate)}
                  </span>
                </div>
                <StatusBadge status="ACTIVE" label={item.assessmentOutcome} />
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                Assessed by: <strong>{item.investigatorUsername || item.assessedByRole || 'Investigator'}</strong>
                {item.assessmentNotes ? ` — ${item.assessmentNotes}` : ''}
              </div>
              <div className="cell-sub">Logged {formatDateTime(item.createdAt)}</div>
            </div>
          ))}
        </div>
      )}

      {canAssess && (
        <div className="causality-append-box">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, fontWeight: 600, fontSize: 13.5 }}>
            <ShieldCheck size={16} color="var(--color-teal)" />
            <span>Append Investigator Causality Assessment</span>
          </div>
          <form onSubmit={handleAppendAssessment}>
            <div className="form-grid-3">
              <div className="form-field">
                <label className="form-label">Assessment Code</label>
                <input className="form-input mono" value={form.assessmentCode} onChange={(e) => setForm({ ...form, assessmentCode: e.target.value })} />
              </div>
              <div className="form-field">
                <label className="form-label">Method</label>
                <select className="form-select" value={form.assessmentMethod} onChange={(e) => setForm({ ...form, assessmentMethod: e.target.value })}>
                  {CAUSALITY_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div className="form-field">
                <label className="form-label">Outcome</label>
                <select className="form-select" value={form.assessmentOutcome} onChange={(e) => setForm({ ...form, assessmentOutcome: e.target.value })}>
                  {CAUSALITY_OUTCOMES.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div className="form-field">
                <label className="form-label">Suspected Product</label>
                <select className="form-select" value={form.suspectedProductId} onChange={(e) => setForm({ ...form, suspectedProductId: e.target.value })}>
                  <option value="">None / Unspecified</option>
                  {products.map((pr) => (
                    <option key={pr.id} value={pr.id}>{pr.productCode} — {pr.productName}</option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label className="form-label">Assessment Date</label>
                <input type="date" className="form-input" value={form.assessmentDate} onChange={(e) => setForm({ ...form, assessmentDate: e.target.value })} />
              </div>
              <div className="form-field">
                <label className="form-label">Rationale / Notes</label>
                <input className="form-input" value={form.assessmentNotes} onChange={(e) => setForm({ ...form, assessmentNotes: e.target.value })} placeholder="Dechallenge / rechallenge summary..." />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
              <button type="submit" className="btn btn-teal btn-sm" disabled={submitting}>
                {submitting ? 'Appending...' : 'Append assessment'}
              </button>
            </div>
          </form>
        </div>
      )}
    </Modal>
  );
}
