import React, { useCallback, useEffect, useState } from 'react';
import { Plus, CalendarDays, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import FilterDropdown from '../../components/common/FilterDropdown';
import Modal from '../../components/common/Modal';
import ErrorMessage from '../../components/feedback/ErrorMessage';
import VisitCalendar from './components/VisitCalendar';
import VisitTable from './components/VisitTable';
import VisitDetails from './components/VisitDetails';
import { visitService } from '../../services/visitService';
import { trialService } from '../../services/trialService';
import { participantService } from '../../services/participantService';
import { usePagination } from '../../hooks/usePagination';
import { usePermissions } from '../../hooks/usePermissions';
import { useNotifications } from '../../context/NotificationContext';
import { VISIT_STATUSES, STATUS_LABELS } from '../../utils/constants';
import { extractApiErrorMessage, isRequired } from '../../utils/validators';
import './Visits.css';

const EMPTY_VISIT = {
  visitCode: '',
  participantId: '',
  visitNumber: 1,
  visitType: 'Follow-up',
  scheduledDate: new Date().toISOString().slice(0, 10),
  actualDate: '',
  visitStatus: 'SCHEDULED',
  notes: '',
};

export default function Visits() {
  const { canManageVisits } = usePermissions();
  const { notify } = useNotifications();
  const pagination = usePagination(12);

  const [visits, setVisits] = useState([]);
  const [trials, setTrials] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [trialFilter, setTrialFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [viewMode, setViewMode] = useState('table');

  const [selectedVisit, setSelectedVisit] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_VISIT);
  const [saving, setSaving] = useState(false);

  const loadLookups = useCallback(async () => {
    const [tRes, pRes] = await Promise.all([
      trialService.list({ page: 0, size: 100 }).catch(() => ({ items: [] })),
      participantService.list({ page: 0, size: 100 }).catch(() => ({ items: [] })),
    ]);
    setTrials(tRes?.items || []);
    setParticipants(pRes?.items || []);
  }, []);

  const loadVisits = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await visitService.list({
        trialId: trialFilter || undefined,
        status: statusFilter || undefined,
        page: pagination.page,
        size: pagination.size,
      });
      setVisits(res?.items || []);
      pagination.applyPageResponse(res);
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [trialFilter, statusFilter, pagination.page, pagination.size]);

  useEffect(() => {
    loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    loadVisits();
  }, [loadVisits]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_VISIT,
      participantId: participants[0]?.id ? String(participants[0].id) : '',
    });
    setFormOpen(true);
  };

  const openEdit = (v) => {
    setEditing(v);
    setForm({
      visitCode: v.visitCode || '',
      participantId: v.participantId ? String(v.participantId) : '',
      visitNumber: v.visitNumber ?? 1,
      visitType: v.visitType || 'Follow-up',
      scheduledDate: v.scheduledDate ? v.scheduledDate.slice(0, 10) : '',
      actualDate: v.actualDate ? v.actualDate.slice(0, 10) : '',
      visitStatus: v.visitStatus || 'SCHEDULED',
      notes: v.notes || '',
    });
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!isRequired(form.visitCode) || !form.participantId || !isRequired(form.scheduledDate)) {
      notify.error('Validation', 'Visit code, participant, and scheduled date are required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        visitCode: form.visitCode.trim(),
        participantId: Number(form.participantId),
        visitNumber: Number(form.visitNumber) || 1,
        actualDate: form.actualDate || null,
      };
      if (editing) {
        await visitService.update(editing.id, payload);
        notify.success('Visit updated', `${payload.visitCode} saved`);
      } else {
        await visitService.create(payload);
        notify.success('Visit scheduled', `${payload.visitCode} logged`);
      }
      setFormOpen(false);
      loadVisits();
    } catch (err) {
      notify.error('Save failed', extractApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const completedCount = visits.filter((v) => v.visitStatus === 'COMPLETED').length;
  const scheduledCount = visits.filter((v) => v.visitStatus === 'SCHEDULED').length;
  const overdueCount = visits.filter((v) => ['OVERDUE', 'MISSED'].includes(v.visitStatus)).length;

  return (
    <div className="visits-page">
      <PageHeader
        kicker="SCHEDULE & ADHERENCE"
        title="Visits"
        subtitle="Track protocol visit windows, completed clinic encounters, and overdue follow-ups."
        actions={
          <>
            <div className="tab-pills">
              <button type="button" className={`tab-pill ${viewMode === 'table' ? 'active' : ''}`} onClick={() => setViewMode('table')}>
                Table
              </button>
              <button type="button" className={`tab-pill ${viewMode === 'calendar' ? 'active' : ''}`} onClick={() => setViewMode('calendar')}>
                Calendar
              </button>
            </div>
            {canManageVisits && (
              <button type="button" className="btn btn-primary" onClick={openCreate}>
                <Plus size={15} />
                <span>Log visit</span>
              </button>
            )}
          </>
        }
      />

      <ErrorMessage message={error} onRetry={loadVisits} />

      <div className="stats-grid">
        <StatCard label="Total Visits" value={pagination.totalElements || visits.length} caption="Protocol encounters" accent="blue" icon={CalendarDays} />
        <StatCard label="Completed" value={completedCount} caption="Within visit window" tone="teal" accent="teal" icon={CheckCircle2} />
        <StatCard label="Scheduled" value={scheduledCount} caption="Upcoming appointments" accent="blue" icon={Clock} />
        <StatCard label="Overdue / Missed" value={overdueCount} caption="Requires follow-up" tone={overdueCount > 0 ? 'amber' : 'neutral'} accent="amber" icon={AlertTriangle} />
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">{viewMode === 'calendar' ? 'Visit calendar' : 'Visit register'}</h3>
            <p className="card-subtitle">Filter by trial or visit adherence status</p>
          </div>
        </div>

        <div className="toolbar-row">
          <div className="toolbar-filters">
            <FilterDropdown
              label="Study"
              value={trialFilter}
              onChange={(v) => {
                setTrialFilter(v);
                pagination.resetPage();
              }}
              options={trials.map((t) => ({ value: String(t.id), label: t.trialCode }))}
            />
            <FilterDropdown
              label="Status"
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                pagination.resetPage();
              }}
              options={VISIT_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] || s }))}
            />
          </div>
        </div>

        {viewMode === 'calendar' ? (
          <div className="card-body">
            <VisitCalendar visits={visits} onSelectVisit={setSelectedVisit} />
          </div>
        ) : (
          <VisitTable
            visits={visits}
            loading={loading}
            pagination={pagination}
            onPageChange={pagination.setPage}
            onSelect={setSelectedVisit}
            onEdit={openEdit}
            canEdit={canManageVisits}
          />
        )}
      </div>

      <Modal isOpen={formOpen} onClose={() => setFormOpen(false)} title={editing ? `Edit ${editing.visitCode}` : 'Record / schedule visit'} size="md">
        <form onSubmit={handleSave}>
          <div className="form-grid">
            <div className="form-field">
              <label className="form-label">Visit Code <span className="required">*</span></label>
              <input className="form-input mono" value={form.visitCode} onChange={(e) => setForm({ ...form, visitCode: e.target.value })} placeholder="VIS_001" />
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
              <label className="form-label">Visit Number</label>
              <input type="number" min="1" className="form-input" value={form.visitNumber} onChange={(e) => setForm({ ...form, visitNumber: e.target.value })} />
            </div>
            <div className="form-field">
              <label className="form-label">Visit Type</label>
              <input className="form-input" value={form.visitType} onChange={(e) => setForm({ ...form, visitType: e.target.value })} placeholder="Screening / Baseline / Day 30" />
            </div>
            <div className="form-field">
              <label className="form-label">Scheduled Date <span className="required">*</span></label>
              <input type="date" className="form-input" value={form.scheduledDate} onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })} />
            </div>
            <div className="form-field">
              <label className="form-label">Actual Date</label>
              <input type="date" className="form-input" value={form.actualDate} onChange={(e) => setForm({ ...form, actualDate: e.target.value })} />
            </div>
            <div className="form-field form-field-full">
              <label className="form-label">Status</label>
              <select className="form-select" value={form.visitStatus} onChange={(e) => setForm({ ...form, visitStatus: e.target.value })}>
                {VISIT_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="form-field form-field-full">
              <label className="form-label">Clinical Notes</label>
              <textarea className="form-textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setFormOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save visit'}</button>
          </div>
        </form>
      </Modal>

      <VisitDetails
        visit={selectedVisit}
        onClose={() => setSelectedVisit(null)}
        onEdit={(v) => {
          setSelectedVisit(null);
          openEdit(v);
        }}
        canEdit={canManageVisits}
      />
    </div>
  );
}
