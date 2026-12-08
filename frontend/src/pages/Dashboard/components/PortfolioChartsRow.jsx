import React, { useMemo } from "react";
import BarChart from "../../../components/charts/BarChart";

export default function PortfolioChartsRow({
  trials = [],
  sites = [],
  adverseEvents = [],
  isSyntheticView = false,
}) {
  const healthData = useMemo(() => {
    return trials.slice(0, 6).map((t) => {
      const recPct =
        t.plannedParticipants > 0
          ? Math.round((t.enrolledParticipants / t.plannedParticipants) * 100)
          : Math.round((Number(t.recruitmentRate) || 0) * 100);
      const visitPct = Math.round((Number(t.visitCompletionRate) || 0.85) * 100);
      return {
        label: t.trialCode,
        recruitment: recPct,
        visits: visitPct,
      };
    });
  }, [trials]);

  const siteOrSafetyData = useMemo(() => {
    if (!isSyntheticView && sites.length > 0) {
      return sites.slice(0, 5).map((s) => ({
        label: s.siteName || s.siteCode,
        value: Math.round((Number(s.qualityScore) || 0.8) * 100),
        displayValue: `${Math.round((Number(s.qualityScore) || 0.8) * 100)}%`,
        color: "#14969e",
      }));
    }

    if (!isSyntheticView && adverseEvents.length > 0) {
      const bySev = {};
      adverseEvents.forEach((ae) => {
        const key = ae.severity || "MODERATE";
        bySev[key] = (bySev[key] || 0) + 1;
      });
      return Object.entries(bySev).map(([label, value]) => ({
        label,
        value,
        color: label === "SEVERE" || label === "LIFE_THREATENING" ? "#d63830" : "#d98218",
      }));
    }

    // Group synthetic trial safety events & deviations by therapeutic area
    const areaMap = new Map();
    trials.forEach((t) => {
      const area = t.therapeuticArea || "General";
      const cur = areaMap.get(area) || { label: area, events: 0, deviations: 0 };
      cur.events += t.adverseEvents || 0;
      cur.deviations += t.protocolDeviations || 0;
      areaMap.set(area, cur);
    });
    return Array.from(areaMap.values())
      .sort((a, b) => b.events - a.events)
      .slice(0, 6);
  }, [trials, sites, adverseEvents, isSyntheticView]);

  const showHorizontalSite = !isSyntheticView && sites.length > 0;

  return (
    <div className="charts-row">
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Trial health &amp; adherence overview</h3>
            <p className="card-subtitle">
              Recruitment attainment vs monitoring visit completion (%)
            </p>
          </div>
        </div>
        <div className="card-body">
          <BarChart
            data={healthData}
            xKey="label"
            series={[
              { key: "recruitment", label: "Recruitment %", color: "#1d4f8c" },
              { key: "visits", label: "Visit Completion %", color: "#14969e" },
            ]}
          />
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              {showHorizontalSite ? "Site performance index" : "Safety & deviation trends"}
            </h3>
            <p className="card-subtitle">
              {showHorizontalSite
                ? "Quality scores across active clinical research sites"
                : "Adverse events and protocol deviations by therapeutic area"}
            </p>
          </div>
        </div>
        <div className="card-body">
          {showHorizontalSite ? (
            <BarChart
              data={siteOrSafetyData}
              xKey="label"
              horizontal
              series={[{ key: "value", label: "Quality Score", color: "#14969e" }]}
            />
          ) : (
            <BarChart
              data={siteOrSafetyData}
              xKey="label"
              series={
                !isSyntheticView && adverseEvents.length > 0
                  ? [{ key: "value", label: "Events", color: "#d98218" }]
                  : [
                      { key: "events", label: "Adverse Events", color: "#d98218" },
                      { key: "deviations", label: "Deviations", color: "#d63830" },
                    ]
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}
