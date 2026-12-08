import React from "react";
import { Activity } from "lucide-react";
import { formatDateTime } from "../../../utils/formatDate";
import StatusBadge from "../../../components/common/StatusBadge";

export default function RecentActivity({ activities = [] }) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">Recent system activity</h3>
          <p className="card-subtitle">
            Authenticated audit events and AI inference operations
          </p>
        </div>
        <Activity size={16} style={{ color: "var(--text-muted)" }} />
      </div>
      <div className="card-body">
        {!activities.length ? (
          <div className="dashboard-empty-row">
            No recent activity records available for your current role scope.
          </div>
        ) : (
          <div className="activity-feed">
            {activities.map((item) => (
              <div key={item.id} className="activity-item">
                <div className="activity-main">
                  <div className="activity-title">{item.title}</div>
                  <div className="activity-meta">
                    {item.actor} &bull; {item.timestamp ? formatDateTime(item.timestamp) : "Recent"}
                  </div>
                </div>
                <StatusBadge status={item.status || "SUCCESS"} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
