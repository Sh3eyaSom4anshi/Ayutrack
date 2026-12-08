import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Shield, User as UserIcon } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { ROLE_LABELS } from '../../utils/constants';
import './UserProfile.css';

export default function UserProfile() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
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
  const roleKey = user?.roles?.[0] || 'VIEWER';
  const roleLabel = ROLE_LABELS[roleKey] || roleKey;
  const initials = displayName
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
            <span>Roles: {(user?.roles || []).join(', ')}</span>
          </div>
          <button
            type="button"
            className="user-menu-item"
            onClick={() => {
              setOpen(false);
              navigate('/administration');
            }}
          >
            <UserIcon size={14} />
            <span>Workspace &amp; Roles</span>
          </button>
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
