import React from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCheck } from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';
import StatusBadge from '../common/StatusBadge';
import './NotificationPanel.css';

export default function NotificationPanel({ onClose }) {
  const { alerts, markAlertRead, markAllRead } = useNotifications();
  const navigate = useNavigate();

  return (
    <div className="notif-panel" role="region" aria-label="Smart alerts">
      <div className="notif-header">
        <div>
          <span className="notif-title">Smart alerts</span>
          <span className="notif-sub">Rule-driven</span>
        </div>
        {alerts.length > 0 && (
          <button type="button" className="notif-mark-all" onClick={markAllRead}>
            <CheckCheck size={13} />
            <span>Mark read</span>
          </button>
        )}
      </div>

      <div className="notif-list">
        {!alerts.length ? (
          <div className="notif-empty">
            No active safety or operational alerts right now.
          </div>
        ) : (
          alerts.slice(0, 7).map((item) => (
            <button
              key={item.id}
              type="button"
              className={`notif-item ${item.read ? 'read' : ''}`}
              onClick={() => {
                markAlertRead(item.id);
                if (item.route) navigate(item.route);
                onClose?.();
              }}
            >
              <div className="notif-item-top">
                <span className="notif-item-title">{item.title}</span>
                <StatusBadge status={item.severity} label={item.severity} />
              </div>
              <div className="notif-item-meta">{item.meta}</div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
