import React, { useState } from 'react';
import { TRIAL_PHASES, TRIAL_STATUSES } from '../../../utils/constants';
import { toIsoDateInput, isRequired } from '../../../utils/validators';

function getInitial(initialData) {
  return {
    trialCode: initialData?.trialCode || '',
    trialTitle: initialData?.trialTitle || '',
    description: initialData?.description || '',
    phase: initialData?.phase || 'Phase II',
    studyType: initialData?.studyType || 'Interventional',
    therapeuticArea: initialData?.therapeuticArea || '',
    protocolNumber: initialData?.protocolNumber || '',
    sponsor: initialData?.sponsor || 'AIIA',
    startDate: initialData?.startDate ? initialData.startDate.slice(0, 10) : new Date().toISOString().slice(0, 10),
    endDate: initialData?.endDate ? initialData.endDate.slice(0, 10) : '',
    plannedParticipants: initialData?.plannedParticipants ?? 100,
    enrolledParticipants: initialData?.enrolledParticipants ?? 0,
    numberOfSites: initialData?.numberOfSites ?? 1,
    meanSiteActivationDelay: initialData?.meanSiteActivationDelay ?? 0,
    protocolDeviations: initialData?.protocolDeviations ?? 0,
    totalVisits: initialData?.totalVisits ?? 0,
    completedVisits: initialData?.completedVisits ?? 0,
    overdueVisits: initialData?.overdueVisits ?? 0,
    status: initialData?.status || 'PLANNED',
  };
}

export default function TrialForm({ initialData, submitting, onCancel, onSubmit }) {
  const [form, setForm] = useState(() => getInitial(initialData));
  const [err, setErr] = useState('');

  const set = (k, v) => {
    setForm((p) => ({ ...p, [k]: v }));
    if (err) setErr('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isRequired(form.trialCode) || !isRequired(form.trialTitle) || !isRequired(form.protocolNumber) || !isRequired(form.sponsor) || !isRequired(form.startDate)) {
      setErr('Trial code, title, protocol number, sponsor, and start date are required.');
      return;
    }

    const planned = Number(form.plannedParticipants) || 0;
    const enrolled = Number(form.enrolledParticipants) || 0;
    const totalV = Number(form.totalVisits) || 0;
    const compV = Number(form.completedVisits) || 0;

    onSubmit({
      ...form,
      trialCode: form.trialCode.trim(),
      trialTitle: form.trialTitle.trim(),
      protocolNumber: form.protocolNumber.trim(),
      sponsor: form.sponsor.trim(),
      endDate: form.endDate || null,
      plannedParticipants: planned,
      enrolledParticipants: enrolled,
      recruitmentRate: planned > 0 ? Math.min(1, Number((enrolled / planned).toFixed(4))) : 0,
      numberOfSites: Number(form.numberOfSites) || 0,
      meanSiteActivationDelay: Number(form.meanSiteActivationDelay) || 0,
      protocolDeviations: Number(form.protocolDeviations) || 0,
      totalVisits: totalV,
      completedVisits: compV,
      overdueVisits: Number(form.overdueVisits) || 0,
      visitCompletionRate: totalV > 0 ? Math.min(1, Number((compV / totalV).toFixed(4))) : 0,
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      {err && <div className="form-error" style={{ marginBottom: 12 }}>{err}</div>}
      <div className="form-grid">
        <div className="form-field">
          <label className="form-label">Trial Code <span className="required">*</span></label>
          <input
            className="form-input mono"
            value={form.trialCode}
            onChange={(e) => set('trialCode', e.target.value)}
            placeholder="AYU-TRIAL-001"
          />
        </div>
        <div className="form-field">
          <label className="form-label">Protocol Number <span className="required">*</span></label>
          <input
            className="form-input mono"
            value={form.protocolNumber}
            onChange={(e) => set('protocolNumber', e.target.value)}
            placeholder="PROTO-2026-01"
          />
        </div>
        <div className="form-field form-field-full">
          <label className="form-label">Study Title <span className="required">*</span></label>
          <input
            className="form-input"
            value={form.trialTitle}
            onChange={(e) => set('trialTitle', e.target.value)}
            placeholder="Multicentre Clinical Evaluation of..."
          />
        </div>
        <div className="form-field">
          <label className="form-label">Phase <span className="required">*</span></label>
          <select className="form-select" value={form.phase} onChange={(e) => set('phase', e.target.value)}>
            {TRIAL_PHASES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label className="form-label">Status</label>
          <select className="form-select" value={form.status} onChange={(e) => set('status', e.target.value)}>
            {TRIAL_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label className="form-label">Sponsor <span className="required">*</span></label>
          <input className="form-input" value={form.sponsor} onChange={(e) => set('sponsor', e.target.value)} />
        </div>
        <div className="form-field">
          <label className="form-label">Therapeutic Area</label>
          <input
            className="form-input"
            value={form.therapeuticArea}
            onChange={(e) => set('therapeuticArea', e.target.value)}
            placeholder="e.g. Rheumatology, Metabolic"
          />
        </div>
        <div className="form-field">
          <label className="form-label">Start Date <span className="required">*</span></label>
          <input type="date" className="form-input" value={form.startDate} onChange={(e) => set('startDate', e.target.value)} />
        </div>
        <div className="form-field">
          <label className="form-label">End Date</label>
          <input type="date" className="form-input" value={form.endDate} onChange={(e) => set('endDate', e.target.value)} />
        </div>
        <div className="form-field">
          <label className="form-label">Planned Participants</label>
          <input type="number" min="0" className="form-input" value={form.plannedParticipants} onChange={(e) => set('plannedParticipants', e.target.value)} />
        </div>
        <div className="form-field">
          <label className="form-label">Enrolled Participants</label>
          <input type="number" min="0" className="form-input" value={form.enrolledParticipants} onChange={(e) => set('enrolledParticipants', e.target.value)} />
        </div>
        <div className="form-field">
          <label className="form-label">Active Sites</label>
          <input type="number" min="0" className="form-input" value={form.numberOfSites} onChange={(e) => set('numberOfSites', e.target.value)} />
        </div>
        <div className="form-field">
          <label className="form-label">Protocol Deviations</label>
          <input type="number" min="0" className="form-input" value={form.protocolDeviations} onChange={(e) => set('protocolDeviations', e.target.value)} />
        </div>
        <div className="form-field form-field-full">
          <label className="form-label">Study Description</label>
          <textarea
            className="form-textarea"
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
            placeholder="Primary objectives, comparator design, and endpoints..."
          />
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving...' : initialData ? 'Update trial' : 'Create trial'}
        </button>
      </div>
    </form>
  );
}
