import React, { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import FilterDropdown from '../../components/common/FilterDropdown';
import Modal from '../../components/common/Modal';
import ErrorMessage from '../../components/feedback/ErrorMessage';
import SafetyStats from './components/SafetyStats';
import SafetyEventTable from './components/SafetyEventTable';
import SafetyEventForm from './components/SafetyEventForm';
import SafetyWorkflow from './components/SafetyWorkflow';
import { safetyService } from '../../services/safetyService';
import { trialService } from '../../services/trialService';
import { participantService } from '../../services/participantService';
import { usePagination } from '../../hooks/usePagination';
import { usePermissions } from '../../hooks/usePermissions';
import { useNotifications } from '../../context/NotificationContext';
import { EVENT_SEVERITIES, EVENT_STATUSES, STATUS_LABELS } from '../../utils/constants';
import { extractApiErrorMessage } from '../../utils/validators';
import './Pharmacovigilance.css';

export default function Pharmacovigilance() {
  const { canManageSafetyEvents, canAssessCausality } = usePermissions();
  const { notify } = useNotifications();
  const pagination = usePagination(12);

  const [events, setEvents] = useState([]);
  const [trials, setTrials] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [trialFilter, setTrialFilter] = useState('');
  const [seriousFilter, setSeriousFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadLookups = useCallback(async () => {
    const [tRes, pRes, prRes] = await Promise.all([
      trialService.list({ page: 0, size: 100 }).catch(() => ({ items: [] })),
      participantService.list({ page: 0, size: 100 }).catch(() => ({ items: [] })),
      safetyService.listProducts({ page: 0, size: 100 }).catch(() => ({ items: [] })),
    ]);
    setTrials(tRes?.items || []);
    setParticipants(pRes?.items || []);
    setProducts(prRes?.items || []);
  }, []);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await safetyService.listAdverseEvents({
        trialId: trialFilter || undefined,
        serious: seriousFilter === '' ? undefined : seriousFilter,
        severity: severityFilter || undefined,
        status: statusFilter || undefined,
        page: pagination.page,
        size: pagination.size,
      });
      setEvents(res?.items || []);
      pagination.applyPageResponse(res);
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [trialFilter, seriousFilter, severityFilter, statusFilter, pagination.page, pagination.size]);

  useEffect(() => {
    loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleSaveEvent = async (payload) => {
    setSaving(true);
    try {
      if (editing) {
        await safetyService.updateAdverseEvent(editing.id, payload);
        notify.success('Safety event updated', `${payload.eventCode} saved`);
      } else {
        await safetyService.createAdverseEvent(payload);
        notify.success('Adverse event logged', `${payload.eventCode} recorded`);
      }
      setFormOpen(false);
      setEditing(null);
      loadEvents();
    } catch (err) {
      notify.error('Save failed', extractApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pv-page">
      <PageHeader
        kicker="SAFETY & CAUSALITY"
        title="Pharmacovigilance"
        subtitle="AE/SAE case tracking, expedited reporting deadlines, and append-only investigator causality assessments."
        actions={
          canManageSafetyEvents && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus size={15} />
              <span>Report AE / SAE</span>
            </button>
          )
        }
      />

      <ErrorMessage message={error} onRetry={loadEvents} />

      <SafetyStats events={events} total={pagination.totalElements} />

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Adverse event &amp; SAE line listing</h3>
            <p className="card-subtitle">Click an event to inspect details and append WHO-UMC / Naranjo causality assessments</p>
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
              label="Seriousness"
              value={seriousFilter}
              onChange={(v) => {
                setSeriousFilter(v);
                pagination.resetPage();
              }}
              options={[
                { value: 'true', label: 'SAE Only' },
                { value: 'false', label: 'Non-Serious AE' },
              ]}
            />
            <FilterDropdown
              label="Severity"
              value={severityFilter}
              onChange={(v) => {
                setSeverityFilter(v);
                pagination.resetPage();
              }}
              options={EVENT_SEVERITIES.map((s) => ({ value: s, label: STATUS_LABELS[s] || s }))}
            />
            <FilterDropdown
              label="Status"
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                pagination.resetPage();
              }}
              options={EVENT_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] || s }))}
            />
          </div>
        </div>

        <SafetyEventTable
          events={events}
          loading={loading}
          pagination={pagination}
          onPageChange={pagination.setPage}
          onSelect={(ev) => setSelectedEvent(ev)}
          onEdit={(ev) => {
            setEditing(ev);
            setFormOpen(true);
          }}
          canEdit={canManageSafetyEvents}
        />
      </div>

      <Modal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        title={editing ? `Edit ${editing.eventCode}` : 'Log adverse event / SAE'}
        size="lg"
      >
        <SafetyEventForm
          initialData={editing}
          participants={participants}
          submitting={saving}
          onCancel={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSubmit={handleSaveEvent}
        />
      </Modal>

      <SafetyWorkflow
        event={selectedEvent}
        products={products}
        canAssess={canAssessCausality}
        onClose={() => setSelectedEvent(null)}
        onEdit={(ev) => {
          setSelectedEvent(null);
          setEditing(ev);
          setFormOpen(true);
        }}
        canEdit={canManageSafetyEvents}
      />
    </div>
  );
}
