import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/navigation/Sidebar';
import Header from '../components/navigation/Header';
import Toast from '../components/feedback/Toast';
import Modal from '../components/common/Modal';
import { usePermissions } from '../hooks/usePermissions';
import { ROLE_SCOPES } from '../utils/constants';
import './MainLayout.css';

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const { primaryRole } = usePermissions();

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
            <span className="about-role-label">Current Role Scope ({primaryRole}):</span>{' '}
            <span>{ROLE_SCOPES[primaryRole] || ROLE_SCOPES.VIEWER}</span>
          </div>
        </div>
      </Modal>
    </div>
  );
}
