import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Database } from "lucide-react";
import { productService } from "@/services/productService";
import { safetyService } from "@/services/safetyService";
import { participantService } from "@/services/participantService";
import { AppShell } from "@/components/trialguard/AppShell";
import {
  Disclaimer,
  KpiCard,
  PageHeader,
  Section,
  StatusBadge,
} from "@/components/trialguard/primitives";
import { DataTable, type Column } from "@/components/trialguard/data-table";
import { BarsChart } from "@/components/trialguard/charts";

interface QualityIssue {
  id: string;
  entity: string;
  recordCode: string;
  issueType: string;
  severity: "Major" | "Minor";
  status: "Open" | "Flagged";
}

export default function DataQualityPage() {
  const productsQ = useQuery({
    queryKey: ["dq-products"],
    queryFn: ({ signal }) => productService.list({ page: 0, size: 500 }, signal),
  });
  const exposuresQ = useQuery({
    queryKey: ["dq-exposures"],
    queryFn: ({ signal }) => productService.listExposures({ page: 0, size: 500 }, signal),
  });
  const eventsQ = useQuery({
    queryKey: ["dq-events"],
    queryFn: ({ signal }) => safetyService.listAdverseEvents({ page: 0, size: 500 }, signal),
  });
  const partsQ = useQuery({
    queryKey: ["dq-parts"],
    queryFn: ({ signal }) => participantService.list({ page: 0, size: 500 }, signal),
  });

  const products = productsQ.data?.items || [];
  const exposures = exposuresQ.data?.items || [];
  const events = eventsQ.data?.items || [];
  const parts = partsQ.data?.items || [];

  const issues = useMemo<QualityIssue[]>(() => {
    const out: QualityIssue[] = [];
    products.forEach((p) => {
      if (!p.compositionSummary || p.ingredients.length === 0) {
        out.push({
          id: `PROD-${p.id}`,
          entity: "Investigational Product",
          recordCode: p.productCode,
          issueType: p.ingredients.length === 0 ? "Missing ingredient breakdown" : "Missing composition summary",
          severity: "Minor",
          status: "Flagged",
        });
      }
    });
    exposures.forEach((ex) => {
      if (ex.dose == null || !ex.route) {
        out.push({
          id: `EXP-${ex.id}`,
          entity: "Treatment Exposure",
          recordCode: ex.exposureCode,
          issueType: ex.dose == null ? "Missing administered dose" : "Missing administration route",
          severity: "Major",
          status: "Open",
        });
      }
    });
    events.forEach((ev) => {
      if (ev.serious && !ev.reportingDeadline) {
        out.push({
          id: `AE-${ev.id}`,
          entity: "Adverse Event",
          recordCode: ev.eventCode,
          issueType: "SAE missing reporting deadline",
          severity: "Major",
          status: "Open",
        });
      }
    });
    parts.forEach((pt) => {
      if (pt.medicalHistoryScore == null) {
        out.push({
          id: `PART-${pt.id}`,
          entity: "Participant",
          recordCode: pt.participantCode,
          issueType: "Missing baseline medical history score",
          severity: "Minor",
          status: "Flagged",
        });
      }
    });
    return out;
  }, [products, exposures, events, parts]);

  const totalChecked = products.length + exposures.length + events.length + parts.length;
  const completeCount = Math.max(0, totalChecked - issues.length);
  const completenessPct = totalChecked > 0 ? ((completeCount / totalChecked) * 100).toFixed(1) : "100.0";

  const moduleChart = [
    {
      module: "Products",
      complete: products.filter((p) => p.ingredients.length > 0).length,
      flagged: products.filter((p) => p.ingredients.length === 0).length,
    },
    {
      module: "Exposures",
      complete: exposures.filter((e) => e.dose != null && Boolean(e.route)).length,
      flagged: exposures.filter((e) => e.dose == null || !e.route).length,
    },
    {
      module: "Safety",
      complete: events.filter((e) => !e.serious || Boolean(e.reportingDeadline)).length,
      flagged: events.filter((e) => e.serious && !e.reportingDeadline).length,
    },
    {
      module: "Participants",
      complete: parts.filter((p) => p.medicalHistoryScore != null).length,
      flagged: parts.filter((p) => p.medicalHistoryScore == null).length,
    },
  ];

  const cols: Column<QualityIssue>[] = [
    { key: "code", header: "Record code", sortValue: (r) => r.recordCode, render: (r) => <span className="font-medium">{r.recordCode}</span> },
    { key: "entity", header: "Domain", sortValue: (r) => r.entity, render: (r) => <span className="text-xs">{r.entity}</span> },
    { key: "issue", header: "Detected issue", render: (r) => <span className="text-xs">{r.issueType}</span> },
    { key: "sev", header: "Severity", sortValue: (r) => r.severity, render: (r) => <StatusBadge value={r.severity} tone={r.severity === "Major" ? "warning" : "info"} dot={false} /> },
    { key: "status", header: "Status", render: (r) => <StatusBadge value={r.status} dot={false} /> },
  ];

  return (
    <AppShell>
      <PageHeader
        eyebrow="Data integrity"
        title="Data quality"
        subtitle="Completeness checks across investigational products, exposures, participants and safety events."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Records audited" value={totalChecked} icon={<Database className="size-4" />} accent="primary" />
        <KpiCard label="Complete records" value={completeCount} trend={`${completenessPct}%`} trendTone="up" accent="success" />
        <KpiCard label="Flagged gaps" value={issues.length} accent={issues.length > 0 ? "warning" : "success"} />
        <KpiCard label="Major exposure / SAE gaps" value={issues.filter((i) => i.severity === "Major").length} accent="danger" />
      </div>

      <Section title="Completeness by clinical domain" description="Complete vs flagged records from live API queries">
        <BarsChart
          data={moduleChart}
          xKey="module"
          series={[
            { key: "complete", label: "Complete", color: "var(--color-chart-2)" },
            { key: "flagged", label: "Flagged", color: "var(--color-chart-4)" },
          ]}
        />
      </Section>

      <Section title="Detected data quality items" description="Missing formulation, dosing or reporting metadata" bodyClassName="p-0">
        <DataTable
          rows={issues}
          columns={cols}
          pageSize={12}
          searchPlaceholder="Search record code, domain or issue…"
          searchKeys={(r) => `${r.recordCode} ${r.entity} ${r.issueType}`}
          emptyTitle="No missing fields detected across audited records"
        />
      </Section>

      <Disclaimer>
        Synthetic data includes intentional unknown values to exercise validation rules without inventing missing clinical fields.
      </Disclaimer>
    </AppShell>
  );
}
