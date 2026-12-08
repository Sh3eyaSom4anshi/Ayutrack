import React, { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import SearchBar from '../../components/common/SearchBar';
import FilterDropdown from '../../components/common/FilterDropdown';
import Modal from '../../components/common/Modal';
import ErrorMessage from '../../components/feedback/ErrorMessage';
import ParticipantStats from './components/ParticipantStats';
import ParticipantTable from './components/ParticipantTable';
import ParticipantForm from './components/ParticipantForm';
import ParticipantDetails from './components/ParticipantDetails';
import { participantService } from '../../services/participantService';
import { trialService } from '../../services/trialService';
import { siteService } from '../../services/siteService';
import { usePagination } from '../../hooks/usePagination';
import { usePermissions } from '../../hooks/usePermissions';
import { useNotifications } from '../../context/NotificationContext';
import { ENROLLMENT_STATUSES, STATUS_LABELS } from '../../utils/constants';
import { extractApiErrorMessage } from '../../utils/validators';
import './Participants.css';

export default function Participants() {
  const { canManageParticipants, canRunAiPredictions } = usePermissions();
  const { notify } = useNotifications();
  const pagination = usePagination(12);

  const [participants, setParticipants] = useState([]);
  const [trials, setTrials] = useState([]);
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [trialFilter, setTrialFilter] = useState('');
  const [siteFilter, setSiteFilter] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadLookups = useCallback(async () => {
    const [tRes, sRes] = await Promise.all([
      trialService.list({ page: 0, size: 100 }).catch(() => ({ items: [] })),
      siteService.list({ page: 0, size: 100 }).catch(() => ({ items: [] })),
    ]);
    setTrials(tRes?.items || []);
    setSites(sRes?.items || []);
  }, []);

  const loadParticipants = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await participantService.list({
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        trialId: trialFilter || undefined,
        siteId: siteFilter || undefined,
        page: pagination.page,
        size: pagination.size,
      });
      setParticipants(res?.items || []);
      pagination.applyPageResponse(res);
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, trialFilter, siteFilter, pagination.page, pagination.size]);

  useEffect(() => {
    loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    loadParticipants();
  }, [loadParticipants]);

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (editing) {
        await participantService.update(editing.id, payload);
        notify.success('Participant updated', `${payload.participantCode} saved`);
      } else {
        await participantService.create(payload);
        notify.success('Participant enrolled', `${payload.participantCode} registered`);
      }
      setFormOpen(false);
      setEditing(null);
      loadParticipants();
    } catch (err) {
      notify.error('Save failed', extractApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="participants-page">
      <PageHeader
        kicker="ENROLMENT"
        title="Participants"
        subtitle="Pseudonymous participant identifiers only — no direct personal identifiable information is stored."
        actions={
          canManageParticipants && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus size={15} />
              <span>Enroll participant</span>
            </button>
          )
        }
      />

      <ErrorMessage message={error} onRetry={loadParticipants} />

      <ParticipantStats participants={participants} total={pagination.totalElements} />

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Participant register</h3>
            <p className="card-subtitle">Filter by study, site, or enrollment lifecycle stage</p>
          </div>
        </div>

        <div className="toolbar-row">
          <SearchBar
            value={search}
            onChange={(v) => {
              setSearch(v);
              pagination.resetPage();
            }}
            placeholder="Search participant code..."
          />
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
              label="Site"
              value={siteFilter}
              onChange={(v) => {
                setSiteFilter(v);
                pagination.resetPage();
              }}
              options={sites.map((s) => ({ value: String(s.id), label: s.siteCode }))}
            />
            <FilterDropdown
              label="Status"
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                pagination.resetPage();
              }}
              options={ENROLLMENT_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] || s }))}
            />
          </div>
        </div>

        <ParticipantTable
          participants={participants}
          loading={loading}
          pagination={pagination}
          onPageChange={pagination.setPage}
          onSelect={(row) => setSelected(row)}
          onEdit={(row) => {
            setEditing(row);
            setFormOpen(true);
          }}
          canEdit={canManageParticipants}
        />
      </div>

      <Modal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        title={editing ? `Edit ${editing.participantCode}` : 'Enroll pseudonymous participant'}
        size="lg"
      >
        <ParticipantForm
          initialData={editing}
          trials={trials}
          sites={sites}
          submitting={saving}
          onCancel={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSubmit={handleSave}
        />
      </Modal>

      <ParticipantDetails
        participant={selected}
        onClose={() => setSelected(null)}
        onEdit={(p) => {
          setSelected(null);
          setEditing(p);
          setFormOpen(true);
        }}
        canManage={canManageParticipants}
        canRunAi={canRunAiPredictions}
      />
    </div>
  );
}
