import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { participantService } from "@/services/participantService";
import { trialService } from "@/services/trialService";
import { siteService } from "@/services/siteService";
import { usePermissions } from "@/hooks/usePermissions";
import { ENROLLMENT_STATUSES } from "@/utils/constants";
import { formatDate } from "@/utils/format";
import type { Participant } from "@/types/ctms";
import { AppShell } from "@/components/trialguard/AppShell";
import {
  Disclaimer,
  KpiCard,
  PageHeader,
  Section,
  StatusBadge,
} from "@/components/trialguard/primitives";
import { DataTable, FilterSelect, type Column } from "@/components/trialguard/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function ParticipantsPage() {
  const perms = usePermissions();
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [selected, setSelected] = useState<Participant | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    participantCode: "",
    trialId: "",
    siteId: "",
    age: 42,
    sex: "F",
    enrollmentStatus: "ENROLLED",
    enrollmentDate: new Date().toISOString().slice(0, 10),
  });

  const partsQ = useQuery({
    queryKey: ["participants-list"],
    queryFn: ({ signal }) => participantService.list({ page: 0, size: 200 }, signal),
  });
  const trialsQ = useQuery({
    queryKey: ["parts-trials-ref"],
    queryFn: ({ signal }) => trialService.list({ page: 0, size: 100 }, signal),
    enabled: createOpen,
  });
  const sitesQ = useQuery({
    queryKey: ["parts-sites-ref"],
    queryFn: ({ signal }) => siteService.list({ page: 0, size: 100 }, signal),
    enabled: createOpen,
  });

  const visitsQ = useQuery({
    queryKey: ["part-visits", selected?.id],
    queryFn: ({ signal }) => participantService.listVisits(selected!.id, signal),
    enabled: Boolean(selected),
  });
  const exposuresQ = useQuery({
    queryKey: ["part-exposures", selected?.id],
    queryFn: ({ signal }) => participantService.listExposures(selected!.id, signal),
    enabled: Boolean(selected),
  });
  const conmedsQ = useQuery({
    queryKey: ["part-conmeds", selected?.id],
    queryFn: ({ signal }) => participantService.listConMeds(selected!.id, signal),
    enabled: Boolean(selected),
  });
  const eventsQ = useQuery({
    queryKey: ["part-events", selected?.id],
    queryFn: ({ signal }) => participantService.listAdverseEvents(selected!.id, signal),
    enabled: Boolean(selected),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      participantService.create({
        participantCode: form.participantCode.trim(),
        trialId: Number(form.trialId),
        siteId: Number(form.siteId),
        age: Number(form.age),
        sex: form.sex,
        enrollmentStatus: form.enrollmentStatus,
        enrollmentDate: form.enrollmentDate,
      }),
    onSuccess: () => {
      toast.success("Participant enrolled");
      qc.invalidateQueries({ queryKey: ["participants-list"] });
      setCreateOpen(false);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to enroll participant"),
  });

  const allParts = partsQ.data?.items || [];
  const rows = useMemo(
    () => allParts.filter((p) => !statusFilter || p.enrollmentStatus === statusFilter),
    [allParts, statusFilter],
  );

  const count = (s: string) => allParts.filter((p) => p.enrollmentStatus === s).length;

  const columns: Column<Participant>[] = [
    { key: "id", header: "Participant", sortValue: (r) => r.participantCode, render: (r) => <span className="font-medium">{r.participantCode}</span> },
    { key: "trial", header: "Trial", sortValue: (r) => r.trialCode, render: (r) => <span className="text-xs">{r.trialCode}</span> },
    { key: "site", header: "Site", render: (r) => <span className="text-xs">{r.siteCode}</span> },
    { key: "ageSex", header: "Age / Sex", render: (r) => <span className="text-xs">{r.age} · {r.sex || "—"}</span> },
    { key: "date", header: "Enrolled", render: (r) => <span className="text-xs">{formatDate(r.enrollmentDate)}</span> },
    { key: "history", header: "History score", sortValue: (r) => r.medicalHistoryScore ?? 0, render: (r) => <span className="text-xs tabular-nums">{r.medicalHistoryScore ?? "—"}</span> },
    { key: "status", header: "Status", sortValue: (r) => r.enrollmentStatus, render: (r) => <StatusBadge value={r.enrollmentStatus} /> },
  ];

  const submitEnroll = (e: FormEvent) => {
    e.preventDefault();
    createMutation.mutate();
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="Enrolment"
        title="Participants"
        subtitle="Synthetic participant identifiers only — select a row to inspect visits, exposure and safety."
        actions={
          perms.canManageParticipants && (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="size-4" /> Enroll participant
            </Button>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total participants" value={partsQ.data?.totalElements ?? allParts.length} icon={<Users className="size-4" />} accent="primary" />
        <KpiCard label="Active / Enrolled" value={count("ACTIVE") + count("ENROLLED")} accent="teal" />
        <KpiCard label="Completed" value={count("COMPLETED")} accent="success" />
        <KpiCard label="Withdrawn / Screen fail" value={count("WITHDRAWN") + count("SCREEN_FAILED")} accent="warning" />
      </div>

      <Section title="Participant register" bodyClassName="p-0">
        <DataTable
          rows={rows}
          columns={columns}
          pageSize={12}
          onRowClick={(r) => setSelected(r)}
          searchPlaceholder="Search participant code, study or site…"
          searchKeys={(r) => `${r.participantCode} ${r.trialCode} ${r.siteCode}`}
          filters={<FilterSelect label="Status" value={statusFilter} onChange={setStatusFilter} options={[...ENROLLMENT_STATUSES]} />}
        />
      </Section>

      <Disclaimer>
        Participant identifiers are synthetic. Access to clinical details is governed by role permissions.
      </Disclaimer>

      <Sheet open={Boolean(selected)} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle>{selected.participantCode}</SheetTitle>
                <SheetDescription>
                  {selected.trialCode} · {selected.siteCode} · Age {selected.age} · {selected.enrollmentStatus}
                </SheetDescription>
              </SheetHeader>
              <Tabs defaultValue="exposures" className="mt-5">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="exposures">Exposure</TabsTrigger>
                  <TabsTrigger value="conmeds">ConMeds</TabsTrigger>
                  <TabsTrigger value="visits">Visits</TabsTrigger>
                  <TabsTrigger value="safety">Safety</TabsTrigger>
                </TabsList>
                <TabsContent value="exposures" className="mt-4 space-y-2.5">
                  {(exposuresQ.data || []).length === 0 ? (
                    <p className="text-xs text-muted-foreground">No treatment exposures recorded.</p>
                  ) : (
                    (exposuresQ.data || []).map((ex) => (
                      <div key={ex.id} className="rounded-lg border border-border p-3 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">{ex.productName} ({ex.productCode})</span>
                          <StatusBadge value={ex.exposureStatus} dot={false} />
                        </div>
                        <p className="mt-1 text-muted-foreground">
                          {ex.dose ?? "—"} {ex.doseUnit || ""} · {ex.route || "—"} · {ex.frequency || "—"}
                        </p>
                      </div>
                    ))
                  )}
                </TabsContent>
                <TabsContent value="conmeds" className="mt-4 space-y-2.5">
                  {(conmedsQ.data || []).length === 0 ? (
                    <p className="text-xs text-muted-foreground">No concomitant medications recorded.</p>
                  ) : (
                    (conmedsQ.data || []).map((c) => (
                      <div key={c.id} className="rounded-lg border border-border p-3 text-xs">
                        <p className="font-semibold">{c.medicationName || c.medicationCode}</p>
                        <p className="mt-1 text-muted-foreground">
                          {c.dose || "—"} · {c.route || "—"} · {c.indication || "No indication noted"}
                        </p>
                      </div>
                    ))
                  )}
                </TabsContent>
                <TabsContent value="visits" className="mt-4 space-y-2.5">
                  {(visitsQ.data || []).length === 0 ? (
                    <p className="text-xs text-muted-foreground">No visits scheduled.</p>
                  ) : (
                    (visitsQ.data || []).map((v) => (
                      <div key={v.id} className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
                        <div>
                          <p className="font-semibold">Visit {v.visitNumber} · {v.visitCode}</p>
                          <p className="text-muted-foreground">Scheduled {formatDate(v.scheduledDate)}</p>
                        </div>
                        <StatusBadge value={v.visitStatus} dot={false} />
                      </div>
                    ))
                  )}
                </TabsContent>
                <TabsContent value="safety" className="mt-4 space-y-2.5">
                  {(eventsQ.data || []).length === 0 ? (
                    <p className="text-xs text-muted-foreground">No adverse events recorded.</p>
                  ) : (
                    (eventsQ.data || []).map((ev) => (
                      <div key={ev.id} className="rounded-lg border border-border p-3 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">{ev.eventCode} · {ev.eventTerm}</span>
                          <StatusBadge value={ev.serious ? "SAE" : ev.severity} dot={false} />
                        </div>
                        <p className="mt-1 text-muted-foreground">{formatDate(ev.eventDate)} · {ev.eventStatus}</p>
                      </div>
                    ))
                  )}
                </TabsContent>
              </Tabs>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Enroll participant</DialogTitle>
          </DialogHeader>
          <form onSubmit={submitEnroll} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Participant code</Label>
                <Input required value={form.participantCode} onChange={(e) => setForm({ ...form, participantCode: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>Status</Label>
                <select value={form.enrollmentStatus} onChange={(e) => setForm({ ...form, enrollmentStatus: e.target.value })} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">
                  {ENROLLMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Clinical trial</Label>
              <select required value={form.trialId} onChange={(e) => setForm({ ...form, trialId: e.target.value })} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">
                <option value="">Select study…</option>
                {(trialsQ.data?.items || []).map((t) => <option key={t.id} value={t.id}>{t.trialCode} · {t.trialTitle}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label>Research site</Label>
              <select required value={form.siteId} onChange={(e) => setForm({ ...form, siteId: e.target.value })} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">
                <option value="">Select site…</option>
                {(sitesQ.data?.items || []).map((s) => <option key={s.id} value={s.id}>{s.siteCode} · {s.siteName}</option>)}
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label>Age</Label>
                <Input type="number" min={1} value={form.age} onChange={(e) => setForm({ ...form, age: Number(e.target.value) })} />
              </div>
              <div className="space-y-1">
                <Label>Sex</Label>
                <select value={form.sex} onChange={(e) => setForm({ ...form, sex: e.target.value })} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">
                  <option value="F">Female</option>
                  <option value="M">Male</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>Enrolled date</Label>
                <Input type="date" value={form.enrollmentDate} onChange={(e) => setForm({ ...form, enrollmentDate: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending}>Enroll</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
