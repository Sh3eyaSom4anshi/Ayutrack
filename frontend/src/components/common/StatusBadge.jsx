import React from 'react';
import { STATUS_LABELS } from '../../utils/constants';
import './StatusBadge.css';

const TONE_MAP = {
  // Success / Teal
  ACTIVE: 'success',
  COMPLETED: 'success',
  ENROLLED: 'success',
  RESOLVED: 'success',
  SUCCESS: 'success',
  LOW: 'success',
  OPTIMAL: 'success',
  APPROVED: 'success',
  REGISTERED: 'success',
  CURRENT: 'success',
  COMPLIANT: 'success',
  READY: 'success',
  UP: 'success',

  // Info / Blue
  RECRUITING: 'info',
  SCHEDULED: 'info',
  PLANNED: 'info',
  SCREENED: 'info',
  UNDER_REVIEW: 'info',
  'UNDER REVIEW': 'info',
  INVITED: 'info',
  AVAILABLE: 'info',
  DRAFT: 'info',

  // Warning / Amber
  ON_HOLD: 'warning',
  PENDING_ACTIVATION: 'warning',
  MODERATE: 'warning',
  MEDIUM: 'warning',
  OVERDUE: 'warning',
  WATCHLIST: 'warning',
  'PENDING SIGNATURE': 'warning',
  'DUE SOON': 'warning',
  'UPDATE DUE': 'warning',
  'RENEWAL DUE': 'warning',
  'INTEGRATION READY': 'warning',
  OPEN: 'warning',
  INTERRUPTED: 'warning',

  // Danger / Red
  SEVERE: 'danger',
  HIGH: 'danger',
  CRITICAL: 'danger',
  TERMINATED: 'danger',
  SUSPENDED: 'danger',
  WITHDRAWN: 'danger',
  MISSED: 'danger',
  SCREEN_FAILED: 'danger',
  LOCKED: 'danger',
  FAILED: 'danger',
  ESCALATED: 'danger',

  // Neutral
  INACTIVE: 'neutral',
  CLOSED: 'neutral',
  CANCELLED: 'neutral',
  DISCONTINUED: 'neutral',
  SUPERSEDED: 'neutral',
  UNEXPOSED: 'neutral',
  MILD: 'success',
};

export default function StatusBadge({ status, label, tone, dot = false }) {
  const raw = String(status || '').trim();
  const key = raw.toUpperCase();
  const resolvedTone = tone || TONE_MAP[key] || 'neutral';
  const text = label || STATUS_LABELS[key] || raw || '—';

  return (
    <span className={`status-badge ${resolvedTone}`}>
      {dot && <span className="status-dot" aria-hidden="true" />}
      {text}
    </span>
  );
}
