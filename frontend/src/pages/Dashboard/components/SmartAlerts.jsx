import React from 'react';
import { useNavigate } from 'react-router-dom';
import StatusBadge from '../../../components/common/StatusBadge';

export default function SmartAlerts({ alerts = [] }) {
  const navigate = useNavigate();

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">Smart alerts</h3>
          <p className="card-subtitle">Rule-driven &amp; AI safety signals ordered by urgency</p>
        </div>
      </div>
      <div className="card-body">
        {!alerts.length ? (
          <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
            No urgent alerts detected across current studies.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {alerts.map((a) => (
              <div
                key={a.id}
                onClick={() => a.route && navigate(a.route)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '11px 14px',
                  border: '1px solid var(--border-light)',
                  borderRadius: 'var(--radius-md)',
                  cursor: a.route ? 'pointer' : 'default',
                  background: '#ffffff',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--text-primary)' }}>
                    {a.title}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                    {a.meta}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                  {a.badge && (
                    <span style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {a.badge}
                    </span>
                  )}
                  <StatusBadge status={a.severity} label={a.severity} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
