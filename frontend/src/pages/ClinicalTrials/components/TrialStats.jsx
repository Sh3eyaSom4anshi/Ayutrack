import React from 'react';
import { FlaskConical, Users, Building2, AlertTriangle } from 'lucide-react';
import StatCard from '../../../components/common/StatCard';

export default function TrialStats({ trials = [], total = 0 }) {
  const recruiting = trials.filter((t) => t.status === 'RECRUITING').length;
  const enrolled = trials.reduce((acc, t) => acc + (t.enrolledParticipants || 0), 0);
  const planned = trials.reduce((acc, t) => acc + (t.plannedParticipants || 0), 0);
  const sitesSum = trials.reduce((acc, t) => acc + (t.numberOfSites || 0), 0);
  const deviationsSum = trials.reduce((acc, t) => acc + (t.protocolDeviations || 0), 0);

  return (
    <div className="stats-grid">
      <StatCard
        label="Total Studies"
        value={total || trials.length}
        caption={`${recruiting} actively recruiting`}
        tone="teal"
        accent="blue"
        icon={FlaskConical}
      />
      <StatCard
        label="Target / Enrolled"
        value={`${enrolled}/${planned}`}
        caption={planned > 0 ? `${Math.round((enrolled / planned) * 100)}% accrual` : 'No target set'}
        tone="teal"
        accent="teal"
        icon={Users}
      />
      <StatCard
        label="Allocated Sites"
        value={sitesSum}
        caption="Across visible portfolio"
        accent="blue"
        icon={Building2}
      />
      <StatCard
        label="Protocol Deviations"
        value={deviationsSum}
        caption={deviationsSum > 0 ? 'Monitor CAPA closure' : 'Clean protocol adherence'}
        tone={deviationsSum > 10 ? 'amber' : 'neutral'}
        accent="amber"
        icon={AlertTriangle}
      />
    </div>
  );
}
