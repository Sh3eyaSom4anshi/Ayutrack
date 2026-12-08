import React from 'react';
import StatusBadge from '../../../components/common/StatusBadge';
import { formatDate } from '../../../utils/formatDate';

export default function VisitCalendar({ visits = [], onSelectVisit }) {
  if (!visits.length) {
    return <p className="form-hint">No scheduled or completed visits in this view.</p>;
  }

  return (
    <div className="visit-calendar-grid">
      {visits.map((v) => (
        <div key={v.id} className="visit-cal-card" onClick={() => onSelectVisit(v)}>
          <div className="visit-cal-top">
            <span className="mono" style={{ fontWeight: 600, fontSize: 12.5 }}>{v.visitCode}</span>
            <StatusBadge status={v.visitStatus} dot />
          </div>
          <div style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--text-primary)' }}>
            {v.participantCode || `Participant #${v.participantId}`}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
            {v.visitType || `Visit #${v.visitNumber || 1}`}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
            Scheduled: <strong>{formatDate(v.scheduledDate)}</strong>
          </div>
          {v.actualDate && (
            <div style={{ fontSize: 11.5, color: 'var(--color-teal)', marginTop: 2 }}>
              Actual: {formatDate(v.actualDate)}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
