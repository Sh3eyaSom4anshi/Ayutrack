import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarCheck,
  Database,
  FlaskConical,
  ShieldAlert,
  Users,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import { trialService } from "@/services/trialService";
import { siteService } from "@/services/siteService";
import { participantService } from "@/services/participantService";
import { safetyService } from "@/services/safetyService";
import { visitService } from "@/services/visitService";
import { aiService } from "@/services/aiService";
import { ROLE_LABELS } from "@/utils/constants";
import { formatDate, formatNumber } from "@/utils/format";
import { AppShell } from "@/components/trialguard/AppShell";
import {
  Disclaimer,
  KpiCard,
  PageHeader,
  ProgressBar,
  Section,
  StatusBadge,
} from "@/components/trialguard/primitives";
import { BarsChart, DonutChart, TrendLines } from "@/components/trialguard/charts";

export default function DashboardPage() {
  const { user } = useAuth();
  const perms = usePermissions();
  const navigate = useNavigate();

  const trialsQ = useQuery({
    queryKey: ["dash-trials"],
    queryFn: ({ signal }) => trialService.list({ page: 0, size: 500 }, signal),
  });
  const sitesQ = useQuery({
    queryKey: ["dash-sites"],
    queryFn: ({ signal }) => siteService.list({ page: 0, size: 500 }, signal),
  });
  const participantsQ = useQuery({
    queryKey: ["dash-participants"],
    queryFn: ({ signal }) => participantService.list({ page: 0, size: 500 }, signal),
  });
  const eventsQ = useQuery({
    queryKey: ["dash-events"],
    queryFn: ({ signal }) => safetyService.listAdverseEvents({ page: 0, size: 500 }, signal),
  });
  const visitsQ = useQuery({
    queryKey: ["dash-visits"],
    queryFn: ({ signal }) => visitService.list({ page: 0, size: 1000 }, signal),
  });
  const predQ = useQuery({
    queryKey: ["dash-predictions"],
    queryFn: ({ signal }) => aiService.listPredictionHistory({ page: 0, size: 100 }, signal),
  });

  const trials = trialsQ.data?.items || [];
  const sites = sitesQ.data?.items || [];
  const events = eventsQ.data?.items || [];
  const visits = visitsQ.data?.items || [];
  const predictions = predQ.data?.items || [];

  const totalTrials = trialsQ.data?.totalElements ?? trials.length;
  const activeTrials = trials.filter((t) => t.status === "ACTIVE" || t.status === "RECRUITING").length;
  const totalSites = sitesQ.data?.totalElements ?? sites.length;
  const totalParticipants = participantsQ.data?.totalElements ?? 0;

  const { plannedSum, enrolledSum, recruitmentPct, delayedTrials } = useMemo(() => {
    const pSum = trials.reduce((acc, t) => acc + (t.plannedParticipants || 0), 0);
    const eSum = trials.reduce((acc, t) => acc + (t.enrolledParticipants || 0), 0);
    const delayed = trials.filter(
      (t) => t.status === "ON_HOLD" || (t.recruitmentRate > 0 && t.recruitmentRate < 0.6),
    ).length;
    return {
      plannedSum: pSum,
      enrolledSum: eSum,
      recruitmentPct: pSum > 0 ? Math.round((eSum / pSum) * 100) : 0,
      delayedTrials: delayed,
    };
  }, [trials]);

  const saeEvents = events.filter((e) => e.serious);
  const openEvents = events.filter((e) => e.eventStatus === "OPEN" || e.eventStatus === "UNDER_REVIEW");
  const missedVisits = visits.filter((v) => v.visitStatus === "MISSED" || v.visitStatus === "OVERDUE");
  const highRiskAssessments = predictions.filter((p) => p.riskCategory === "High").length;

  const statusDonut = useMemo(() => {
    const counts = {
      ACTIVE: { name: "Active", value: 0, color: "var(--color-chart-2)" },
      RECRUITING: { name: "Recruiting", value: 0, color: "var(--color-chart-1)" },
      COMPLETED: { name: "Completed", value: 0, color: "var(--color-chart-3)" },
      OTHER: { name: "Planned / Hold", value: 0, color: "var(--color-chart-4)" },
    };
    trials.forEach((t) => {
      if (t.status === "ACTIVE") counts.ACTIVE.value++;
      else if (t.status === "RECRUITING") counts.RECRUITING.value++;
      else if (t.status === "COMPLETED") counts.COMPLETED.value++;
      else counts.OTHER.value++;
    });
    return Object.values(counts).filter((c) => c.value > 0);
  }, [trials]);

  const topTrials = useMemo(() => {
    return [...trials]
      .sort((a, b) => (b.overdueVisits + b.protocolDeviations) - (a.overdueVisits + a.protocolDeviations))
      .slice(0, 6);
  }, [trials]);

  const enrollmentBars = useMemo(
    () =>
      trials.slice(0, 8).map((t) => ({
        trial: t.trialCode,
        enrolled: t.enrolledParticipants,
        planned: t.plannedParticipants,
      })),
    [trials],
  );

  const safetyByMonth = useMemo(() => {
    const map = new Map<string, { month: string; ae: number; sae: number }>();
    events.forEach((e) => {
      const m = (e.eventDate || "").slice(0, 7) || "Unknown";
      const cur = map.get(m) || { month: m, ae: 0, sae: 0 };
      if (e.serious) cur.sae += 1;
      else cur.ae += 1;
      map.set(m, cur);
    });
    return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month)).slice(-8);
  }, [events]);

  return (
    <AppShell>
      <PageHeader
        eyebrow={`${ROLE_LABELS[perms.primaryRole]} workspace`}
        title="Executive overview"
        subtitle={`Portfolio status across ${formatNumber(totalTrials)} studies and ${formatNumber(totalSites)} research sites.`}
      />

      {/* Role-focused KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard
          label="Total trials"
          value={formatNumber(totalTrials)}
          status={`${activeTrials} active or recruiting`}
          icon={<FlaskConical className="size-4" />}
          accent="primary"
          onClick={() => navigate("/trials")}
        />
        <KpiCard
          label="Participants"
          value={formatNumber(totalParticipants)}
          trend={`${recruitmentPct}% of target`}
          trendTone={recruitmentPct >= 75 ? "up" : "neutral"}
          status={`${formatNumber(enrolledSum)} / ${formatNumber(plannedSum)} sample`}
          icon={<Users className="size-4" />}
          accent="teal"
          onClick={() => navigate(perms.canAccessRoute("/participants") ? "/participants" : "/trials")}
        />
        {perms.isCoordinator || perms.isMonitor ? (
          <KpiCard
            label="Visit adherence"
            value={visits.length}
            status={`${missedVisits.length} missed or overdue`}
            icon={<CalendarCheck className="size-4" />}
            accent={missedVisits.length > 0 ? "warning" : "success"}
            onClick={() => navigate("/visits")}
          />
        ) : (
          <KpiCard
            label="Serious safety events"
            value={saeEvents.length}
            status={`${openEvents.length} open safety cases`}
            icon={<ShieldAlert className="size-4" />}
            accent={saeEvents.length > 0 ? "danger" : "success"}
            onClick={() => navigate("/safety/serious-events")}
          />
        )}
        <KpiCard
          label="Research sites"
          value={formatNumber(totalSites)}
          status={`${sites.filter((s) => s.siteStatus === "ACTIVE").length} active sites`}
          icon={<Building2 className="size-4" />}
          accent="primary"
          onClick={() => navigate(perms.canAccessRoute("/sites") ? "/sites" : "/trials")}
        />
        <KpiCard
          label={perms.isMonitor ? "Protocol deviations" : "Behind schedule"}
          value={
            perms.isMonitor
              ? trials.reduce((acc, t) => acc + (t.protocolDeviations || 0), 0)
              : delayedTrials
          }
          status={perms.isMonitor ? "Across active sites" : "Recruitment below 60% or on hold"}
          icon={<AlertTriangle className="size-4" />}
          accent="warning"
          onClick={() =>
            navigate(
              perms.isMonitor
                ? "/monitoring"
                : perms.canAccessRoute("/intelligence/risk-detection")
                  ? "/intelligence/risk-detection"
                  : "/compliance",
            )
          }
        />
        <KpiCard
          label={
            perms.isAdmin
              ? "Elevated risk assessments"
              : perms.isPharmacovigilance
                ? "Open AE reviews"
                : perms.isEthics
                  ? "Consent & ethics review"
                  : perms.isRegulator
                    ? "Read-only oversight"
                    : "Logged assessments"
          }
          value={
            perms.isAdmin
              ? highRiskAssessments
              : perms.isPharmacovigilance
                ? openEvents.length
                : perms.isEthics
                  ? saeEvents.length
                  : predictions.length
          }
          status={
            perms.isRegulator
              ? "Audit & compliance status"
              : perms.isEthics
                ? "SAE & compliance review"
                : "Early risk detection summary"
          }
          icon={<Database className="size-4" />}
          accent="teal"
          onClick={() =>
            navigate(
              perms.isRegulator
                ? "/audit"
                : perms.isEthics
                  ? "/compliance"
                  : perms.isPharmacovigilance
                    ? "/safety/causality"
                    : perms.canAccessRoute("/intelligence/history")
                      ? "/intelligence/history"
                      : "/data-quality",
            )
          }
        />
      </div>

      {/* Charts */}
      <div className="grid gap-5 xl:grid-cols-3">
        <Section
          title="Enrollment vs target by trial"
          description="Live participant enrollment across leading studies"
          className="xl:col-span-2"
        >
          <BarsChart
            data={enrollmentBars}
            xKey="trial"
            series={[
              { key: "enrolled", label: "Enrolled", color: "var(--color-chart-2)" },
              { key: "planned", label: "Planned", color: "var(--color-chart-1)" },
            ]}
          />
        </Section>
        <Section title="Trial status mix" description="Current study distribution">
          <DonutChart data={statusDonut.length > 0 ? statusDonut : [{ name: "No trials", value: 1, color: "var(--color-border)" }]} />
        </Section>
      </div>

      {/* Alerts + Priority Trials */}
      <div className="grid gap-5 xl:grid-cols-3">
        <Section
          title="Active safety cases"
          description="Open or serious cases requiring review"
          className="xl:col-span-1"
          actions={
            <Link
              to="/safety/adverse-events"
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-foreground hover:underline"
            >
              View all <ArrowRight className="size-3.5" />
            </Link>
          }
          bodyClassName="p-0"
        >
          {openEvents.length === 0 ? (
            <p className="p-5 text-xs text-muted-foreground">No open safety cases.</p>
          ) : (
            <ul className="divide-y divide-border">
              {openEvents.slice(0, 6).map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{e.eventTerm}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {e.eventCode} · {e.participantCode} · {formatDate(e.eventDate)}
                    </p>
                  </div>
                  <StatusBadge value={e.serious ? "SAE" : e.severity} dot={false} />
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section
          title="Studies requiring attention"
          description="Ordered by overdue visits and protocol deviations"
          className="xl:col-span-2"
          actions={
            <Link
              to="/trials"
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-foreground hover:underline"
            >
              All studies <ArrowRight className="size-3.5" />
            </Link>
          }
          bodyClassName="p-0"
        >
          <div className="divide-y divide-border">
            {topTrials.map((t) => {
              const pct =
                t.plannedParticipants > 0
                  ? Math.round((t.enrolledParticipants / t.plannedParticipants) * 100)
                  : 0;
              return (
                <Link
                  key={t.id}
                  to={`/trials/${t.id}`}
                  className="flex flex-wrap items-center gap-4 px-5 py-3 transition-colors hover:bg-accent/50"
                >
                  <div className="min-w-52 flex-1">
                    <p className="text-sm font-medium">{t.trialCode}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {t.trialTitle} · {t.phase}
                    </p>
                  </div>
                  <StatusBadge value={t.status} />
                  <div className="w-32">
                    <ProgressBar
                      value={pct}
                      tone={pct < 60 ? "warning" : "teal"}
                      label={`${t.enrolledParticipants}/${t.plannedParticipants} (${pct}%)`}
                    />
                  </div>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {t.overdueVisits} overdue visits
                  </span>
                </Link>
              );
            })}
          </div>
        </Section>
      </div>

      {/* Safety trend */}
      {safetyByMonth.length > 0 && (
        <Section title="Safety event trend" description="Monthly adverse and serious event counts">
          <TrendLines
            data={safetyByMonth as unknown as Record<string, string | number>[]}
            series={[
              { key: "ae", label: "Non-serious AE", color: "var(--color-chart-1)" },
              { key: "sae", label: "SAE", color: "var(--color-chart-5)" },
            ]}
          />
        </Section>
      )}

      <Disclaimer>
        Signed in as {user?.fullName || user?.username}. Research metrics use synthetic CTMS data;
        risk assessments support investigator review and are not clinical conclusions.
      </Disclaimer>
    </AppShell>
  );
}
