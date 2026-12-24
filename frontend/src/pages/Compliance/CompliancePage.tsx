import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { ScrollText } from "lucide-react";
import { safetyService } from "@/services/safetyService";
import { trialService } from "@/services/trialService";
import { participantService } from "@/services/participantService";
import { formatDate } from "@/utils/format";
import { AppShell } from "@/components/trialguard/AppShell";
import {
  Disclaimer,
  KpiCard,
  PageHeader,
  ProgressBar,
  Section,
  StatusBadge,
} from "@/components/trialguard/primitives";

export default function CompliancePage() {
  const eventsQ = useQuery({
    queryKey: ["comp-events"],
    queryFn: ({ signal }) => safetyService.listAdverseEvents({ page: 0, size: 200 }, signal),
  });
  const trialsQ = useQuery({
    queryKey: ["comp-trials"],
    queryFn: ({ signal }) => trialService.list({ page: 0, size: 100 }, signal),
  });
  const partsQ = useQuery({
    queryKey: ["comp-parts"],
    queryFn: ({ signal }) => participantService.list({ page: 0, size: 200 }, signal),
  });

  const events = eventsQ.data?.items || [];
  const trials = trialsQ.data?.items || [];
  const participants = partsQ.data?.items || [];

  const saeWithDeadline = useMemo(
    () => events.filter((e) => e.serious || e.reportingDeadline),
    [events],
  );
  const overdueReports = saeWithDeadline.filter((e) => e.reportingStatus === "OVERDUE" || e.eventStatus === "OPEN").length;

  const visitAdherencePct = useMemo(() => {
    if (!trials.length) return 0;
    const avg = trials.reduce((acc, t) => acc + (t.visitCompletionRate || 0), 0) / trials.length;
    return Math.round(avg * 100);
  }, [trials]);

  const enrolledPct = useMemo(() => {
    if (!participants.length) return 0;
    const valid = participants.filter((p) => p.enrollmentStatus !== "SCREEN_FAILED").length;
    return Math.round((valid / participants.length) * 100);
  }, [participants]);

  const domains = [
    {
      label: "Expedited SAE Reporting",
      score: saeWithDeadline.length ? Math.max(0, Math.round(((saeWithDeadline.length - overdueReports) / saeWithDeadline.length) * 100)) : 100,
      status: overdueReports > 0 ? "DUE SOON" : "COMPLIANT",
      detail: `${overdueReports} open or overdue safety deadlines across ${saeWithDeadline.length} tracked cases.`,
    },
    {
      label: "Protocol Visit Adherence",
      score: visitAdherencePct,
      status: visitAdherencePct >= 80 ? "COMPLIANT" : "DUE SOON",
      detail: `Average ${visitAdherencePct}% scheduled study visit completion across ${trials.length} studies.`,
    },
    {
      label: "Participant Screening & Enrollment",
      score: enrolledPct,
      status: "UNDER REVIEW",
      detail: `${enrolledPct}% of screened cohort active or enrolled (${participants.length} sampled records).`,
    },
  ];

  return (
    <AppShell>
      <PageHeader
        eyebrow="Regulatory"
        title="Regulatory & compliance"
        subtitle="Safety reporting timeliness, protocol adherence and regulatory review milestones."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Visit adherence avg" value={`${visitAdherencePct}%`} icon={<ScrollText className="size-4" />} accent="success" />
        <KpiCard label="Tracked safety deadlines" value={saeWithDeadline.length} accent="primary" />
        <KpiCard label="Pending / Overdue safety" value={overdueReports} accent={overdueReports > 0 ? "danger" : "success"} />
        <KpiCard label="Active trials" value={trials.length} accent="teal" />
      </div>

      <Section title="Operational compliance indicators" description="Derived directly from live trial and safety records">
        <div className="grid gap-4 md:grid-cols-3">
          {domains.map((d) => (
            <div key={d.label} className="rounded-xl border border-border p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">{d.label}</p>
                <StatusBadge value={d.status} dot={false} />
              </div>
              <div className="mt-3">
                <ProgressBar value={d.score} tone={d.score >= 85 ? "success" : "warning"} label={`${d.score}%`} />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{d.detail}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Expedited SAE reporting timeline" description="Recent safety events with reporting windows" bodyClassName="p-0">
        {saeWithDeadline.length === 0 ? (
          <p className="p-5 text-xs text-muted-foreground">No tracked SAE reporting deadlines.</p>
        ) : (
          <ul className="divide-y divide-border">
            {saeWithDeadline.slice(0, 12).map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{e.eventCode} · {e.eventTerm}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {e.participantCode} · Onset {formatDate(e.eventDate)} · Deadline {formatDate(e.reportingDeadline)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge value={e.serious ? "SAE" : "AE"} tone={e.serious ? "danger" : "info"} dot={false} />
                  <StatusBadge value={e.eventStatus} dot={false} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Disclaimer>
        Compliance indicators track workflow completeness only and do not constitute regulatory approval, ethics clearance or GCP certification.
      </Disclaimer>
    </AppShell>
  );
}
