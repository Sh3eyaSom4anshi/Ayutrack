import React from 'react';
import { ShieldCheck, Activity, Clock, Lock, LineChart } from 'lucide-react';
import Toast from '../components/feedback/Toast';
import './AuthLayout.css';

export default function AuthLayout({ children }) {
  return (
    <div className="auth-shell">
      <section className="auth-brand-panel">
        <div className="auth-brand-grid" aria-hidden="true" />
        <div className="auth-brand-inner">
          <div className="auth-brand-logo">
            <div className="auth-logo-mark">
              <ShieldCheck size={20} />
            </div>
            <div>
              <div className="auth-logo-title">AyuTrack CTMS</div>
              <div className="auth-logo-sub">RESEARCH INTELLIGENCE PLATFORM</div>
            </div>
          </div>

          <div className="auth-hero">
            <h1 className="auth-hero-title">
              From fragmented clinical-trial data to real-time research intelligence.
            </h1>
            <p className="auth-hero-subtitle">
              Unified Ayurveda clinical trial management, regulatory compliance monitoring, and
              AI-assisted pharmacovigilance — one platform for studies, sites, participants,
              safety signals, and Digital Twin milestones.
            </p>

            <div className="auth-highlights">
              <div className="auth-highlight-item">
                <Activity size={17} className="auth-highlight-icon" />
                <span>ML-powered SAE risk &amp; trial delay scoring</span>
              </div>
              <div className="auth-highlight-item">
                <LineChart size={17} className="auth-highlight-icon" />
                <span>Enrollment, safety and quality analytics</span>
              </div>
              <div className="auth-highlight-item">
                <Clock size={17} className="auth-highlight-icon" />
                <span>Expedited SAE deadline tracking</span>
              </div>
              <div className="auth-highlight-item">
                <Lock size={17} className="auth-highlight-icon" />
                <span>Role-scoped JWT access with audit trail</span>
              </div>
            </div>
          </div>

          <div className="auth-brand-footer">
            AyuTrack Research Intelligence &bull; Synthetic &amp; clinical decision-support workspace
          </div>
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-form-container">{children}</div>
      </section>

      <Toast />
    </div>
  );
}
