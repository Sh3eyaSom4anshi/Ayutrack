import React, { useMemo } from "react";
import DonutChart from "../../../components/charts/DonutChart";

export default function StudyStatusChart({ trials = [], isSyntheticView = false }) {
  const segments = useMemo(() => {
    if (isSyntheticView) {
      const phaseCounts = {};
      trials.forEach((t) => {
        const key = t.phase || "Unspecified";
        phaseCounts[key] = (phaseCounts[key] || 0) + 1;
      });
      const palette = ["#1d4f8c", "#14969e", "#169a67", "#d98218"];
      return Object.entries(phaseCounts).map(([label, value], i) => ({
        label,
        value,
        color: palette[i % palette.length],
      }));
    }

    const counts = {
      Recruiting: 0,
      Active: 0,
      "On Hold / Planned": 0,
      Completed: 0,
    };
    trials.forEach((t) => {
      if (t.status === "RECRUITING") counts.Recruiting += 1;
      else if (t.status === "ACTIVE") counts.Active += 1;
      else if (t.status === "COMPLETED") counts.Completed += 1;
      else counts["On Hold / Planned"] += 1;
    });

    return [
      { label: "Recruiting", value: counts.Recruiting, color: "#169a67" },
      { label: "Active", value: counts.Active, color: "#1d4f8c" },
      { label: "On Hold / Planned", value: counts["On Hold / Planned"], color: "#d98218" },
      { label: "Completed", value: counts.Completed, color: "#14969e" },
    ].filter((s) => s.value > 0);
  }, [trials, isSyntheticView]);

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">
            {isSyntheticView ? "Study phase distribution" : "Trial status distribution"}
          </h3>
          <p className="card-subtitle">Portfolio breakdown across {trials.length} studies</p>
        </div>
      </div>
      <div className="card-body">
        <DonutChart segments={segments} centerLabel="Studies" />
      </div>
    </div>
  );
}
