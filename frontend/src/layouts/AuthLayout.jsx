import React from "react";
import { Activity, Clock, LineChart, Lock, ShieldCheck } from "lucide-react";

import Toast from "../components/feedback/Toast";
import "./AuthLayout.css";

const HIGHLIGHTS = [
  {
    icon: Activity,
    title: "ML-powered SAE risk and trial delay scoring",
  },
  {
    icon: LineChart,
    title: "Enrollment, safety and quality analytics",
  },
  {
    icon: Clock,
    title: "Expedited SAE deadline tracking",
  },
  {
    icon: Lock,
    title: "Role-scoped access with full audit trail",
  },
];

export default function AuthLayout({ children }) {
  return (
    <main className="auth-shell">
      {/* LEFT BRAND PANEL */}
      <section className="auth-brand-panel">
        <div className="auth-brand-grid" />
        <div className="auth-brand-aurora" />

        <div className="auth-brand-inner">
          <header className="auth-brand-logo">
            <div className="auth-logo-mark">
              <ShieldCheck size={15} strokeWidth={1.6} />
            </div>

            <div>
              <div className="auth-logo-title">AyuTrack CTMS</div>
              <div className="auth-logo-sub">
                RESEARCH INTELLIGENCE PLATFORM
              </div>
            </div>
          </header>

          <div className="auth-hero">
            <h1 className="auth-hero-title">
              From fragmented clinical-trial data to real-time research
              intelligence.
            </h1>

            <p className="auth-hero-subtitle">
              Unified Ayurvedic clinical trial management, regulatory compliance
              monitoring and AI-assisted pharmacovigilance — one platform for
              studies, sites, participants, safety signals and Digital Twin
              milestones.
            </p>

            <div className="auth-highlights">
              {HIGHLIGHTS.map(({ icon: Icon, title }) => (
                <div className="auth-highlight-item" key={title}>
                  <Icon
                    size={14}
                    strokeWidth={1.6}
                    className="auth-highlight-icon"
                  />
                  <span>{title}</span>
                </div>
              ))}
            </div>
          </div>

          <footer className="auth-brand-footer">
            AyuTrack Clinical Research Intelligence · synthetic data only
          </footer>
        </div>
      </section>

      {/* RIGHT AUTHENTICATION PANEL */}
      <section className="auth-form-panel">
        <div className="auth-form-container auth-reveal">{children}</div>
      </section>

      <Toast />
    </main>
  );
}
