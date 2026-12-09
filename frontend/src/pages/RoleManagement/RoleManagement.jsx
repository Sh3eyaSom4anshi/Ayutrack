import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  XCircle,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import Loading from '../../components/common/Loading';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/feedback/ErrorMessage';
import { adminService } from '../../services/adminService';
import { trialService } from '../../services/trialService';
import { siteService } from '../../services/siteService';
import { useNotifications } from '../../context/NotificationContext';
import { useAuth } from '../../hooks/useAuth';
import { REQUESTABLE_PROFESSIONAL_ROLES, ROLE_LABELS } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatDate';
import { extractApiErrorMessage } from '../../utils/validators';
import './RoleManagement.css';

const STATUS_TABS = [
  { key: 'PENDING', label: 'Pending' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'ALL', label: 'Request History' },
];

export default function RoleManagement() {
  const { notify } = useNotifications();
  const { user: currentUser, refreshProfile } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [requests, setRequests] = useState([]);
  const [summary, setSummary] = useState({
    pendingCount: 0,
    approvedCount: 0,
    rejectedCount: 0,
    totalCount: 0,
  });

  const [statusTab, setStatusTab] = useState('PENDING');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  // Confirmation modal state
  const [reviewModal, setReviewModal] = useState(null); // { action: 'approve' | 'reject', item }
  const [reviewComments, setReviewComments] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Record-level Trial/Site Assignment modal state
  const [scopeModalUser, setScopeModalUser] = useState(null);
  const [allTrials, setAllTrials] = useState([]);
  const [allSites, setAllSites] = useState([]);
  const [selectedTrialIds, setSelectedTrialIds] = useState([]);
  const [selectedSiteIds, setSelectedSiteIds] = useState([]);
  const [loadingScope, setLoadingScope] = useState(false);
  const [savingScope, setSavingScope] = useState(false);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.listRoleRequests({
        status: statusTab === 'ALL' ? undefined : statusTab,
        requestedRole: roleFilter === 'ALL' ? undefined : roleFilter,
        search: search.trim() || undefined,
      });
      setRequests(res?.items || []);
      if (res?.summary) {
        setSummary(res.summary);
      }
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusTab, roleFilter, search]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const openReviewDialog = (action, item) => {
    setReviewModal({ action, item });
    setReviewComments('');
  };

  const handleConfirmReview = async (e) => {
    e.preventDefault();
    if (!reviewModal) return;
    const { action, item } = reviewModal;
    setSubmittingReview(true);
    try {
      if (action === 'approve') {
        await adminService.approveRoleRequest(item.id, reviewComments);
        notify.success(
          'Role request approved',
          `${item.fullName} assigned ${ROLE_LABELS[item.requestedRole] || item.requestedRole}`
        );
        if (currentUser?.id === item.userId) {
          await refreshProfile();
        }
      } else {
        await adminService.rejectRoleRequest(item.id, reviewComments);
        notify.info(
          'Role request rejected',
          `Request from ${item.fullName} for ${ROLE_LABELS[item.requestedRole] || item.requestedRole} was rejected.`
        );
      }
      setReviewModal(null);
      setReviewComments('');
      await loadRequests();
    } catch (err) {
      notify.error('Review failed', extractApiErrorMessage(err));
    } finally {
      setSubmittingReview(false);
    }
  };

  const openScopeModal = async (item) => {
    setScopeModalUser(item);
    setLoadingScope(true);
    try {
      const [trialsRes, sitesRes, assignRes] = await Promise.all([
        trialService.list({ page: 0, size: 100 }).catch(() => ({ items: [] })),
        siteService.list({ page: 0, size: 100 }).catch(() => ({ items: [] })),
        adminService.getUserAssignments(item.userId),
      ]);
      setAllTrials(trialsRes?.items || []);
      setAllSites(sitesRes?.items || []);
      setSelectedTrialIds(assignRes?.trialIds || []);
      setSelectedSiteIds(assignRes?.siteIds || []);
    } catch (err) {
      notify.error('Unable to load assignments', extractApiErrorMessage(err));
      setScopeModalUser(null);
    } finally {
      setLoadingScope(false);
    }
  };

  const toggleId = (list, setList, id) => {
    setList((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSaveScope = async (e) => {
    e.preventDefault();
    if (!scopeModalUser) return;
    setSavingScope(true);
    try {
      await adminService.updateUserAssignments(scopeModalUser.userId, {
        trialIds: selectedTrialIds,
        siteIds: selectedSiteIds,
      });
      notify.success(
        'Access scope updated',
        `Saved ${selectedTrialIds.length} trial and ${selectedSiteIds.length} site assignment(s) for ${scopeModalUser.fullName}.`
      );
      setScopeModalUser(null);
    } catch (err) {
      notify.error('Save failed', extractApiErrorMessage(err));
    } finally {
      setSavingScope(false);
    }
  };

  const tabCounts = useMemo(
    () => ({
      PENDING: summary.pendingCount,
      APPROVED: summary.approvedCount,
      REJECTED: summary.rejectedCount,
      ALL: summary.totalCount,
    }),
    [summary]
  );

  return (
    <div className="role-mgmt-page">
      <PageHeader
        kicker="ACCESS GOVERNANCE"
        title="Role Management"
        subtitle="Review professional access requests, manage approval history, and configure trial/site record scopes."
        actions={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={loadRequests}
            disabled={loading}
          >
            <RefreshCw size={15} />
            <span>Refresh</span>
          </button>
        }
      />

      <div className="stats-grid">
        <StatCard
          label="Pending Requests"
          value={summary.pendingCount}
          caption="Awaiting administrator review"
          tone="amber"
          accent="amber"
          icon={Clock}
        />
        <StatCard
          label="Approved Requests"
          value={summary.approvedCount}
          caption="Elevated roles granted"
          tone="teal"
          accent="teal"
          icon={CheckCircle2}
        />
        <StatCard
          label="Rejected Requests"
          value={summary.rejectedCount}
          caption="Retained Viewer permissions"
          tone="danger"
          accent="danger"
          icon={XCircle}
        />
        <StatCard
          label="Total Audit History"
          value={summary.totalCount}
          caption="Recorded in user_role_requests"
          tone="neutral"
          accent="blue"
          icon={ShieldCheck}
        />
      </div>

      <ErrorMessage message={error} onRetry={loadRequests} />

      <section className="card">
        <div className="card-header role-mgmt-card-head">
          <div>
            <h3 className="card-title">Role Approval Queue &amp; History</h3>
            <p className="card-subtitle">
              All approvals and rejections are cryptographically logged to the immutable CTMS audit trail.
            </p>
          </div>

          <div className="tab-pills" role="tablist" aria-label="Filter role requests by status">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={statusTab === tab.key}
                className={`tab-pill ${statusTab === tab.key ? 'active' : ''}`}
                onClick={() => setStatusTab(tab.key)}
              >
                {tab.label} ({tabCounts[tab.key] ?? 0})
              </button>
            ))}
          </div>
        </div>

        <div className="toolbar-row">
          <div className="role-mgmt-search">
            <Search size={15} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by user name, username, or email..."
              aria-label="Search role requests"
            />
          </div>

          <div className="toolbar-filters">
            <select
              className="form-select role-mgmt-role-select"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              aria-label="Filter by requested role"
            >
              <option value="ALL">All Requested Roles</option>
              {REQUESTABLE_PROFESSIONAL_ROLES.map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role] || role}
                </option>
              ))}
            </select>

            {(search || roleFilter !== 'ALL') && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setSearch('');
                  setRoleFilter('ALL');
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <Loading text="Loading role requests..." />
        ) : requests.length === 0 ? (
          <EmptyState
            icon={UserCheck}
            title={`No ${statusTab === 'ALL' ? '' : statusTab.toLowerCase() + ' '}role requests`}
            message="Requests submitted during account creation or role elevation appear here."
          />
        ) : (
          <div className="role-mgmt-table-wrap">
            <table className="role-mgmt-table">
              <thead>
                <tr>
                  <th>Applicant</th>
                  <th>Current Role</th>
                  <th>Requested Role</th>
                  <th>Request Date</th>
                  <th>Status</th>
                  <th>Review Audit</th>
                  <th className="role-mgmt-actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="role-mgmt-user-name">{item.fullName}</div>
                      <div className="role-mgmt-user-meta">
                        <span className="mono">@{item.username}</span> &bull; {item.email}
                      </div>
                    </td>
                    <td>
                      <span className="role-mgmt-pill current">
                        {(item.currentRoles || ['VIEWER'])
                          .map((r) => ROLE_LABELS[r] || r)
                          .join(', ')}
                      </span>
                    </td>
                    <td>
                      <span className="role-mgmt-pill requested">
                        {ROLE_LABELS[item.requestedRole] || item.requestedRole}
                      </span>
                    </td>
                    <td className="tabular">{formatDateTime(item.createdAt)}</td>
                    <td>
                      <StatusBadge status={item.status} dot />
                    </td>
                    <td>
                      {item.status === 'PENDING' ? (
                        <span className="role-mgmt-muted">Awaiting review</span>
                      ) : (
                        <div className="role-mgmt-review-meta">
                          <div>
                            By <strong>{item.reviewedByFullName || item.reviewedByUsername || 'Admin'}</strong>
                          </div>
                          <div className="role-mgmt-muted">{formatDateTime(item.reviewedAt)}</div>
                          {item.reviewComments && (
                            <div className="role-mgmt-comment">&ldquo;{item.reviewComments}&rdquo;</div>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="role-mgmt-actions-col">
                      <div className="role-mgmt-row-actions">
                        {item.status === 'PENDING' && (
                          <>
                            <button
                              type="button"
                              className="btn btn-teal btn-sm"
                              onClick={() => openReviewDialog('approve', item)}
                            >
                              <CheckCircle2 size={13} />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => openReviewDialog('reject', item)}
                            >
                              <XCircle size={13} />
                              <span>Reject</span>
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openScopeModal(item)}
                          title="Assign trial and site record-level scopes"
                        >
                          <SlidersHorizontal size={13} />
                          <span>Scope</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Approve / Reject Confirmation Modal */}
      <Modal
        isOpen={Boolean(reviewModal)}
        onClose={() => !submittingReview && setReviewModal(null)}
        title={
          reviewModal?.action === 'approve'
            ? 'Confirm Role Approval'
            : 'Confirm Role Rejection'
        }
        subtitle={
          reviewModal
            ? `${reviewModal.item.fullName} (@${reviewModal.item.username})`
            : ''
        }
        size="md"
      >
        {reviewModal && (
          <form onSubmit={handleConfirmReview} className="role-mgmt-modal-form">
            <div className="detail-kv-grid">
              <div className="detail-kv">
                <div className="detail-kv-label">Email</div>
                <div className="detail-kv-value">{reviewModal.item.email}</div>
              </div>
              <div className="detail-kv">
                <div className="detail-kv-label">Current Role</div>
                <div className="detail-kv-value">
                  {(reviewModal.item.currentRoles || ['VIEWER'])
                    .map((r) => ROLE_LABELS[r] || r)
                    .join(', ')}
                </div>
              </div>
              <div className="detail-kv">
                <div className="detail-kv-label">Requested Role</div>
                <div className="detail-kv-value">
                  {ROLE_LABELS[reviewModal.item.requestedRole] || reviewModal.item.requestedRole}
                </div>
              </div>
            </div>

            <div className="role-mgmt-confirm-note">
              {reviewModal.action === 'approve'
                ? `Approving this request grants ${reviewModal.item.fullName} immediate ${ROLE_LABELS[reviewModal.item.requestedRole] || reviewModal.item.requestedRole} permissions and records the decision in the audit trail.`
                : `Rejecting this request keeps ${reviewModal.item.fullName} at Viewer permissions and records the rejection in the audit trail.`}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="review-comments">
                Administrator Review Comments (optional)
              </label>
              <textarea
                id="review-comments"
                className="form-textarea"
                maxLength={500}
                value={reviewComments}
                onChange={(e) => setReviewComments(e.target.value)}
                placeholder={
                  reviewModal.action === 'approve'
                    ? 'e.g., Credentials verified by clinical operations lead.'
                    : 'e.g., Please confirm institutional site assignment before re-applying.'
                }
              />
            </div>

            <div className="role-mgmt-modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setReviewModal(null)}
                disabled={submittingReview}
              >
                Cancel
              </button>
              <button
                type="submit"
                className={reviewModal.action === 'approve' ? 'btn btn-teal' : 'btn btn-danger'}
                disabled={submittingReview}
              >
                {submittingReview
                  ? 'Saving...'
                  : reviewModal.action === 'approve'
                    ? 'Confirm Approval'
                    : 'Confirm Rejection'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Trial & Site Record Scope Assignment Modal */}
      <Modal
        isOpen={Boolean(scopeModalUser)}
        onClose={() => !savingScope && setScopeModalUser(null)}
        title="Record-Level Access Scope"
        subtitle={
          scopeModalUser
            ? `Assign trials and research sites for ${scopeModalUser.fullName} (@${scopeModalUser.username})`
            : ''
        }
        size="lg"
      >
        {loadingScope ? (
          <Loading text="Loading user assignments..." />
        ) : (
          <form onSubmit={handleSaveScope} className="role-mgmt-modal-form">
            <p className="form-hint">
              Leave both lists empty to allow portfolio-wide access within the user&apos;s role.
              Selecting specific trials or sites enforces backend record-level isolation (HTTP 403 on unassigned records).
            </p>

            <div className="two-col-grid">
              <div className="role-mgmt-scope-box">
                <div className="role-mgmt-scope-title">
                  Assigned Clinical Trials ({selectedTrialIds.length})
                </div>
                <div className="role-mgmt-scope-list">
                  {allTrials.length === 0 ? (
                    <div className="role-mgmt-muted">No active trials registered.</div>
                  ) : (
                    allTrials.map((trial) => (
                      <label key={trial.id} className="role-mgmt-scope-item">
                        <input
                          type="checkbox"
                          checked={selectedTrialIds.includes(trial.id)}
                          onChange={() =>
                            toggleId(selectedTrialIds, setSelectedTrialIds, trial.id)
                          }
                        />
                        <span>
                          <strong className="mono">{trial.trialCode}</strong> &mdash; {trial.trialTitle}
                        </span>
                      </label>
                    ))
                  )}
                </div>
              </div>

              <div className="role-mgmt-scope-box">
                <div className="role-mgmt-scope-title">
                  Assigned Research Sites ({selectedSiteIds.length})
                </div>
                <div className="role-mgmt-scope-list">
                  {allSites.length === 0 ? (
                    <div className="role-mgmt-muted">No research sites registered.</div>
                  ) : (
                    allSites.map((site) => (
                      <label key={site.id} className="role-mgmt-scope-item">
                        <input
                          type="checkbox"
                          checked={selectedSiteIds.includes(site.id)}
                          onChange={() =>
                            toggleId(selectedSiteIds, setSelectedSiteIds, site.id)
                          }
                        />
                        <span>
                          <strong className="mono">{site.siteCode}</strong> &mdash; {site.siteName}
                        </span>
                      </label>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="role-mgmt-modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setScopeModalUser(null)}
                disabled={savingScope}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={savingScope}>
                {savingScope ? 'Saving Scope...' : 'Save Assignments'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
