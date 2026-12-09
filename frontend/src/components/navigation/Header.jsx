import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, HelpCircle, Menu, Search } from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';
import { usePermissions } from '../../hooks/usePermissions';
import NotificationPanel from '../feedback/NotificationPanel';
import UserProfile from './UserProfile';
import './Header.css';

const QUICK_ROUTES = [
  { label: 'Clinical Trials Registry', keywords: 'trial study protocol phase', path: '/trials' },
  { label: 'Research Sites Network', keywords: 'site hospital center investigator', path: '/sites' },
  { label: 'Participants Register', keywords: 'participant patient cohort enrollment', path: '/participants' },
  { label: 'Visit Schedule & Calendar', keywords: 'visit schedule overdue calendar', path: '/visits' },
  { label: 'Pharmacovigilance & Safety', keywords: 'safety ae sae adverse causality', path: '/pharmacovigilance' },
  { label: 'Compliance Centre', keywords: 'compliance ethics ctri ndct gcp', path: '/compliance' },
  { label: 'Data Quality & Queries', keywords: 'quality query discrepancy completeness', path: '/data-quality' },
  { label: 'Clinical Monitoring', keywords: 'monitoring capa findings', path: '/monitoring' },
  { label: 'eTMF Documents', keywords: 'document file version upload', path: '/documents' },
  { label: 'AI Analytics & Federated Learning', keywords: 'analytics ai federated fedavg models', path: '/analytics' },
  { label: 'AI Risk Prediction', keywords: 'ai risk delay recruitment sae prediction', path: '/ai-risk-prediction' },
  { label: 'SHAP Explainability', keywords: 'shap explainability xai feature attribution', path: '/shap-explainability' },
  { label: 'Digital Twin', keywords: 'digital twin simulation what-if health', path: '/digital-twin' },
  { label: 'Audit Trail', keywords: 'audit log security immutable', path: '/audit-trail' },
  { label: 'System Integrations', keywords: 'integration fhir api model', path: '/integrations' },
  { label: 'Role Management & Approvals', keywords: 'role approval request pending admin', path: '/role-management' },
  { label: 'User & Role Administration', keywords: 'admin user role alert rule', path: '/administration' },
];

export default function Header({ onOpenMobileMenu, onOpenAbout }) {
  const [query, setQuery] = useState('');
  const [showSearchDrop, setShowSearchDrop] = useState(false);
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const { unreadCount } = useNotifications();
  const { canAccessRoute } = usePermissions();
  const navigate = useNavigate();
  const notifRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifPanel(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSearchDrop(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const matches = query.trim()
    ? QUICK_ROUTES.filter(
        (r) =>
          canAccessRoute(r.path) &&
          (r.label.toLowerCase().includes(query.toLowerCase()) ||
            r.keywords.toLowerCase().includes(query.toLowerCase()))
      ).slice(0, 6)
    : [];

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && matches.length > 0) {
      navigate(matches[0].path);
      setQuery('');
      setShowSearchDrop(false);
    }
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="topbar-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>

        <div className="topbar-search-wrap" ref={searchRef}>
          <Search size={15} className="topbar-search-icon" />
          <input
            type="text"
            className="topbar-search-input"
            placeholder="Search studies, participants, sites, safety events..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowSearchDrop(true);
            }}
            onFocus={() => setShowSearchDrop(true)}
            onKeyDown={handleSearchKeyDown}
            aria-label="Global workspace search"
          />
          {showSearchDrop && matches.length > 0 && (
            <div className="topbar-search-dropdown">
              {matches.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  className="topbar-search-item"
                  onClick={() => {
                    navigate(item.path);
                    setQuery('');
                    setShowSearchDrop(false);
                  }}
                >
                  <span>{item.label}</span>
                  <span className="topbar-search-path">{item.path}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="topbar-right">
        <div className="topbar-notif-wrap" ref={notifRef}>
          <button
            type="button"
            className="topbar-icon-btn"
            onClick={() => setShowNotifPanel((prev) => !prev)}
            aria-label="Smart alerts"
          >
            <Bell size={18} />
            {unreadCount > 0 && <span className="topbar-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
          </button>
          {showNotifPanel && (
            <NotificationPanel onClose={() => setShowNotifPanel(false)} />
          )}
        </div>

        <button
          type="button"
          className="topbar-icon-btn"
          onClick={onOpenAbout}
          aria-label="About AyuTrack CTMS"
          title="About AyuTrack CTMS"
        >
          <HelpCircle size={18} />
        </button>

        <UserProfile />
      </div>
    </header>
  );
}
