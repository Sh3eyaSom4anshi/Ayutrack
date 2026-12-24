import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { adminService } from "@/services/adminService";
import { usePermissions } from "@/hooks/usePermissions";
import { formatDateTime } from "@/utils/format";
import type { AuditLogEntry } from "@/types/ctms";
import { AppShell } from "@/components/trialguard/AppShell";
import {
  Disclaimer,
  EmptyState,
  KpiCard,
  PageHeader,
  Section,
  StatusBadge,
} from "@/components/trialguard/primitives";
import { DataTable, FilterSelect, type Column } from "@/components/trialguard/data-table";

export default function AuditTrailPage() {
  const perms = usePermissions();
  const [entityFilter, setEntityFilter] = useState("");

  const auditQ = useQuery({
    queryKey: ["audit-logs"],
    queryFn: ({ signal }) => adminService.listAuditLogs({ page: 0, size: 200 }, signal),
    enabled: perms.canViewAuditTrail,
  });

  if (!perms.canViewAuditTrail) {
    return (
      <AppShell>
        <EmptyState
          title="Administrator access required"
          description="Immutable system audit records are restricted to Administrator accounts."
        />
      </AppShell>
    );
  }

  const logs = auditQ.data?.items || [];
  const entities = useMemo(
    () => Array.from(new Set(logs.map((l) => l.entityType || "SYSTEM").filter(Boolean))),
    [logs],
  );
  const rows = useMemo(
    () => logs.filter((l) => !entityFilter || (l.entityType || "SYSTEM") === entityFilter),
    [logs, entityFilter],
  );

  const formatAuditLabel = (v?: string | null) => {
    if (!v) return "—";
    if (v === "AI_PREDICTION_SUCCESS") return "RISK_ASSESSMENT_RECORDED";
    if (v === "AiPrediction") return "RiskAssessment";
    return v;
  };

  const columns: Column<AuditLogEntry>[] = [
    { key: "timestamp", header: "Timestamp", sortValue: (r) => r.timestamp, render: (r) => <span className="whitespace-nowrap text-xs tabular-nums">{formatDateTime(r.timestamp)}</span> },
    { key: "user", header: "User", sortValue: (r) => r.username || "", render: (r) => <span className="text-xs font-medium">{r.username || "system"}</span> },
    { key: "action", header: "Action", sortValue: (r) => r.action, render: (r) => <span className="text-xs font-medium">{formatAuditLabel(r.action)}</span> },
    { key: "module", header: "Entity / Module", render: (r) => <span className="text-xs">{formatAuditLabel(r.entityType)}</span> },
    { key: "record", header: "Record ID", render: (r) => <span className="text-xs">{r.entityId || "—"}</span> },
    { key: "outcome", header: "Outcome", render: (r) => <StatusBadge value={r.outcome || "SUCCESS"} dot={false} /> },
    { key: "req", header: "Request ID", render: (r) => <span className="font-mono text-[11px] text-muted-foreground">{r.requestId ? r.requestId.slice(0, 12) : "—"}</span> },
  ];

  return (
    <AppShell>
      <PageHeader
        eyebrow="Traceability"
        title="Audit trail"
        subtitle="Immutable record of system actions persisted by the backend service."
        actions={<StatusBadge value="Audit integrity: Append-only" tone="success" />}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Audit entries" value={auditQ.data?.totalElements ?? logs.length} icon={<ShieldCheck className="size-4" />} accent="primary" />
        <KpiCard label="Users represented" value={new Set(logs.map((l) => l.username).filter(Boolean)).size} accent="teal" />
        <KpiCard label="Modules covered" value={entities.length} accent="success" />
        <KpiCard label="Records touched" value={new Set(logs.map((l) => l.entityId).filter(Boolean)).size} accent="warning" />
      </div>

      <Section title="Audit history" description="Read-only chronologically ordered ledger" bodyClassName="p-0">
        <DataTable
          rows={rows}
          columns={columns}
          pageSize={12}
          searchPlaceholder="Search user, action, entity or request ID…"
          searchKeys={(r) => `${r.username || ""} ${r.action} ${r.entityType || ""} ${r.entityId || ""} ${r.requestId || ""}`}
          filters={<FilterSelect label="Entity" value={entityFilter} onChange={setEntityFilter} options={entities} />}
        />
      </Section>

      <Disclaimer>
        Audit logs are read-only and cannot be edited or deleted through the user interface.
      </Disclaimer>
    </AppShell>
  );
}
