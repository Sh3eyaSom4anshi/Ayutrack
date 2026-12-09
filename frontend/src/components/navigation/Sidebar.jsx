import React from "react";
import { NavLink } from "react-router-dom";

import {
  LayoutDashboard,
  FlaskConical,
  Building2,
  Users,
  CalendarDays,
  ShieldAlert,
  ClipboardCheck,
  DatabaseZap,
  Eye,
  FolderOpen,
  BarChart3,
  History,
  Share2,
  Settings,
  ShieldCheck,
  UserCheck,
  ChevronsLeft,
  ChevronsRight,
  X,
  Activity,
  Brain,
  Network,
} from "lucide-react";

import { useNotifications } from "../../context/NotificationContext";
import { usePermissions } from "../../hooks/usePermissions";
import { ROLE_LABELS } from "../../utils/constants";
import { formatDateTime } from "../../utils/formatDate";

import "./Sidebar.css";

const NAV_GROUPS = [
  {
    title: "CTMS",
    items: [
      {
        to: "/dashboard",
        label: "Dashboard",
        icon: LayoutDashboard,
      },
      {
        to: "/trials",
        label: "Clinical Trials",
        icon: FlaskConical,
      },
      {
        to: "/sites",
        label: "Sites",
        icon: Building2,
      },
      {
        to: "/participants",
        label: "Participants",
        icon: Users,
      },
      {
        to: "/visits",
        label: "Visits",
        icon: CalendarDays,
      },
      {
        to: "/pharmacovigilance",
        label: "Pharmacovigilance",
        icon: ShieldAlert,
      },
      {
        to: "/compliance",
        label: "Compliance",
        icon: ClipboardCheck,
      },
      {
        to: "/data-quality",
        label: "Data Quality",
        icon: DatabaseZap,
      },
      {
        to: "/monitoring",
        label: "Monitoring",
        icon: Eye,
      },
      {
        to: "/documents",
        label: "Documents",
        icon: FolderOpen,
      },
      {
        to: "/analytics",
        label: "Analytics",
        icon: BarChart3,
      },
      {
        to: "/audit-trail",
        label: "Audit Trail",
        icon: History,
      },
      {
        to: "/integrations",
        label: "Integrations",
        icon: Share2,
      },
      {
        to: "/role-management",
        label: "Role Management",
        icon: UserCheck,
      },
      {
        to: "/administration",
        label: "Administration",
        icon: Settings,
      },
    ],
  },

  {
    title: "AI INTELLIGENCE",
    items: [
      {
        to: "/ai-risk-prediction",
        label: "AI Risk Prediction",
        icon: Activity,
      },
      {
        to: "/shap-explainability",
        label: "SHAP Explainability",
        icon: Brain,
      },
      {
        to: "/digital-twin",
        label: "Digital Twin",
        icon: Network,
      },
    ],
  },
];

export default function Sidebar({
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
}) {
  const { lastSyncAt } = useNotifications();
  const { canAccessRoute, primaryRole } = usePermissions();

  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => canAccessRoute(item.to)),
  })).filter((group) => group.items.length > 0);

  return (
    <aside
      className={`sidebar ${collapsed ? "collapsed" : ""} ${
        mobileOpen ? "mobile-open" : ""
      }`}
      aria-label="Primary CTMS Navigation"
    >
      {/* Brand */}

      <div className="sidebar-brand">
        <div className="sidebar-brand-left">
          <div className="sidebar-logo-box">
            <ShieldCheck size={18} />
          </div>

          {!collapsed && (
            <div className="sidebar-brand-text">
              <div className="sidebar-brand-name">AyuTrack</div>

              <div className="sidebar-brand-sub">RESEARCH INTELLIGENCE</div>
            </div>
          )}
        </div>

        <button
          type="button"
          className="sidebar-mobile-close"
          onClick={onCloseMobile}
          aria-label="Close menu"
        >
          <X size={18} />
        </button>
      </div>

      {/* Navigation */}

      <div className="sidebar-scroll">
        {visibleGroups.map((group) => (
          <div className="sidebar-nav-group" key={group.title}>
            {!collapsed && (
              <div className="sidebar-section-label">{group.title}</div>
            )}

            <nav className="sidebar-nav">
              {group.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  title={collapsed ? label : undefined}
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    `sidebar-link ${isActive ? "active" : ""}`
                  }
                >
                  <Icon size={17} className="sidebar-link-icon" />

                  {!collapsed && (
                    <span className="sidebar-link-label">{label}</span>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>
        ))}
      </div>

      {/* Footer */}

      <div className="sidebar-footer">
        {!collapsed && (
          <div className="sidebar-sync-box">
            <div className="sidebar-sync-label">
              Role: {ROLE_LABELS[primaryRole] || primaryRole}
            </div>
            <div className="sidebar-sync-time">
              Synced {formatDateTime(lastSyncAt)}
            </div>
          </div>
        )}

        <button
          type="button"
          className="sidebar-collapse-btn"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}

          {!collapsed && <span>Collapse sidebar</span>}
        </button>
      </div>
    </aside>
  );
}
