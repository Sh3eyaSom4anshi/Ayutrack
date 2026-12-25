import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertOctagon, Pencil, Plus, Scale, ShieldAlert, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { safetyService } from "@/services/safetyService";
import { participantService } from "@/services/participantService";
import { productService } from "@/services/productService";
import { usePermissions } from "@/hooks/usePermissions";
import {
  CAUSALITY_METHODS,
  CAUSALITY_OUTCOMES,
  EVENT_SEVERITIES,
  EVENT_STATUSES,
} from "@/utils/constants";
import { formatDate } from "@/utils/format";
import type { AdverseEvent, CausalityAssessment } from "@/types/ctms";
import { AppShell } from "@/components/trialguard/AppShell";
import {
  Disclaimer,
  KpiCard,
  PageHeader,
  Section,
  StatusBadge,
} from "@/components/trialguard/primitives";
import { DataTable, FilterSelect, type Column } from "@/components/trialguard/data-table";
import { TrendLines } from "@/components/trialguard/charts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type SafetyView = "adverse-events" | "serious-events" | "assessments" | "causality";

const VIEW_META: Record<SafetyView, { eyebrow: string; title: string; subtitle: string }> = {
  "adverse-events": {
    eyebrow: "Patient safety",
    title: "Adverse events",
    subtitle: "Safety case intake, severity grading, reporting status and case details.",
  },
  "serious-events": {
    eyebrow: "Patient safety",
    title: "Serious adverse events (SAE)",
    subtitle: "Expedited serious safety events, hospitalization status and reporting deadlines.",
  },
  assessments: {
    eyebrow: "Patient safety",
    title: "Safety assessments",
    subtitle: "Open cases under medical review and product-event frequency summary.",
  },
  causality: {
    eyebrow: "Patient safety",
    title: "Causality assessments",
    subtitle: "Append-only investigator causality log (WHO-UMC / Naranjo / Ayurveda-Modified-WHO).",
  },
};

export default function PharmacovigilancePage({ view = "adverse-events" }: { view?: SafetyView }) {
  const perms = usePermissions();
  const qc = useQueryClient();
  const meta = VIEW_META[view];

  const [severityFilter, setSeverityFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedEvent, setSelectedEvent] = useState<AdverseEvent | null>(null);
  const [aeDialogOpen, setAeDialogOpen] = useState(false);
  const [editingAe, setEditingAe] = useState<AdverseEvent | null>(null);
  const [causalityDialogOpen, setCausalityDialogOpen] = useState(false);

  const [aeForm, setAeForm] = useState({
    eventCode: "",
    participantId: "",
    eventTerm: "",
    eventDescription: "",
    eventDate: new Date().toISOString().slice(0, 10),
    severity: "MODERATE",
    serious: view === "serious-events",
    expectedness: "Unexpected",
    eventStatus: "OPEN",
  });

  const [causalityForm, setCausalityForm] = useState({
    assessmentCode: "",
    adverseEventId: "",
    suspectedProductId: "",
    assessmentDate: new Date().toISOString().slice(0, 10),
    assessmentMethod: "WHO-UMC",
    assessmentOutcome: "Possibly related",
    assessmentNotes: "",
  });

  const eventsQ = useQuery({
    queryKey: ["safety-events-all"],
    queryFn: ({ signal }) => safetyService.listAdverseEvents({ page: 0, size: 500 }, signal),
  });

  const causalityAllQ = useQuery({
    queryKey: ["causality-all"],
    queryFn: ({ signal }) => safetyService.listCausalityAssessments({ page: 0, size: 500 }, signal),
  });

  const selectedCausalityQ = useQuery({
    queryKey: ["event-causality", selectedEvent?.id],
    queryFn: ({ signal }) => safetyService.listCausalityForEvent(selectedEvent!.id, signal),
    enabled: Boolean(selectedEvent),
  });

  const partsQ = useQuery({
    queryKey: ["safety-parts-ref"],
    queryFn: ({ signal }) => participantService.list({ page: 0, size: 500 }, signal),
    enabled: aeDialogOpen,
  });

  const productsQ = useQuery({
    queryKey: ["safety-products-ref"],
    queryFn: ({ signal }) => productService.list({ page: 0, size: 500 }, signal),
    enabled: causalityDialogOpen,
  });

  const saveAeMutation = useMutation({
    mutationFn: () => {
      const payload = {
        eventCode: aeForm.eventCode.trim(),
        participantId: Number(aeForm.participantId),
        eventTerm: aeForm.eventTerm.trim(),
        eventDescription: aeForm.eventDescription.trim(),
        eventDate: aeForm.eventDate,
        severity: aeForm.severity,
        serious: aeForm.serious,
        expectedness: aeForm.expectedness,
        eventStatus: aeForm.eventStatus,
      };
      return editingAe
        ? safetyService.updateAdverseEvent(editingAe.id, payload)
        : safetyService.createAdverseEvent(payload);
    },
    onSuccess: (saved) => {
      toast.success(editingAe ? "Adverse event updated" : "Adverse event recorded");
      qc.invalidateQueries({ queryKey: ["safety-events-all"] });
      qc.invalidateQueries({ queryKey: ["dash-events"] });
      qc.invalidateQueries({ queryKey: ["shell-safety-alerts"] });
      if (selectedEvent && editingAe && selectedEvent.id === editingAe.id) {
        setSelectedEvent(saved);
      }
      setAeDialogOpen(false);
      setEditingAe(null);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to save event"),
  });

  const deleteAeMutation = useMutation({
    mutationFn: (id: number) => safetyService.deleteAdverseEvent(id),
    onSuccess: (_, deletedId) => {
      toast.success("Adverse event deleted");
      qc.invalidateQueries({ queryKey: ["safety-events-all"] });
      qc.invalidateQueries({ queryKey: ["dash-events"] });
      qc.invalidateQueries({ queryKey: ["shell-safety-alerts"] });
      if (selectedEvent && selectedEvent.id === deletedId) {
        setSelectedEvent(null);
      }
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to delete event"),
  });

  const createCausalityMutation = useMutation({
    mutationFn: () =>
      safetyService.createCausalityAssessment({
        assessmentCode: causalityForm.assessmentCode.trim(),
        adverseEventId: Number(causalityForm.adverseEventId),
        suspectedProductId: causalityForm.suspectedProductId ? Number(causalityForm.suspectedProductId) : null,
        assessmentDate: causalityForm.assessmentDate,
        assessmentMethod: causalityForm.assessmentMethod,
        assessmentOutcome: causalityForm.assessmentOutcome,
        assessmentNotes: causalityForm.assessmentNotes.trim() || null,
      }),
    onSuccess: () => {
      toast.success("Investigator causality assessment appended");
      qc.invalidateQueries({ queryKey: ["causality-all"] });
      if (selectedEvent) qc.invalidateQueries({ queryKey: ["event-causality", selectedEvent.id] });
      setCausalityDialogOpen(false);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to submit causality assessment"),
  });

  const allEvents = eventsQ.data?.items || [];
  const saeEvents = allEvents.filter((e) => e.serious);
  const openReview = allEvents.filter((e) => e.eventStatus === "OPEN" || e.eventStatus === "UNDER_REVIEW");
  const causalityList = causalityAllQ.data?.items || [];

  const filteredEvents = useMemo(() => {
    const base = view === "serious-events" ? saeEvents : view === "assessments" ? openReview : allEvents;
    return base.filter(
      (e) =>
        (!severityFilter || e.severity === severityFilter) &&
        (!statusFilter || e.eventStatus === statusFilter),
    );
  }, [allEvents, saeEvents, openReview, view, severityFilter, statusFilter]);

  const safetyTrend = useMemo(() => {
    const map = new Map<string, { month: string; ae: number; sae: number }>();
    allEvents.forEach((e) => {
      const m = (e.eventDate || "").slice(0, 7) || "Unknown";
      const cur = map.get(m) || { month: m, ae: 0, sae: 0 };
      if (e.serious) cur.sae += 1;
      else cur.ae += 1;
      map.set(m, cur);
    });
    return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));
  }, [allEvents]);

  const eventCols: Column<AdverseEvent>[] = [
    { key: "code", header: "Event", sortValue: (r) => r.eventCode, render: (r) => <span className="font-medium">{r.eventCode}</span> },
    {
      key: "type",
      header: "Type",
      sortValue: (r) => (r.serious ? 1 : 0),
      render: (r) => <StatusBadge value={r.serious ? "SAE" : "AE"} tone={r.serious ? "danger" : "info"} dot={false} />,
    },
    { key: "part", header: "Participant", render: (r) => <span className="text-xs">{r.participantCode}</span> },
    { key: "term", header: "Reaction / Term", render: (r) => <span className="text-xs">{r.eventTerm}</span> },
    { key: "severity", header: "Severity", sortValue: (r) => r.severity, render: (r) => <StatusBadge value={r.severity} dot={false} /> },
    { key: "date", header: "Onset date", sortValue: (r) => r.eventDate, render: (r) => <span className="text-xs">{formatDate(r.eventDate)}</span> },
    { key: "deadline", header: "Deadline", render: (r) => <span className="text-xs">{formatDate(r.reportingDeadline)}</span> },
    { key: "status", header: "Status", sortValue: (r) => r.eventStatus, render: (r) => <StatusBadge value={r.eventStatus} /> },
    {
      key: "actions",
      header: "Actions",
      render: (r) =>
        perms.canManageSafetyEvents || perms.isAdmin ? (
          <div className="flex gap-1.5">
            {perms.canManageSafetyEvents && (
              <Button
                variant="outline"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setEditingAe(r);
                  setAeForm({
                    eventCode: r.eventCode,
                    participantId: String(r.participantId),
                    eventTerm: r.eventTerm,
                    eventDescription: r.eventDescription,
                    eventDate: r.eventDate,
                    severity: r.severity,
                    serious: r.serious,
                    expectedness: r.expectedness || "Unexpected",
                    eventStatus: r.eventStatus,
                  });
                  setAeDialogOpen(true);
                }}
              >
                <Pencil className="size-3.5" /> Edit
              </Button>
            )}
            {perms.isAdmin && (
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive hover:text-destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteAeMutation.mutate(r.id);
                }}
              >
                <Trash2 className="size-3.5" />
              </Button>
            )}
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">View</span>
        ),
    },
  ];

  const causalityCols: Column<CausalityAssessment>[] = [
    { key: "code", header: "Assessment", sortValue: (r) => r.assessmentCode, render: (r) => <span className="font-medium">{r.assessmentCode}</span> },
    { key: "ev", header: "Event", render: (r) => <span className="text-xs">{r.eventCode}</span> },
    { key: "method", header: "Method", render: (r) => <span className="text-xs">{r.assessmentMethod}</span> },
    { key: "outcome", header: "Outcome", sortValue: (r) => r.assessmentOutcome, render: (r) => <StatusBadge value={r.assessmentOutcome} dot={false} /> },
    { key: "by", header: "Assessor", render: (r) => <span className="text-xs">{r.investigatorUsername || r.assessedByRole || "Investigator"}</span> },
    { key: "date", header: "Date", sortValue: (r) => r.assessmentDate, render: (r) => <span className="text-xs">{formatDate(r.assessmentDate)}</span> },
    { key: "sim", header: "Source", render: (r) => <StatusBadge value={r.simulatedCausality ? "Simulated" : "Investigator"} tone={r.simulatedCausality ? "neutral" : "teal"} dot={false} /> },
  ];

  return (
    <AppShell>
      <PageHeader
        eyebrow={meta.eyebrow}
        title={meta.title}
        subtitle={meta.subtitle}
        actions={
          <>
            {(view === "adverse-events" || view === "serious-events") && perms.canManageSafetyEvents && (
              <Button
                onClick={() => {
                  setEditingAe(null);
                  setAeForm({
                    eventCode: "",
                    participantId: "",
                    eventTerm: "",
                    eventDescription: "",
                    eventDate: new Date().toISOString().slice(0, 10),
                    severity: "MODERATE",
                    serious: view === "serious-events",
                    expectedness: "Unexpected",
                    eventStatus: "OPEN",
                  });
                  setAeDialogOpen(true);
                }}
              >
                <Plus className="size-4" /> Report event
              </Button>
            )}
            {view === "causality" && perms.canAssessCausality && (
              <Button onClick={() => setCausalityDialogOpen(true)}>
                <Scale className="size-4" /> New causality assessment
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total AE reports" value={eventsQ.data?.totalElements ?? allEvents.length} icon={<ShieldAlert className="size-4" />} accent="primary" />
        <KpiCard label="Serious events (SAE)" value={saeEvents.length} icon={<AlertOctagon className="size-4" />} accent="danger" />
        <KpiCard label="Open / Under review" value={openReview.length} accent="warning" />
        <KpiCard label="Causality assessments" value={causalityAllQ.data?.totalElements ?? causalityList.length} icon={<Scale className="size-4" />} accent="teal" />
      </div>

      {view === "assessments" && safetyTrend.length > 0 && (
        <Section title="Monthly safety trend" description="Adverse events and serious events by onset month">
          <TrendLines
            data={safetyTrend as unknown as Record<string, string | number>[]}
            series={[
              { key: "ae", label: "Non-serious AE", color: "var(--color-chart-1)" },
              { key: "sae", label: "SAE", color: "var(--color-chart-5)" },
            ]}
          />
        </Section>
      )}

      {view === "causality" ? (
        <Section
          title="Append-only causality log"
          description="Historical investigator causality determinations cannot be overwritten"
          bodyClassName="p-0"
        >
          <DataTable
            rows={causalityList}
            columns={causalityCols}
            pageSize={12}
            searchPlaceholder="Search assessment code, event code, outcome or assessor…"
            searchKeys={(r) => `${r.assessmentCode} ${r.eventCode} ${r.assessmentOutcome} ${r.investigatorUsername || ""}`}
          />
        </Section>
      ) : (
        <Section
          title={view === "serious-events" ? "SAE case register" : "Safety event register"}
          description="Select any case to inspect full details and append causality assessments"
          bodyClassName="p-0"
        >
          <DataTable
            rows={filteredEvents}
            columns={eventCols}
            pageSize={12}
            onRowClick={(r) => setSelectedEvent(r)}
            searchPlaceholder="Search event code, participant or reaction…"
            searchKeys={(r) => `${r.eventCode} ${r.participantCode} ${r.eventTerm}`}
            filters={
              <>
                <FilterSelect label="Severity" value={severityFilter} onChange={setSeverityFilter} options={[...EVENT_SEVERITIES]} />
                <FilterSelect label="Status" value={statusFilter} onChange={setStatusFilter} options={[...EVENT_STATUSES]} />
              </>
            }
          />
        </Section>
      )}

      <Disclaimer>
        Investigator causality assessments are recorded separately from early risk indicators and never assigned automatically by analytics.
      </Disclaimer>

      <Sheet open={Boolean(selectedEvent)} onOpenChange={(o) => !o && setSelectedEvent(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {selectedEvent && (
            <>
              <SheetHeader>
                <SheetTitle>{selectedEvent.eventCode} · {selectedEvent.eventTerm}</SheetTitle>
                <SheetDescription>
                  {selectedEvent.participantCode} · {selectedEvent.serious ? "SAE" : "AE"} · {selectedEvent.severity}
                </SheetDescription>
              </SheetHeader>
              <div className="mt-5 space-y-4 text-xs">
                <p className="rounded-lg border border-border bg-secondary/40 p-3">{selectedEvent.eventDescription}</p>
                <dl className="grid grid-cols-2 gap-2">
                  <div><dt className="text-muted-foreground">Onset</dt><dd className="font-medium">{formatDate(selectedEvent.eventDate)}</dd></div>
                  <div><dt className="text-muted-foreground">Reporting deadline</dt><dd className="font-medium">{formatDate(selectedEvent.reportingDeadline)}</dd></div>
                  <div><dt className="text-muted-foreground">Expectedness</dt><dd className="font-medium">{selectedEvent.expectedness || "—"}</dd></div>
                  <div><dt className="text-muted-foreground">Hospitalization</dt><dd className="font-medium">{selectedEvent.hospitalizationIndicator ? "Yes" : "No"}</dd></div>
                </dl>

                <div className="flex items-center justify-between pt-2">
                  <h3 className="text-sm font-semibold">Causality assessments</h3>
                  {perms.canAssessCausality && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setCausalityForm((prev) => ({ ...prev, adverseEventId: String(selectedEvent.id) }));
                        setCausalityDialogOpen(true);
                      }}
                    >
                      <Plus className="size-3.5" /> Append assessment
                    </Button>
                  )}
                </div>

                {(selectedCausalityQ.data || []).length === 0 ? (
                  <p className="text-muted-foreground">No causality assessments recorded for this event.</p>
                ) : (
                  <div className="space-y-2">
                    {(selectedCausalityQ.data || []).map((c) => (
                      <div key={c.id} className="rounded-lg border border-border p-3">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">{c.assessmentCode}</span>
                          <StatusBadge value={c.assessmentOutcome} dot={false} />
                        </div>
                        <p className="mt-1 text-muted-foreground">
                          {c.assessmentMethod} · {formatDate(c.assessmentDate)} · {c.simulatedCausality ? "Simulated synthetic record" : "Investigator recorded"}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={aeDialogOpen} onOpenChange={(o) => { setAeDialogOpen(o); if (!o) setEditingAe(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingAe ? `Edit ${editingAe.eventCode}` : "Report adverse event"}</DialogTitle>
            <DialogDescription>Record clinical event details separately from causality assessment.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e: FormEvent) => { e.preventDefault(); saveAeMutation.mutate(); }} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1"><Label>Event code</Label><Input required disabled={Boolean(editingAe)} value={aeForm.eventCode} onChange={(e) => setAeForm({ ...aeForm, eventCode: e.target.value })} /></div>
              <div className="space-y-1"><Label>Onset date</Label><Input type="date" required value={aeForm.eventDate} onChange={(e) => setAeForm({ ...aeForm, eventDate: e.target.value })} /></div>
            </div>
            <div className="space-y-1">
              <Label>Participant</Label>
              <select required value={aeForm.participantId} onChange={(e) => setAeForm({ ...aeForm, participantId: e.target.value })} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">
                <option value="">Select participant…</option>
                {(partsQ.data?.items || []).map((p) => <option key={p.id} value={p.id}>{p.participantCode} · {p.trialCode}</option>)}
              </select>
            </div>
            <div className="space-y-1"><Label>Event term</Label><Input required value={aeForm.eventTerm} onChange={(e) => setAeForm({ ...aeForm, eventTerm: e.target.value })} /></div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1"><Label>Severity</Label><select value={aeForm.severity} onChange={(e) => setAeForm({ ...aeForm, severity: e.target.value })} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">{EVENT_SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="space-y-1"><Label>Status</Label><select value={aeForm.eventStatus} onChange={(e) => setAeForm({ ...aeForm, eventStatus: e.target.value })} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">{EVENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
              <label className="flex items-center gap-2 pt-6 text-xs"><input type="checkbox" checked={aeForm.serious} onChange={(e) => setAeForm({ ...aeForm, serious: e.target.checked })} /> SAE</label>
            </div>
            <div className="space-y-1"><Label>Description</Label><Textarea required rows={2} value={aeForm.eventDescription} onChange={(e) => setAeForm({ ...aeForm, eventDescription: e.target.value })} /></div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAeDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saveAeMutation.isPending}>{editingAe ? "Save changes" : "Submit event"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={causalityDialogOpen} onOpenChange={setCausalityDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Append causality assessment</DialogTitle>
            <DialogDescription>Investigator determination is append-only and cannot overwrite prior entries.</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e: FormEvent) => { e.preventDefault(); createCausalityMutation.mutate(); }} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1"><Label>Assessment code</Label><Input required value={causalityForm.assessmentCode} onChange={(e) => setCausalityForm({ ...causalityForm, assessmentCode: e.target.value })} /></div>
              <div className="space-y-1"><Label>Assessment date</Label><Input type="date" required value={causalityForm.assessmentDate} onChange={(e) => setCausalityForm({ ...causalityForm, assessmentDate: e.target.value })} /></div>
            </div>
            <div className="space-y-1">
              <Label>Adverse event</Label>
              <select required value={causalityForm.adverseEventId} onChange={(e) => setCausalityForm({ ...causalityForm, adverseEventId: e.target.value })} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">
                <option value="">Select event…</option>
                {allEvents.map((ev) => <option key={ev.id} value={ev.id}>{ev.eventCode} · {ev.eventTerm}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label>Suspected product (optional)</Label>
              <select value={causalityForm.suspectedProductId} onChange={(e) => setCausalityForm({ ...causalityForm, suspectedProductId: e.target.value })} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">
                <option value="">None / Unspecified</option>
                {(productsQ.data?.items || []).map((p) => <option key={p.id} value={p.id}>{p.productCode} · {p.productName}</option>)}
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1"><Label>Method</Label><select value={causalityForm.assessmentMethod} onChange={(e) => setCausalityForm({ ...causalityForm, assessmentMethod: e.target.value })} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">{CAUSALITY_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}</select></div>
              <div className="space-y-1"><Label>Category</Label><select value={causalityForm.assessmentOutcome} onChange={(e) => setCausalityForm({ ...causalityForm, assessmentOutcome: e.target.value })} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">{CAUSALITY_OUTCOMES.map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
            </div>
            <div className="space-y-1"><Label>Clinical rationale</Label><Textarea rows={2} value={causalityForm.assessmentNotes} onChange={(e) => setCausalityForm({ ...causalityForm, assessmentNotes: e.target.value })} /></div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCausalityDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createCausalityMutation.isPending}>Record assessment</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
