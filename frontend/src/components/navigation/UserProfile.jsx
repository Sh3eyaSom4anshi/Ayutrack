import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, RefreshCw, Shield, UserCheck, Settings } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { usePermissions } from '../../hooks/usePermissions';
import { useNotifications } from '../../context/NotificationContext';
import { ROLE_LABELS } from '../../utils/constants';
import './UserProfile.css';

export default function UserProfile() {
  const { user, logout, refreshProfile } = useAuth();
  const { primaryRole, canManageRoles, canManageUsers } = usePermissions();
  const { notify } = useNotifications();
  const [open, setOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const displayName = user?.fullName || user?.username || 'Clinician';
  const roleLabel = ROLE_LABELS[primaryRole] || primaryRole;
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'AT';

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const updated = await refreshProfile();
      const nextRole = updated?.roles?.[0] || 'VIEWER';
      notify.info(
        'Session synchronized',
        `Active role: ${ROLE_LABELS[nextRole] || nextRole}`
      );
    } finally {
      setRefreshing(false);
      setOpen(false);
    }
  };

  return (
    <div className="user-profile" ref={ref}>
      <button
        type="button"
        className="user-profile-trigger"
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="user-avatar">{initials}</span>
        <span className="user-meta">
          <span className="user-name">{displayName}</span>
          <span className="user-role">{roleLabel}</span>
        </span>
      </button>

      {open && (
        <div className="user-menu">
          <div className="user-menu-header">
            <div className="user-menu-title">{displayName}</div>
            <div className="user-menu-sub">{user?.email || user?.username}</div>
          </div>

          <div className="user-menu-item-static">
            <Shield size={14} />
            <span>
              Role: {(user?.roles || ['VIEWER']).map((r) => ROLE_LABELS[r] || r).join(', ')}
            </span>
          </div>

          {user?.pendingRequestedRole && (
            <div className="user-menu-item-static">
              <UserCheck size={14} />
              <span>
                Pending: {ROLE_LABELS[user.pendingRequestedRole] || user.pendingRequestedRole}
              </span>
            </div>
          )}

          <button
            type="button"
            className="user-menu-item"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw size={14} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh Permissions'}</span>
          </button>

          {canManageRoles && (
            <button
              type="button"
              className="user-menu-item"
              onClick={() => {
                setOpen(false);
                navigate('/role-management');
              }}
            >
              <UserCheck size={14} />
              <span>Role Management</span>
            </button>
          )}

          {canManageUsers && (
            <button
              type="button"
              className="user-menu-item"
              onClick={() => {
                setOpen(false);
                navigate('/administration');
              }}
            >
              <Settings size={14} />
              <span>User Administration</span>
            </button>
          )}

          <button
            type="button"
            className="user-menu-item danger"
            onClick={handleLogout}
          >
            <LogOut size={14} />
            <span>Sign out</span>
          </button>
        </div>
      )}
    </div>
  );
}
