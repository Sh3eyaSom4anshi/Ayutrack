import React, { useMemo } from 'react';
import BarChart from '../../../components/charts/BarChart';

export default function SitePerformance({ sites = [] }) {
  const chartData = useMemo(() => {
    return sites.slice(0, 8).map((s) => ({
      label: s.city || s.siteCode,
      quality: Math.round((Number(s.qualityScore) || 0) * 100),
      investigators: (s.activeInvestigators || 0) * 10,
    }));
  }, [sites]);

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">Site quality &amp; staffing benchmark</h3>
          <p className="card-subtitle">Quality index (%) vs scaled investigator capacity across active centers</p>
        </div>
      </div>
      <div className="card-body">
        <BarChart
          data={chartData}
          xKey="label"
          series={[
            { key: 'quality', label: 'Quality Score (%)', color: '#0d9488' },
            { key: 'investigators', label: 'Investigator Index', color: '#0e4f8b' },
          ]}
        />
      </div>
    </div>
  );
}
