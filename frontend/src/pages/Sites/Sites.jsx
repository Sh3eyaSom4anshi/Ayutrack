import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Link2 } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import SearchBar from '../../components/common/SearchBar';
import Modal from '../../components/common/Modal';
import ErrorMessage from '../../components/feedback/ErrorMessage';
import SiteStats from './components/SiteStats';
import SitePerformance from './components/SitePerformance';
import SiteTable from './components/SiteTable';
import SiteDetails from './components/SiteDetails';
import { siteService } from '../../services/siteService';
import { trialService } from '../../services/trialService';
import { usePagination } from '../../hooks/usePagination';
import { usePermissions } from '../../hooks/usePermissions';
import { useNotifications } from '../../context/NotificationContext';
import { SITE_STATUSES } from '../../utils/constants';
import { extractApiErrorMessage, isRequired } from '../../utils/validators';
import './Sites.css';

const EMPTY_SITE = {
  siteCode: '',
  siteName: '',
  tier: 'Tier 1',
  qualityScore: 0.85,
  activeInvestigators: 1,
  city: '',
  state: '',
  country: 'India',
  principalInvestigator: '',
  contactEmail: '',
  contactPhone: '',
  siteStatus: 'ACTIVE',
};

export default function Sites() {
  const { canManageSites, canDeleteSites } = usePermissions();
  const { notify } = useNotifications();
  const pagination = usePagination(10);

  const [sites, setSites] = useState([]);
  const [trials, setTrials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [selectedSite, setSelectedSite] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingSite, setEditingSite] = useState(null);
  const [form, setForm] = useState(EMPTY_SITE);
  const [saving, setSaving] = useState(false);

  const [assignOpen, setAssignOpen] = useState(false);
  const [assignForm, setAssignForm] = useState({ trialId: '', siteId: '', plannedParticipants: 50 });

  const loadSites = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sitesPage, trialsPage] = await Promise.all([
        siteService.list({
          search: search.trim() || undefined,
          page: pagination.page,
          size: pagination.size,
        }),
        trialService.list({ page: 0, size: 100 }).catch(() => ({ items: [] })),
      ]);
      setSites(sitesPage?.items || []);
      pagination.applyPageResponse(sitesPage);
      setTrials(trialsPage?.items || []);
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, pagination.page, pagination.size]);

  useEffect(() => {
    loadSites();
  }, [loadSites]);

  const openCreate = () => {
    setEditingSite(null);
    setForm(EMPTY_SITE);
    setFormOpen(true);
  };

  const openEdit = (site) => {
    setEditingSite(site);
    setForm({
      siteCode: site.siteCode || '',
      siteName: site.siteName || '',
      tier: site.tier || 'Tier 1',
      qualityScore: site.qualityScore ?? 0.85,
      activeInvestigators: site.activeInvestigators ?? 1,
      city: site.city || '',
      state: site.state || '',
      country: site.country || 'India',
      principalInvestigator: site.principalInvestigator || '',
      contactEmail: site.contactEmail || '',
      contactPhone: site.contactPhone || '',
      siteStatus: site.siteStatus || 'ACTIVE',
    });
    setFormOpen(true);
  };

  const handleSaveSite = async (e) => {
    e.preventDefault();
    if (!isRequired(form.siteCode) || !isRequired(form.siteName)) {
      notify.error('Validation', 'Site code and site name are required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        siteCode: form.siteCode.trim(),
        siteName: form.siteName.trim(),
        qualityScore: Number(form.qualityScore),
        activeInvestigators: Number(form.activeInvestigators) || 0,
        contactEmail: form.contactEmail || null,
      };
      if (editingSite) {
        await siteService.update(editingSite.id, payload);
        notify.success('Site updated', `${payload.siteCode} updated`);
      } else {
        await siteService.create(payload);
        notify.success('Site created', `${payload.siteCode} registered`);
      }
      setFormOpen(false);
      loadSites();
    } catch (err) {
      notify.error('Save failed', extractApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSite = async (site) => {
    try {
      await siteService.delete(site.id);
      notify.info('Site deleted', `${site.siteCode} removed`);
      setSelectedSite(null);
      loadSites();
    } catch (err) {
      notify.error('Cannot delete site', extractApiErrorMessage(err));
    }
  };

  const handleAssignSite = async (e) => {
    e.preventDefault();
    if (!assignForm.trialId || !assignForm.siteId) {
      notify.error('Selection required', 'Choose both a trial and a site.');
      return;
    }
    setSaving(true);
    try {
      await siteService.assignToTrial(assignForm.trialId, assignForm.siteId, {
        plannedParticipants: Number(assignForm.plannedParticipants) || 0,
        enrolledParticipants: 0,
        siteStatus: 'ACTIVE',
      });
      notify.success('Site linked', 'Research site associated with clinical trial.');
      setAssignOpen(false);
      loadSites();
    } catch (err) {
      notify.error('Link failed', extractApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="sites-page">
      <PageHeader
        kicker="NETWORK"
        title="Research sites"
        subtitle={`${pagination.totalElements} clinical trial centers and Ayurveda hospital nodes.`}
        actions={
          canManageSites && (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setAssignForm({
                    trialId: trials[0]?.id ? String(trials[0].id) : '',
                    siteId: sites[0]?.id ? String(sites[0].id) : '',
                    plannedParticipants: 50,
                  });
                  setAssignOpen(true);
                }}
              >
                <Link2 size={14} />
                <span>Assign to trial</span>
              </button>
              <button type="button" className="btn btn-primary" onClick={openCreate}>
                <Plus size={15} />
                <span>New site</span>
              </button>
            </>
          )
        }
      />

      <ErrorMessage message={error} onRetry={loadSites} />

      <SiteStats sites={sites} total={pagination.totalElements} />

      <div className="sites-layout-grid">
        <SitePerformance sites={sites} />
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Site directory</h3>
            <p className="card-subtitle">Quality scores, principal investigators, and activation status</p>
          </div>
        </div>

        <div className="toolbar-row">
          <SearchBar
            value={search}
            onChange={(v) => {
              setSearch(v);
              pagination.resetPage();
            }}
            placeholder="Search by site code, name, city or PI..."
          />
        </div>

        <SiteTable
          sites={sites}
          loading={loading}
          pagination={pagination}
          onPageChange={pagination.setPage}
          onSelect={(site) => setSelectedSite(site)}
          onEdit={openEdit}
          canEdit={canManageSites}
        />
      </div>

      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingSite ? `Edit ${editingSite.siteCode}` : 'Register research site'}
        size="lg"
      >
        <form onSubmit={handleSaveSite}>
          <div className="form-grid">
            <div className="form-field">
              <label className="form-label">Site Code <span className="required">*</span></label>
              <input className="form-input mono" value={form.siteCode} onChange={(e) => setForm({ ...form, siteCode: e.target.value })} placeholder="SITE_001" />
            </div>
            <div className="form-field">
              <label className="form-label">Site Name <span className="required">*</span></label>
              <input className="form-input" value={form.siteName} onChange={(e) => setForm({ ...form, siteName: e.target.value })} placeholder="AIIA New Delhi" />
            </div>
            <div className="form-field">
              <label className="form-label">Tier</label>
              <select className="form-select" value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })}>
                <option value="Tier 1">Tier 1</option>
                <option value="Tier 2">Tier 2</option>
                <option value="Tier 3">Tier 3</option>
              </select>
            </div>
            <div className="form-field">
              <label className="form-label">Status</label>
              <select className="form-select" value={form.siteStatus} onChange={(e) => setForm({ ...form, siteStatus: e.target.value })}>
                {SITE_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label className="form-label">Principal Investigator</label>
              <input className="form-input" value={form.principalInvestigator} onChange={(e) => setForm({ ...form, principalInvestigator: e.target.value })} />
            </div>
            <div className="form-field">
              <label className="form-label">Quality Score (0–1)</label>
              <input type="number" step="0.01" min="0" max="1" className="form-input" value={form.qualityScore} onChange={(e) => setForm({ ...form, qualityScore: e.target.value })} />
            </div>
            <div className="form-field">
              <label className="form-label">City</label>
              <input className="form-input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div className="form-field">
              <label className="form-label">State</label>
              <input className="form-input" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
            </div>
            <div className="form-field">
              <label className="form-label">Contact Email</label>
              <input type="email" className="form-input" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
            </div>
            <div className="form-field">
              <label className="form-label">Active Investigators</label>
              <input type="number" min="0" className="form-input" value={form.activeInvestigators} onChange={(e) => setForm({ ...form, activeInvestigators: e.target.value })} />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setFormOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save site'}</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={assignOpen} onClose={() => setAssignOpen(false)} title="Assign site to clinical trial" size="md">
        <form onSubmit={handleAssignSite}>
          <div className="form-grid">
            <div className="form-field form-field-full">
              <label className="form-label">Clinical Trial</label>
              <select className="form-select" value={assignForm.trialId} onChange={(e) => setAssignForm({ ...assignForm, trialId: e.target.value })}>
                <option value="">Select trial...</option>
                {trials.map((t) => (
                  <option key={t.id} value={t.id}>{t.trialCode} — {t.trialTitle}</option>
                ))}
              </select>
            </div>
            <div className="form-field form-field-full">
              <label className="form-label">Research Site</label>
              <select className="form-select" value={assignForm.siteId} onChange={(e) => setAssignForm({ ...assignForm, siteId: e.target.value })}>
                <option value="">Select site...</option>
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>{s.siteCode} — {s.siteName}</option>
                ))}
              </select>
            </div>
            <div className="form-field form-field-full">
              <label className="form-label">Planned Participants at Site</label>
              <input type="number" min="0" className="form-input" value={assignForm.plannedParticipants} onChange={(e) => setAssignForm({ ...assignForm, plannedParticipants: e.target.value })} />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setAssignOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Linking...' : 'Assign site'}</button>
          </div>
        </form>
      </Modal>

      <SiteDetails
        site={selectedSite}
        onClose={() => setSelectedSite(null)}
        onEdit={(s) => {
          setSelectedSite(null);
          openEdit(s);
        }}
        onDelete={handleDeleteSite}
        canManage={canManageSites}
        canDelete={canDeleteSites}
      />
    </div>
  );
}
