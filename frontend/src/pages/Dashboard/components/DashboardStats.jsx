import React from "react";
import {
  Activity,
  ClipboardCheck,
  FlaskConical,
  HeartPulse,
  ShieldAlert,
  Users,
} from "lucide-react";
import StatCard from "../../../components/common/StatCard";

export default function DashboardStats({
  trials = [],
  trialsTotal = 0,
  participantsTotal = 0,
  visits = [],
  adverseEvents = [],
  twin = null,
  isSyntheticView = false,
}) {
  const activeTrials = trials.filter((t) =>
    ["ACTIVE", "RECRUITING"].includes(t.status),
  ).length;
  const recruitingCount = trials.filter((t) => t.status === "RECRUITING").length;

  const plannedSum = trials.reduce((s, t) => s + (t.plannedParticipants || 0), 0);
  const enrolledSum = trials.reduce((s, t) => s + (t.enrolledParticipants || 0), 0);
  const recruitmentPct =
    plannedSum > 0 ? ((enrolledSum / plannedSum) * 100).toFixed(1) : "0.0";

  const avgVisitCompletion =
    trials.length > 0
      ? Math.round(
          (trials.reduce((s, t) => s + (Number(t.visitCompletionRate) || 0), 0) /
            trials.length) *
            100,
        )
      : 0;

  const totalVisits = visits.length;
  const completedOrScheduled = visits.filter((v) =>
    ["COMPLETED", "SCHEDULED"].includes(v.visitStatus),
  ).length;
  const visitCompliance = isSyntheticView
    ? avgVisitCompletion
    : totalVisits > 0
      ? Math.round((completedOrScheduled / totalVisits) * 100)
      : avgVisitCompletion || 100;

  const twinHealth = twin?.data?.summary_kpis?.health_score;
  const computedHealth =
    twinHealth !== undefined && twinHealth !== null
      ? Number(twinHealth).toFixed(1)
      : trials.length > 0
        ? (
            0.5 * Number(recruitmentPct) +
            0.5 * visitCompliance
          ).toFixed(1)
        : "0.0";

  const saeCount = isSyntheticView
    ? trials.reduce((s, t) => s + (t.adverseEvents || 0), 0)
    : adverseEvents.filter((ae) => ae.serious).length;
  const openSaeCount = isSyntheticView
    ? trials.filter((t) => (t.protocolDeviations || 0) >= 10 || (t.overdueVisits || 0) >= 60).length
    : adverseEvents.filter((ae) => ae.serious && ae.eventStatus !== "CLOSED").length;

  return (
    <div className="dashboard-kpi-grid">
      <StatCard
        label="Total Clinical Trials"
        value={trialsTotal || trials.length}
        caption={isSyntheticView ? "Synthetic CSV registry" : "Registered in MySQL"}
        tone="teal"
        accent="blue"
        icon={FlaskConical}
      />
      <StatCard
        label="Active Trials"
        value={isSyntheticView ? trials.length : activeTrials}
        caption={
          isSyntheticView
            ? `${trials.filter((t) => t.phase === "Phase III").length} Phase III studies`
            : `${recruitingCount} recruiting`
        }
        tone="teal"
        accent="teal"
        icon={Activity}
      />
      <StatCard
        label="Total Participants"
        value={isSyntheticView ? enrolledSum : participantsTotal || enrolledSum}
        caption={`${plannedSum.toLocaleString()} planned target`}
        tone="neutral"
        accent="blue"
        icon={Users}
      />
      <StatCard
        label="Recruitment Progress"
        value={`${recruitmentPct}%`}
        caption={`${enrolledSum.toLocaleString()} enrolled overall`}
        tone={Number(recruitmentPct) >= 75 ? "teal" : "amber"}
        accent="teal"
        icon={ClipboardCheck}
      />
      <StatCard
        label="Trial Health"
        value={`${computedHealth}`}
        caption={
          twinHealth !== undefined && twinHealth !== null
            ? `Digital Twin index (${twin?.data?.summary_kpis?.health_tier || "Active"})`
            : "Composite portfolio index"
        }
        tone={Number(computedHealth) >= 75 ? "teal" : "amber"}
        accent="blue"
        icon={HeartPulse}
      />
      <StatCard
        label="Safety Alerts"
        value={saeCount}
        caption={
          isSyntheticView
            ? `${openSaeCount} high-deviation watchlist`
            : `${openSaeCount} open SAE review`
        }
        tone={openSaeCount > 0 ? "danger" : "neutral"}
        accent={openSaeCount > 0 ? "danger" : "amber"}
        icon={ShieldAlert}
      />
    </div>
  );
}
