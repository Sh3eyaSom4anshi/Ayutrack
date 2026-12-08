import React from 'react';
import { formatDate, formatRelativeDays } from '../../../utils/formatDate';
import StatusBadge from '../../../components/common/StatusBadge';

export default function UpcomingMilestones({ milestones = [] }) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">Upcoming milestones</h3>
          <p className="card-subtitle">Study targets &amp; expedited reporting dates</p>
        </div>
      </div>
      <div className="card-body">
        {!milestones.length ? (
          <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
            No upcoming milestone dates scheduled.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {milestones.map((m) => {
              const rel = formatRelativeDays(m.date);
              return (
                <div
                  key={m.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-light)',
                    background: 'var(--bg-subtle)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)' }}>
                      {m.title}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                      {formatDate(m.date)} &bull; {m.subtitle}
                    </div>
                  </div>
                  {rel && (
                    <StatusBadge
                      status={rel.includes('overdue') ? 'CRITICAL' : 'DUE SOON'}
                      label={rel}
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
