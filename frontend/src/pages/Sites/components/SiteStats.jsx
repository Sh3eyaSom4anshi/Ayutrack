import React from 'react';
import { Building2, CheckCircle2, Award, UserCheck } from 'lucide-react';
import StatCard from '../../../components/common/StatCard';

export default function SiteStats({ sites = [], total = 0 }) {
  const active = sites.filter((s) => s.siteStatus === 'ACTIVE').length;
  const scores = sites.map((s) => Number(s.qualityScore)).filter((n) => !Number.isNaN(n) && n > 0);
  const avgQuality = scores.length
    ? `${Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100)}%`
    : '—';
  const investigators = sites.reduce((acc, s) => acc + (s.activeInvestigators || 0), 0);

  return (
    <div className="stats-grid">
      <StatCard label="Registered Sites" value={total || sites.length} caption="Multi-center network" accent="blue" icon={Building2} />
      <StatCard label="Active Sites" value={active} caption="Cleared for enrollment" tone="teal" accent="teal" icon={CheckCircle2} />
      <StatCard label="Mean Quality Score" value={avgQuality} caption="GCP audit readiness" tone="teal" accent="blue" icon={Award} />
      <StatCard label="Active Investigators" value={investigators} caption="Credentialed PIs & co-PIs" accent="amber" icon={UserCheck} />
    </div>
  );
}
