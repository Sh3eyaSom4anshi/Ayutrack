import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarCheck, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { visitService } from "@/services/visitService";
import { participantService } from "@/services/participantService";
import { usePermissions } from "@/hooks/usePermissions";
import { VISIT_STATUSES } from "@/utils/constants";
import { formatDate } from "@/utils/format";
import type { Visit } from "@/types/ctms";
import { AppShell } from "@/components/trialguard/AppShell";
import { KpiCard, PageHeader, Section, StatusBadge } from "@/components/trialguard/primitives";
import { DataTable, FilterSelect, type Column } from "@/components/trialguard/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function VisitsPage() {
  const perms = usePermissions();
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Visit | null>(null);
  const [form, setForm] = useState({
    visitCode: "",
    participantId: "",
    visitNumber: 1,
    visitType: "Follow-up",
    scheduledDate: new Date().toISOString().slice(0, 10),
    actualDate: "",
    visitStatus: "SCHEDULED",
    notes: "",
  });

  const visitsQ = useQuery({
    queryKey: ["visits-list"],
    queryFn: ({ signal }) => visitService.list({ page: 0, size: 1000 }, signal),
  });
  const partsQ = useQuery({
    queryKey: ["visits-parts-ref"],
    queryFn: ({ signal }) => participantService.list({ page: 0, size: 500 }, signal),
    enabled: dialogOpen,
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        visitCode: form.visitCode.trim(),
        participantId: Number(form.participantId),
        visitNumber: Number(form.visitNumber),
        visitType: form.visitType,
        scheduledDate: form.scheduledDate,
        actualDate: form.actualDate || null,
        visitStatus: form.visitStatus,
        notes: form.notes.trim() || null,
      };
      return editing ? visitService.update(editing.id, payload) : visitService.create(payload);
    },
    onSuccess: () => {
      toast.success(editing ? "Visit updated" : "Visit scheduled");
      qc.invalidateQueries({ queryKey: ["visits-list"] });
      qc.invalidateQueries({ queryKey: ["dash-visits"] });
      qc.invalidateQueries({ queryKey: ["mon-visits"] });
      setDialogOpen(false);
      setEditing(null);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to save visit"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => visitService.delete(id),
    onSuccess: () => {
      toast.success("Visit deleted");
      qc.invalidateQueries({ queryKey: ["visits-list"] });
      qc.invalidateQueries({ queryKey: ["dash-visits"] });
      qc.invalidateQueries({ queryKey: ["mon-visits"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to delete visit"),
  });

  const allVisits = visitsQ.data?.items || [];
  const rows = useMemo(
    () => allVisits.filter((v) => !statusFilter || v.visitStatus === statusFilter),
    [allVisits, statusFilter],
  );
  const count = (s: string) => allVisits.filter((v) => v.visitStatus === s).length;

  const openEdit = (v: Visit) => {
    setEditing(v);
    setForm({
      visitCode: v.visitCode,
      participantId: String(v.participantId),
      visitNumber: v.visitNumber,
      visitType: v.visitType || "FOLLOW_UP",
      scheduledDate: v.scheduledDate,
      actualDate: v.actualDate || "",
      visitStatus: v.visitStatus,
      notes: v.notes || "",
    });
    setDialogOpen(true);
  };

  const columns: Column<Visit>[] = [
    { key: "code", header: "Visit", sortValue: (r) => r.visitCode, render: (r) => <span className="font-medium">{r.visitCode}</span> },
    { key: "participant", header: "Participant", sortValue: (r) => r.participantCode, render: (r) => <span className="text-xs">{r.participantCode}</span> },
    { key: "number", header: "Visit #", sortValue: (r) => r.visitNumber, render: (r) => <span className="text-xs tabular-nums">V{r.visitNumber}</span> },
    { key: "type", header: "Type", render: (r) => <span className="text-xs">{r.visitType || "Protocol visit"}</span> },
    { key: "scheduled", header: "Scheduled", sortValue: (r) => r.scheduledDate, render: (r) => <span className="text-xs">{formatDate(r.scheduledDate)}</span> },
    { key: "actual", header: "Actual", render: (r) => <span className="text-xs">{formatDate(r.actualDate)}</span> },
    { key: "status", header: "Status", sortValue: (r) => r.visitStatus, render: (r) => <StatusBadge value={r.visitStatus} /> },
    {
      key: "actions",
      header: "Actions",
      render: (r) =>
        perms.canManageVisits || perms.canManageTrials ? (
          <div className="flex gap-1.5">
            {perms.canManageVisits && (
              <Button variant="outline" size="sm" onClick={() => openEdit(r)}>
                <Pencil className="size-3.5" /> Edit
              </Button>
            )}
            {perms.canManageTrials && (
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive hover:text-destructive"
                onClick={() => deleteMutation.mutate(r.id)}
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

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    saveMutation.mutate();
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="Schedule"
        title="Visits & scheduling"
        subtitle="Scheduled, completed, missed and overdue clinical study visits."
        actions={
          perms.canManageVisits && (
            <Button
              onClick={() => {
                setEditing(null);
                setForm({
                  visitCode: "",
                  participantId: "",
                  visitNumber: 1,
                  visitType: "Follow-up",
                  scheduledDate: new Date().toISOString().slice(0, 10),
                  actualDate: "",
                  visitStatus: "SCHEDULED",
                  notes: "",
                });
                setDialogOpen(true);
              }}
            >
              <Plus className="size-4" /> Schedule visit
            </Button>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Scheduled" value={count("SCHEDULED")} icon={<CalendarCheck className="size-4" />} accent="primary" />
        <KpiCard label="Completed" value={count("COMPLETED")} accent="success" />
        <KpiCard label="Missed" value={count("MISSED")} accent="danger" />
        <KpiCard label="Overdue" value={count("OVERDUE")} accent="warning" />
      </div>

      <Section title="Visit register" bodyClassName="p-0">
        <DataTable
          rows={rows}
          columns={columns}
          pageSize={12}
          searchPlaceholder="Search visit code, participant or type…"
          searchKeys={(r) => `${r.visitCode} ${r.participantCode} ${r.visitType || ""}`}
          filters={<FilterSelect label="Status" value={statusFilter} onChange={setStatusFilter} options={[...VISIT_STATUSES]} />}
        />
      </Section>

      <Dialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) setEditing(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing.visitCode}` : "Schedule visit"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Visit code</Label>
                <Input required disabled={Boolean(editing)} value={form.visitCode} onChange={(e) => setForm({ ...form, visitCode: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>Visit number</Label>
                <Input type="number" min={1} value={form.visitNumber} onChange={(e) => setForm({ ...form, visitNumber: Number(e.target.value) })} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Participant</Label>
              <select required value={form.participantId} onChange={(e) => setForm({ ...form, participantId: e.target.value })} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">
                <option value="">Select participant…</option>
                {(partsQ.data?.items || []).map((p) => (
                  <option key={p.id} value={p.id}>{p.participantCode} · {p.trialCode}</option>
                ))}
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label>Scheduled date</Label>
                <Input type="date" required value={form.scheduledDate} onChange={(e) => setForm({ ...form, scheduledDate: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>Actual date</Label>
                <Input type="date" value={form.actualDate} onChange={(e) => setForm({ ...form, actualDate: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>Status</Label>
                <select value={form.visitStatus} onChange={(e) => setForm({ ...form, visitStatus: e.target.value })} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">
                  {VISIT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saveMutation.isPending}>{saveMutation.isPending ? "Saving…" : editing ? "Save changes" : "Schedule"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
