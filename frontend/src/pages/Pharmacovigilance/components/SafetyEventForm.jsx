import React, { useState } from 'react';
import { EVENT_SEVERITIES, EVENT_STATUSES } from '../../../utils/constants';
import { isRequired } from '../../../utils/validators';

export default function SafetyEventForm({
  initialData,
  participants = [],
  submitting,
  onCancel,
  onSubmit,
}) {
  const [form, setForm] = useState({
    eventCode: initialData?.eventCode || '',
    participantId: initialData?.participantId ? String(initialData.participantId) : participants[0]?.id ? String(participants[0].id) : '',
    eventTerm: initialData?.eventTerm || '',
    eventDescription: initialData?.eventDescription || '',
    eventDate: initialData?.eventDate ? initialData.eventDate.slice(0, 10) : new Date().toISOString().slice(0, 10),
    severity: initialData?.severity || 'MILD',
    serious: Boolean(initialData?.serious),
    expectedness: initialData?.expectedness || 'Unexpected',
    outcome: initialData?.outcome || 'Recovering',
    actionTaken: initialData?.actionTaken || 'Dose Not Changed',
    treatmentInterruption: Boolean(initialData?.treatmentInterruption),
    hospitalizationIndicator: Boolean(initialData?.hospitalizationIndicator),
    reportingDeadline: initialData?.reportingDeadline ? initialData.reportingDeadline.slice(0, 10) : '',
    reportingStatus: initialData?.reportingStatus || 'Pending',
    eventStatus: initialData?.eventStatus || 'OPEN',
  });
  const [err, setErr] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isRequired(form.eventCode) || !form.participantId || !isRequired(form.eventTerm) || !isRequired(form.eventDescription)) {
      setErr('Event code, participant, event term, and description are required.');
      return;
    }
    onSubmit({
      ...form,
      eventCode: form.eventCode.trim(),
      participantId: Number(form.participantId),
      eventTerm: form.eventTerm.trim(),
      eventDescription: form.eventDescription.trim(),
      seriousness: form.serious ? 'Serious' : 'Non-Serious',
      reportingDeadline: form.reportingDeadline || null,
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      {err && <div className="form-error" style={{ marginBottom: 12 }}>{err}</div>}
      <div className="form-grid">
        <div className="form-field">
          <label className="form-label">Event Code <span className="required">*</span></label>
          <input className="form-input mono" value={form.eventCode} onChange={(e) => setForm({ ...form, eventCode: e.target.value })} placeholder="AE_2026_001" />
        </div>
        <div className="form-field">
          <label className="form-label">Participant <span className="required">*</span></label>
          <select className="form-select" value={form.participantId} onChange={(e) => setForm({ ...form, participantId: e.target.value })}>
            <option value="">Select participant...</option>
            {participants.map((p) => (
              <option key={p.id} value={p.id}>{p.participantCode} ({p.trialCode})</option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label className="form-label">Event Term (MedDRA / Clinical) <span className="required">*</span></label>
          <input className="form-input" value={form.eventTerm} onChange={(e) => setForm({ ...form, eventTerm: e.target.value })} placeholder="Elevated Hepatic Transaminases" />
        </div>
        <div className="form-field">
          <label className="form-label">Onset Date <span className="required">*</span></label>
          <input type="date" className="form-input" value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} />
        </div>
        <div className="form-field">
          <label className="form-label">Severity</label>
          <select className="form-select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>
            {EVENT_SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="form-field">
          <label className="form-label">Case Status</label>
          <select className="form-select" value={form.eventStatus} onChange={(e) => setForm({ ...form, eventStatus: e.target.value })}>
            {EVENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="form-field">
          <label className="form-label">Expectedness</label>
          <select className="form-select" value={form.expectedness} onChange={(e) => setForm({ ...form, expectedness: e.target.value })}>
            <option value="Unexpected">Unexpected</option>
            <option value="Expected">Expected</option>
          </select>
        </div>
        <div className="form-field">
          <label className="form-label">Reporting Deadline</label>
          <input type="date" className="form-input" value={form.reportingDeadline} onChange={(e) => setForm({ ...form, reportingDeadline: e.target.value })} />
        </div>
        <div className="form-field">
          <label className="form-label">Outcome</label>
          <input className="form-input" value={form.outcome} onChange={(e) => setForm({ ...form, outcome: e.target.value })} />
        </div>
        <div className="form-field">
          <label className="form-label">Action Taken</label>
          <input className="form-input" value={form.actionTaken} onChange={(e) => setForm({ ...form, actionTaken: e.target.value })} />
        </div>
        <div className="form-field form-field-full" style={{ flexDirection: 'row', gap: 20, flexWrap: 'wrap' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 13 }}>
            <input type="checkbox" checked={form.serious} onChange={(e) => setForm({ ...form, serious: e.target.checked })} />
            <span>Serious Adverse Event (SAE)</span>
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 13 }}>
            <input type="checkbox" checked={form.hospitalizationIndicator} onChange={(e) => setForm({ ...form, hospitalizationIndicator: e.target.checked })} />
            <span>Hospitalization Required</span>
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 13 }}>
            <input type="checkbox" checked={form.treatmentInterruption} onChange={(e) => setForm({ ...form, treatmentInterruption: e.target.checked })} />
            <span>Treatment Interrupted</span>
          </label>
        </div>
        <div className="form-field form-field-full">
          <label className="form-label">Clinical Narrative <span className="required">*</span></label>
          <textarea className="form-textarea" value={form.eventDescription} onChange={(e) => setForm({ ...form, eventDescription: e.target.value })} />
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving...' : initialData ? 'Update event' : 'Submit safety report'}
        </button>
      </div>
    </form>
  );
}
