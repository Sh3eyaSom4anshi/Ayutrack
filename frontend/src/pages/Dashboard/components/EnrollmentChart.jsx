import React, { useMemo } from "react";
import LineChart from "../../../components/charts/LineChart";

export default function EnrollmentChart({ trials = [] }) {
  const chartData = useMemo(() => {
    if (!trials.length) return [];
    return trials.slice(0, 8).map((t) => ({
      label: t.trialCode,
      actual: t.enrolledParticipants || 0,
      target: t.plannedParticipants || 0,
    }));
  }, [trials]);

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">Recruitment trend &amp; target</h3>
          <p className="card-subtitle">
            Enrolled vs planned participant trajectories across active studies
          </p>
        </div>
      </div>
      <div className="card-body">
        <LineChart
          data={chartData}
          xKey="label"
          series={[
            { key: "actual", label: "Enrolled", color: "#1d4f8c", area: true },
            { key: "target", label: "Planned Target", color: "#14969e", dashed: true },
          ]}
        />
      </div>
    </div>
  );
}
