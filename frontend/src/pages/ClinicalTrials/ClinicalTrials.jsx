import React, { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Modal from '../../components/common/Modal';
import ErrorMessage from '../../components/feedback/ErrorMessage';
import TrialStats from './components/TrialStats';
import TrialFilters from './components/TrialFilters';
import TrialTable from './components/TrialTable';
import TrialForm from './components/TrialForm';
import TrialDetails from './components/TrialDetails';
import { trialService } from '../../services/trialService';
import { usePagination } from '../../hooks/usePagination';
import { usePermissions } from '../../hooks/usePermissions';
import { useNotifications } from '../../context/NotificationContext';
import { extractApiErrorMessage } from '../../utils/validators';
import './ClinicalTrials.css';

export default function ClinicalTrials() {
  const { canManageTrials, canDeleteTrials, canRunAiPredictions } = usePermissions();
  const { notify } = useNotifications();
  const pagination = usePagination(10);

  const [trials, setTrials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [phaseFilter, setPhaseFilter] = useState('');
  const [sortBy, setSortBy] = useState('id');
  const [sortDir, setSortDir] = useState('DESC');

  const [formOpen, setFormOpen] = useState(false);
  const [editingTrial, setEditingTrial] = useState(null);
  const [selectedTrial, setSelectedTrial] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchTrials = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await trialService.list({
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        phase: phaseFilter || undefined,
        page: pagination.page,
        size: pagination.size,
        sortBy,
        direction: sortDir,
      });
      setTrials(res?.items || []);
      pagination.applyPageResponse(res);
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, phaseFilter, pagination.page, pagination.size, sortBy, sortDir]);

  useEffect(() => {
    fetchTrials();
  }, [fetchTrials]);

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (editingTrial) {
        await trialService.update(editingTrial.id, payload);
        notify.success('Trial updated', `${payload.trialCode} saved successfully`);
      } else {
        await trialService.create(payload);
        notify.success('Trial created', `${payload.trialCode} added to registry`);
      }
      setFormOpen(false);
      setEditingTrial(null);
      fetchTrials();
    } catch (err) {
      notify.error('Save failed', extractApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (trial) => {
    try {
      await trialService.deactivate(trial.id);
      notify.info('Trial deactivated', `${trial.trialCode} marked inactive`);
      setSelectedTrial(null);
      fetchTrials();
    } catch (err) {
      notify.error('Action failed', extractApiErrorMessage(err));
    }
  };

  return (
    <div className="clinical-trials-page">
      <PageHeader
        kicker="REGISTRY"
        title="Clinical trials"
        subtitle={`${pagination.totalElements} studies registered across active research protocols.`}
        actions={
          canManageTrials && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingTrial(null);
                setFormOpen(true);
              }}
            >
              <Plus size={15} />
              <span>New trial</span>
            </button>
          )
        }
      />

      <ErrorMessage message={error} onRetry={fetchTrials} />

      <TrialStats trials={trials} total={pagination.totalElements} />

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Study portfolio</h3>
            <p className="card-subtitle">Select a study to inspect sites, treatment arms, and AI risk forecasts</p>
          </div>
        </div>

        <TrialFilters
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            pagination.resetPage();
          }}
          status={statusFilter}
          onStatusChange={(val) => {
            setStatusFilter(val);
            pagination.resetPage();
          }}
          phase={phaseFilter}
          onPhaseChange={(val) => {
            setPhaseFilter(val);
            pagination.resetPage();
          }}
        />

        <TrialTable
          trials={trials}
          loading={loading}
          sortBy={sortBy}
          sortDirection={sortDir}
          onSortChange={(col, dir) => {
            setSortBy(col);
            setSortDir(dir);
          }}
          pagination={pagination}
          onPageChange={pagination.setPage}
          onSelect={(trial) => setSelectedTrial(trial)}
          onEdit={(trial) => {
            setEditingTrial(trial);
            setFormOpen(true);
          }}
          canEdit={canManageTrials}
        />
      </div>

      <Modal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingTrial(null);
        }}
        title={editingTrial ? `Edit ${editingTrial.trialCode}` : 'Register new clinical trial'}
        subtitle="Provide protocol identifiers, timeline, and enrollment targets."
        size="lg"
      >
        <TrialForm
          initialData={editingTrial}
          submitting={saving}
          onCancel={() => {
            setFormOpen(false);
            setEditingTrial(null);
          }}
          onSubmit={handleSave}
        />
      </Modal>

      <TrialDetails
        trial={selectedTrial}
        onClose={() => setSelectedTrial(null)}
        onEdit={(trial) => {
          setSelectedTrial(null);
          setEditingTrial(trial);
          setFormOpen(true);
        }}
        onDeactivate={handleDeactivate}
        canManage={canManageTrials}
        canDelete={canDeleteTrials}
        canRunAi={canRunAiPredictions}
        onRefreshList={fetchTrials}
      />
    </div>
  );
}
