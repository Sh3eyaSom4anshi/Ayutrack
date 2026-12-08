import React from 'react';
import { ShieldAlert, AlertOctagon, Clock, CheckCircle2 } from 'lucide-react';
import StatCard from '../../../components/common/StatCard';

export default function SafetyStats({ events = [], total = 0 }) {
  const saes = events.filter((e) => e.serious).length;
  const openCases = events.filter((e) => ['OPEN', 'UNDER_REVIEW'].includes(e.eventStatus)).length;
  const resolved = events.filter((e) => ['RESOLVED', 'CLOSED'].includes(e.eventStatus)).length;

  return (
    <div className="stats-grid">
      <StatCard label="Total Safety Events" value={total || events.length} caption="Logged AE & SAE records" accent="blue" icon={ShieldAlert} />
      <StatCard label="Serious Events (SAE)" value={saes} caption="Expedited review required" tone={saes > 0 ? 'danger' : 'neutral'} accent="danger" icon={AlertOctagon} />
      <StatCard label="Open / Under Review" value={openCases} caption="Active PV workflow" tone={openCases > 0 ? 'amber' : 'teal'} accent="amber" icon={Clock} />
      <StatCard label="Resolved / Closed" value={resolved} caption="Completed case disposition" tone="teal" accent="teal" icon={CheckCircle2} />
    </div>
  );
}
