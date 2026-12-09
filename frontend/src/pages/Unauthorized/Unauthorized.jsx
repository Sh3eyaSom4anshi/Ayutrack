import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, RefreshCw, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { usePermissions } from '../../hooks/usePermissions';
import { useNotifications } from '../../context/NotificationContext';
import { ROLE_LABELS, ROLE_SCOPES } from '../../utils/constants';
import './Unauthorized.css';

export default function Unauthorized({ attemptedPath: propPath }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, refreshProfile } = useAuth();
  const { primaryRole } = usePermissions();
  const { notify } = useNotifications();
  const [refreshing, setRefreshing] = useState(false);

  const attemptedPath = propPath || location.state?.attemptedPath || location.pathname;
  const roleLabel = ROLE_LABELS[primaryRole] || primaryRole;

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const updated = await refreshProfile();
      const nextRole = updated?.roles?.[0] || 'VIEWER';
      if (nextRole !== primaryRole) {
        notify.success(
          'Permissions updated',
          `Your active role is now ${ROLE_LABELS[nextRole] || nextRole}.`
        );
        navigate('/dashboard', { replace: true });
      } else {
        notify.info('Permissions checked', `Current assigned role remains ${roleLabel}.`);
      }
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="unauth-wrapper">
      <div className="unauth-card">
        <div className="unauth-icon-wrap" aria-hidden="true">
          <ShieldAlert size={28} />
        </div>

        <span className="unauth-code">HTTP 403 &bull; ACCESS RESTRICTED</span>
        <h1 className="unauth-title">You do not have permission to view this module</h1>
        <p className="unauth-desc">
          The workspace route <code className="mono">{attemptedPath}</code> is outside the
          authorized scope for your current role.
        </p>

        <div className="unauth-role-panel">
          <div className="unauth-role-row">
            <span className="unauth-role-label">Assigned Role</span>
            <span className="unauth-role-badge">{roleLabel}</span>
          </div>
          <p className="unauth-role-scope">{ROLE_SCOPES[primaryRole] || ROLE_SCOPES.VIEWER}</p>
          {user?.pendingRequestedRole && (
            <div className="unauth-pending-note">
              Pending administrator approval for:{' '}
              <strong>{ROLE_LABELS[user.pendingRequestedRole] || user.pendingRequestedRole}</strong>
            </div>
          )}
        </div>

        <div className="unauth-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate('/dashboard', { replace: true })}
          >
            <ArrowLeft size={15} />
            <span>Back to Dashboard</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw size={15} />
            <span>{refreshing ? 'Checking...' : 'Refresh Permissions'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
