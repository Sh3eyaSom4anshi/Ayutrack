import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2, Users } from "lucide-react";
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
  const [editing, setEditing] = useState<Participant | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Participant | null>(null);
  const [conMedOpen, setConMedOpen] = useState(false);
  const [conMedForm, setConMedForm] = useState({
    medicationCode: "",
    medicationName: "",
    dose: "",
    route: "Oral",
    indication: "",
  });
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
    queryFn: ({ signal }) => participantService.list({ page: 0, size: 500 }, signal),
  });
  const trialsQ = useQuery({
    queryKey: ["parts-trials-ref"],
    queryFn: ({ signal }) => trialService.list({ page: 0, size: 500 }, signal),
    enabled: createOpen,
  });
  const sitesQ = useQuery({
    queryKey: ["parts-sites-ref"],
    queryFn: ({ signal }) => siteService.list({ page: 0, size: 500 }, signal),
    enabled: createOpen,
  });
  const trialSitesQ = useQuery({
    queryKey: ["parts-trial-sites-ref", form.trialId],
    queryFn: ({ signal }) => trialService.listSites(form.trialId, signal),
    enabled: createOpen && Boolean(form.trialId),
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

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        participantCode: form.participantCode.trim(),
        trialId: Number(form.trialId),
        siteId: Number(form.siteId),
        age: Number(form.age),
        sex: form.sex,
        enrollmentStatus: form.enrollmentStatus,
        enrollmentDate: form.enrollmentDate || null,
      };
      return editing
        ? participantService.update(editing.id, payload)
        : participantService.create(payload);
    },
    onSuccess: () => {
      toast.success(editing ? "Participant updated" : "Participant enrolled");
      qc.invalidateQueries({ queryKey: ["participants-list"] });
      qc.invalidateQueries({ queryKey: ["dash-participants"] });
      qc.invalidateQueries({ queryKey: ["ri-participants"] });
      setCreateOpen(false);
      setEditing(null);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to save participant"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => participantService.delete(id),
    onSuccess: () => {
      toast.success("Participant deleted");
      qc.invalidateQueries({ queryKey: ["participants-list"] });
      qc.invalidateQueries({ queryKey: ["dash-participants"] });
      qc.invalidateQueries({ queryKey: ["ri-participants"] });
      if (selected && deleteTarget && selected.id === deleteTarget.id) {
        setSelected(null);
      }
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to delete participant"),
  });

  const addConMedMutation = useMutation({
    mutationFn: () =>
      participantService.addConMed({
        medicationCode: conMedForm.medicationCode.trim(),
        participantId: selected!.id,
        medicationName: conMedForm.medicationName.trim(),
        dose: conMedForm.dose.trim() || null,
        route: conMedForm.route.trim() || null,
        indication: conMedForm.indication.trim() || null,
      }),
    onSuccess: () => {
      toast.success("Concomitant medication recorded");
      qc.invalidateQueries({ queryKey: ["part-conmeds", selected?.id] });
      setConMedOpen(false);
      setConMedForm({ medicationCode: "", medicationName: "", dose: "", route: "Oral", indication: "" });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to record concomitant medication"),
  });

  const deleteConMedMutation = useMutation({
    mutationFn: (id: number) => participantService.deleteConMed(id),
    onSuccess: () => {
      toast.success("Concomitant medication removed");
      qc.invalidateQueries({ queryKey: ["part-conmeds", selected?.id] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to remove concomitant medication"),
  });

  const allParts = partsQ.data?.items || [];
  const rows = useMemo(
    () => allParts.filter((p) => !statusFilter || p.enrollmentStatus === statusFilter),
    [allParts, statusFilter],
  );

  const count = (s: string) => allParts.filter((p) => p.enrollmentStatus === s).length;

  const openEdit = (p: Participant) => {
    setEditing(p);
    setForm({
      participantCode: p.participantCode,
      trialId: String(p.trialId),
      siteId: String(p.siteId),
      age: p.age,
      sex: p.sex || "F",
      enrollmentStatus: p.enrollmentStatus,
      enrollmentDate: p.enrollmentDate || new Date().toISOString().slice(0, 10),
    });
    setCreateOpen(true);
  };

  const availableSites = useMemo(() => {
    const assigned = trialSitesQ.data || [];
    if (form.trialId && assigned.length > 0) {
      return assigned.map((ts) => ({
        id: ts.siteId,
        siteCode: ts.siteCode,
        siteName: ts.siteName,
      }));
    }
    return (sitesQ.data?.items || []).map((s) => ({
      id: s.id,
      siteCode: s.siteCode,
      siteName: s.siteName,
    }));
  }, [form.trialId, trialSitesQ.data, sitesQ.data]);

  const columns: Column<Participant>[] = [
    { key: "id", header: "Participant", sortValue: (r) => r.participantCode, render: (r) => <span className="font-medium">{r.participantCode}</span> },
    { key: "trial", header: "Trial", sortValue: (r) => r.trialCode, render: (r) => <span className="text-xs">{r.trialCode}</span> },
    { key: "site", header: "Site", render: (r) => <span className="text-xs">{r.siteCode}</span> },
    { key: "ageSex", header: "Age / Sex", render: (r) => <span className="text-xs">{r.age} · {r.sex || "—"}</span> },
    { key: "date", header: "Enrolled", render: (r) => <span className="text-xs">{formatDate(r.enrollmentDate)}</span> },
    { key: "history", header: "History score", sortValue: (r) => r.medicalHistoryScore ?? 0, render: (r) => <span className="text-xs tabular-nums">{r.medicalHistoryScore ?? "—"}</span> },
    { key: "status", header: "Status", sortValue: (r) => r.enrollmentStatus, render: (r) => <StatusBadge value={r.enrollmentStatus} /> },
    {
      key: "actions",
      header: "Actions",
      render: (r) =>
        perms.canManageParticipants || perms.isAdmin ? (
          <div className="flex gap-1.5">
            {perms.canManageParticipants && (
              <Button
                variant="outline"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  openEdit(r);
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
                  setDeleteTarget(r);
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

  const submitEnroll = (e: FormEvent) => {
    e.preventDefault();
    saveMutation.mutate();
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="Enrolment"
        title="Participants"
        subtitle="Synthetic participant identifiers only — select a row to inspect visits, exposure and safety."
        actions={
          perms.canManageParticipants && (
            <Button
              onClick={() => {
                setEditing(null);
                setForm({
                  participantCode: "",
                  trialId: "",
                  siteId: "",
                  age: 42,
                  sex: "F",
                  enrollmentStatus: "ENROLLED",
                  enrollmentDate: new Date().toISOString().slice(0, 10),
                });
                setCreateOpen(true);
              }}
            >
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
                  {perms.canManageExposures && (
                    <div className="flex justify-end">
                      <Button size="sm" variant="outline" onClick={() => setConMedOpen(true)}>
                        <Plus className="size-3.5" /> Add ConMed
                      </Button>
                    </div>
                  )}
                  {(conmedsQ.data || []).length === 0 ? (
                    <p className="text-xs text-muted-foreground">No concomitant medications recorded.</p>
                  ) : (
                    (conmedsQ.data || []).map((c) => (
                      <div key={c.id} className="flex items-start justify-between gap-2 rounded-lg border border-border p-3 text-xs">
                        <div>
                          <p className="font-semibold">{c.medicationName || c.medicationCode}</p>
                          <p className="mt-1 text-muted-foreground">
                            {c.dose || "—"} · {c.route || "—"} · {c.indication || "No indication noted"}
                          </p>
                        </div>
                        {perms.canManageExposures && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            onClick={() => deleteConMedMutation.mutate(c.id)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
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

      <Dialog open={createOpen} onOpenChange={(o) => { setCreateOpen(o); if (!o) setEditing(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing.participantCode}` : "Enroll participant"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submitEnroll} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Participant code</Label>
                <Input required disabled={Boolean(editing)} value={form.participantCode} onChange={(e) => setForm({ ...form, participantCode: e.target.value })} />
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
              <select required value={form.trialId} onChange={(e) => setForm({ ...form, trialId: e.target.value, siteId: "" })} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">
                <option value="">Select study…</option>
                {(trialsQ.data?.items || []).map((t) => <option key={t.id} value={t.id}>{t.trialCode} · {t.trialTitle}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label>Research site</Label>
              <select required value={form.siteId} onChange={(e) => setForm({ ...form, siteId: e.target.value })} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">
                <option value="">Select site…</option>
                {availableSites.map((s) => <option key={s.id} value={s.id}>{s.siteCode} · {s.siteName}</option>)}
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label>Age</Label>
                <Input type="number" min={1} max={120} value={form.age} onChange={(e) => setForm({ ...form, age: Number(e.target.value) })} />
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
              <Button type="submit" disabled={saveMutation.isPending}>{saveMutation.isPending ? "Saving…" : editing ? "Save changes" : "Enroll"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={conMedOpen} onOpenChange={setConMedOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Record concomitant medication</DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); addConMedMutation.mutate(); }} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1"><Label>Medication code</Label><Input required value={conMedForm.medicationCode} onChange={(e) => setConMedForm({ ...conMedForm, medicationCode: e.target.value })} /></div>
              <div className="space-y-1"><Label>Medication name</Label><Input required value={conMedForm.medicationName} onChange={(e) => setConMedForm({ ...conMedForm, medicationName: e.target.value })} /></div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1"><Label>Dose</Label><Input value={conMedForm.dose} onChange={(e) => setConMedForm({ ...conMedForm, dose: e.target.value })} /></div>
              <div className="space-y-1"><Label>Route</Label><Input value={conMedForm.route} onChange={(e) => setConMedForm({ ...conMedForm, route: e.target.value })} /></div>
            </div>
            <div className="space-y-1"><Label>Indication</Label><Input value={conMedForm.indication} onChange={(e) => setConMedForm({ ...conMedForm, indication: e.target.value })} /></div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setConMedOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={addConMedMutation.isPending}>Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete participant {deleteTarget?.participantCode}?</DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground">
            This permanently deletes the participant record and its associated visits, exposures, and adverse events from the database.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
            >
              {deleteMutation.isPending ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
