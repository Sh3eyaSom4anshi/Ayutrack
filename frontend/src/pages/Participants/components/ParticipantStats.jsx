import React from 'react';
import { Users, Activity, CheckCircle2, UserMinus, Pill } from 'lucide-react';
import StatCard from '../../../components/common/StatCard';

export default function ParticipantStats({ participants = [], total = 0 }) {
  const active = participants.filter((p) => ['ACTIVE', 'ENROLLED'].includes(p.enrollmentStatus)).length;
  const completed = participants.filter((p) => p.enrollmentStatus === 'COMPLETED').length;
  const withdrawn = participants.filter((p) => ['WITHDRAWN', 'SCREEN_FAILED'].includes(p.enrollmentStatus)).length;
  const medRisk = participants.filter((p) => Number(p.currentMedicationRisk) === 1).length;

  return (
    <div className="stats-grid-5">
      <StatCard label="Total Enrolled" value={total || participants.length} caption="Pseudonymous cohort" accent="blue" icon={Users} />
      <StatCard label="Active" value={active} caption="In active follow-up" tone="teal" accent="teal" icon={Activity} />
      <StatCard label="Completed" value={completed} caption="Protocol finished" tone="teal" accent="blue" icon={CheckCircle2} />
      <StatCard label="Withdrawn / Screen Fail" value={withdrawn} caption="Exited or ineligible" tone={withdrawn > 0 ? 'amber' : 'neutral'} accent="amber" icon={UserMinus} />
      <StatCard label="ConMed Risk Flag" value={medRisk} caption="Concurrent med indicator" tone={medRisk > 0 ? 'amber' : 'neutral'} accent="danger" icon={Pill} />
    </div>
  );
}
