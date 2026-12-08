import React, { useState } from 'react';
import { ENROLLMENT_STATUSES } from '../../../utils/constants';
import { isValidParticipantCode } from '../../../utils/validators';

export default function ParticipantForm({
  initialData,
  trials = [],
  sites = [],
  submitting,
  onCancel,
  onSubmit,
}) {
  const [form, setForm] = useState({
    participantCode: initialData?.participantCode || '',
    trialId: initialData?.trialId ? String(initialData.trialId) : trials[0]?.id ? String(trials[0].id) : '',
    siteId: initialData?.siteId ? String(initialData.siteId) : sites[0]?.id ? String(sites[0].id) : '',
    enrollmentDate: initialData?.enrollmentDate ? initialData.enrollmentDate.slice(0, 10) : new Date().toISOString().slice(0, 10),
    enrollmentStatus: initialData?.enrollmentStatus || 'ENROLLED',
    age: initialData?.age ?? 35,
    sex: initialData?.sex || 'Female',
    medicalHistoryScore: initialData?.medicalHistoryScore ?? 0,
    currentMedicationRisk: initialData?.currentMedicationRisk ?? 0,
  });
  const [err, setErr] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isValidParticipantCode(form.participantCode)) {
      setErr('Participant code may only contain letters, digits, underscores, or hyphens.');
      return;
    }
    if (!form.trialId || !form.siteId) {
      setErr('Please select both a clinical trial and a research site.');
      return;
    }
    onSubmit({
      participantCode: form.participantCode.trim(),
      trialId: Number(form.trialId),
      siteId: Number(form.siteId),
      enrollmentDate: form.enrollmentDate || null,
      enrollmentStatus: form.enrollmentStatus,
      age: Number(form.age),
      sex: form.sex || null,
      medicalHistoryScore: Number(form.medicalHistoryScore) || 0,
      currentMedicationRisk: Number(form.currentMedicationRisk) || 0,
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      {err && <div className="form-error" style={{ marginBottom: 12 }}>{err}</div>}
      <div className="form-grid">
        <div className="form-field">
          <label className="form-label">Pseudonymous Code <span className="required">*</span></label>
          <input
            className="form-input mono"
            value={form.participantCode}
            onChange={(e) => setForm({ ...form, participantCode: e.target.value })}
            placeholder="P-10001"
          />
        </div>
        <div className="form-field">
          <label className="form-label">Enrollment Status</label>
          <select
            className="form-select"
            value={form.enrollmentStatus}
            onChange={(e) => setForm({ ...form, enrollmentStatus: e.target.value })}
          >
            {ENROLLMENT_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label className="form-label">Clinical Trial <span className="required">*</span></label>
          <select className="form-select" value={form.trialId} onChange={(e) => setForm({ ...form, trialId: e.target.value })}>
            <option value="">Select study...</option>
            {trials.map((t) => (
              <option key={t.id} value={t.id}>{t.trialCode} — {t.trialTitle}</option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label className="form-label">Research Site <span className="required">*</span></label>
          <select className="form-select" value={form.siteId} onChange={(e) => setForm({ ...form, siteId: e.target.value })}>
            <option value="">Select site...</option>
            {sites.map((s) => (
              <option key={s.id} value={s.id}>{s.siteCode} — {s.siteName}</option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label className="form-label">Age (0–120) <span className="required">*</span></label>
          <input type="number" min="0" max="120" className="form-input" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} />
        </div>
        <div className="form-field">
          <label className="form-label">Sex</label>
          <select className="form-select" value={form.sex} onChange={(e) => setForm({ ...form, sex: e.target.value })}>
            <option value="Female">Female</option>
            <option value="Male">Male</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <div className="form-field">
          <label className="form-label">Enrollment Date</label>
          <input type="date" className="form-input" value={form.enrollmentDate} onChange={(e) => setForm({ ...form, enrollmentDate: e.target.value })} />
        </div>
        <div className="form-field">
          <label className="form-label">Medical History Score (0–50)</label>
          <input type="number" min="0" max="50" className="form-input" value={form.medicalHistoryScore} onChange={(e) => setForm({ ...form, medicalHistoryScore: e.target.value })} />
        </div>
        <div className="form-field">
          <label className="form-label">Current Medication Risk</label>
          <select className="form-select" value={form.currentMedicationRisk} onChange={(e) => setForm({ ...form, currentMedicationRisk: e.target.value })}>
            <option value={0}>0 — No baseline med risk</option>
            <option value={1}>1 — Concurrent risk present</option>
          </select>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
        <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving...' : initialData ? 'Update participant' : 'Enroll participant'}
        </button>
      </div>
    </form>
  );
}
