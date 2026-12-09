import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Clock, RefreshCw } from 'lucide-react';
import Sidebar from '../components/navigation/Sidebar';
import Header from '../components/navigation/Header';
import Toast from '../components/feedback/Toast';
import Modal from '../components/common/Modal';
import { useAuth } from '../hooks/useAuth';
import { usePermissions } from '../hooks/usePermissions';
import { useNotifications } from '../context/NotificationContext';
import { ROLE_LABELS, ROLE_SCOPES } from '../utils/constants';
import './MainLayout.css';

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);

  const { user, refreshProfile } = useAuth();
  const { primaryRole } = usePermissions();
  const { notify } = useNotifications();

  const handleCheckApproval = async () => {
    setCheckingStatus(true);
    try {
      const updated = await refreshProfile();
      const nextRole = updated?.roles?.[0] || 'VIEWER';
      if (nextRole !== primaryRole) {
        notify.success(
          'Role request approved',
          `Permissions refreshed: ${ROLE_LABELS[nextRole] || nextRole} access is now active.`
        );
      } else {
        notify.info('Still pending review', 'An administrator has not reviewed your role request yet.');
      }
    } finally {
      setCheckingStatus(false);
    }
  };

  return (
    <div className={`main-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="main-content-column">
        <Header
          onOpenMobileMenu={() => setMobileOpen(true)}
          onOpenAbout={() => setShowAboutModal(true)}
        />
        <main className="workspace-body">
          <div className="workspace-container">
            {user?.pendingRequestedRole && (
              <div className="pending-role-banner" role="status">
                <div className="pending-role-banner-copy">
                  <Clock size={16} />
                  <span>
                    Your request for{' '}
                    <strong>{ROLE_LABELS[user.pendingRequestedRole] || user.pendingRequestedRole}</strong>{' '}
                    access is pending administrator approval. Your workspace currently operates with{' '}
                    <strong>{ROLE_LABELS[primaryRole] || primaryRole}</strong> permissions.
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleCheckApproval}
                  disabled={checkingStatus}
                >
                  <RefreshCw size={13} />
                  <span>{checkingStatus ? 'Checking...' : 'Check status'}</span>
                </button>
              </div>
            )}
            <Outlet />
          </div>
        </main>
      </div>

      <Toast />

      <Modal
        isOpen={showAboutModal}
        onClose={() => setShowAboutModal(false)}
        title="About AyuTrack CTMS"
        size="md"
      >
        <div className="about-modal-copy">
          <p>
            <strong>AyuTrack CTMS</strong> is an Ayurveda Clinical Trial Management System combining
            a Java Spring Boot core backend, MySQL relational persistence, and an independent
            FastAPI AI/ML inference engine.
          </p>
          <p>
            All synthetic datasets, risk scores (Low &lt; 40, Medium 40–69, High &ge; 70),
            compliance alerts, and SHAP safety signals are decision-support indicators intended
            for clinical review — not autonomous medical or regulatory conclusions.
          </p>
          <div className="about-role-box">
            <span className="about-role-label">
              Current Role Scope ({ROLE_LABELS[primaryRole] || primaryRole}):
            </span>{' '}
            <span>{ROLE_SCOPES[primaryRole] || ROLE_SCOPES.VIEWER}</span>
          </div>
        </div>
      </Modal>
    </div>
  );
}
