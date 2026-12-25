import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ClipboardCheck } from "lucide-react";
import { siteService } from "@/services/siteService";
import { trialService } from "@/services/trialService";
import { visitService } from "@/services/visitService";
import { AppShell } from "@/components/trialguard/AppShell";
import {
  Disclaimer,
  KpiCard,
  PageHeader,
  ProgressBar,
  Section,
  StatusBadge,
} from "@/components/trialguard/primitives";
import { DataTable, type Column } from "@/components/trialguard/data-table";
import { BarsChart } from "@/components/trialguard/charts";
import type { ResearchSite } from "@/types/ctms";

export default function MonitoringPage() {
  const sitesQ = useQuery({
    queryKey: ["mon-sites"],
    queryFn: ({ signal }) => siteService.list({ page: 0, size: 500 }, signal),
  });
  const trialsQ = useQuery({
    queryKey: ["mon-trials"],
    queryFn: ({ signal }) => trialService.list({ page: 0, size: 500 }, signal),
  });
  const visitsQ = useQuery({
    queryKey: ["mon-visits"],
    queryFn: ({ signal }) => visitService.list({ page: 0, size: 1000 }, signal),
  });

  const sites = sitesQ.data?.items || [];
  const trials = trialsQ.data?.items || [];
  const visits = visitsQ.data?.items || [];

  const overdueVisits = visits.filter((v) => v.visitStatus === "OVERDUE" || v.visitStatus === "MISSED").length;
  const completedVisits = visits.filter((v) => v.visitStatus === "COMPLETED").length;
  const totalDeviations = trials.reduce((acc, t) => acc + (t.protocolDeviations || 0), 0);
  const lowQualitySites = sites.filter((s) => (s.qualityScore ?? 1) < 0.75).length;

  const deviationBars = useMemo(
    () =>
      [...trials]
        .sort((a, b) => b.protocolDeviations - a.protocolDeviations)
        .slice(0, 10)
        .map((t) => ({
          trial: t.trialCode,
          deviations: t.protocolDeviations,
          overdue: t.overdueVisits,
        })),
    [trials],
  );

  const siteCols: Column<ResearchSite>[] = [
    {
      key: "site",
      header: "Site",
      sortValue: (r) => r.siteCode,
      render: (r) => (
        <div>
          <p className="font-medium">{r.siteCode} · {r.siteName}</p>
          <p className="text-[11px] text-muted-foreground">{r.city || "—"} · {r.principalInvestigator || "Unassigned"}</p>
        </div>
      ),
    },
    {
      key: "quality",
      header: "Monitoring score",
      sortValue: (r) => r.qualityScore ?? 0,
      render: (r) => {
        const score = Math.round((r.qualityScore ?? 0) * 100);
        return <ProgressBar value={score} tone={score >= 80 ? "teal" : "warning"} label={`${score}%`} />;
      },
    },
    { key: "inv", header: "Investigators", render: (r) => <span className="text-xs tabular-nums">{r.activeInvestigators}</span> },
    { key: "status", header: "Activation status", sortValue: (r) => r.siteStatus, render: (r) => <StatusBadge value={r.siteStatus} /> },
  ];

  return (
    <AppShell>
      <PageHeader
        eyebrow="Oversight"
        title="Monitoring"
        subtitle="Site oversight indicators, protocol deviations and overdue visit monitoring."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Completed visits" value={completedVisits} icon={<ClipboardCheck className="size-4" />} accent="success" />
        <KpiCard label="Missed / Overdue visits" value={overdueVisits} accent={overdueVisits > 0 ? "danger" : "success"} />
        <KpiCard label="Protocol deviations" value={totalDeviations} accent="warning" />
        <KpiCard label="Sites needing review" value={lowQualitySites} accent={lowQualitySites > 0 ? "danger" : "teal"} />
      </div>

      <Section title="Deviations & overdue visits by study" description="Top studies by operational deviations">
        <BarsChart
          data={deviationBars}
          xKey="trial"
          series={[
            { key: "deviations", label: "Protocol deviations", color: "var(--color-chart-4)" },
            { key: "overdue", label: "Overdue visits", color: "var(--color-chart-5)" },
          ]}
        />
      </Section>

      <Section title="Site oversight scorecard" bodyClassName="p-0">
        <DataTable
          rows={sites}
          columns={siteCols}
          pageSize={10}
          searchPlaceholder="Search site code, city or PI…"
          searchKeys={(r) => `${r.siteCode} ${r.siteName} ${r.city || ""} ${r.principalInvestigator || ""}`}
        />
      </Section>

      <Disclaimer>
        Monitoring views summarize live visit adherence, protocol deviations and site quality scores from the CTMS database.
      </Disclaimer>
    </AppShell>
  );
}
