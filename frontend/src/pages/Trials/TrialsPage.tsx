import { useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { trialService } from "@/services/trialService";
import { usePermissions } from "@/hooks/usePermissions";
import { TRIAL_PHASES, TRIAL_STATUSES } from "@/utils/constants";
import type { Trial } from "@/types/ctms";
import { AppShell } from "@/components/trialguard/AppShell";
import {
  PageHeader,
  ProgressBar,
  Section,
  StatusBadge,
} from "@/components/trialguard/primitives";
import { DataTable, FilterSelect, type Column } from "@/components/trialguard/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const EMPTY_FORM = {
  trialCode: "",
  trialTitle: "",
  description: "",
  phase: "Phase II",
  therapeuticArea: "",
  protocolNumber: "",
  sponsor: "AyuTrack Research",
  startDate: new Date().toISOString().slice(0, 10),
  endDate: "",
  plannedParticipants: 120,
  status: "RECRUITING",
};

export default function TrialsPage() {
  const navigate = useNavigate();
  const perms = usePermissions();
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [phaseFilter, setPhaseFilter] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Trial | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Trial | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const trialsQ = useQuery({
    queryKey: ["trials-list"],
    queryFn: ({ signal }) => trialService.list({ page: 0, size: 500 }, signal),
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        trialCode: form.trialCode.trim(),
        trialTitle: form.trialTitle.trim(),
        description: form.description.trim() || null,
        phase: form.phase,
        therapeuticArea: form.therapeuticArea.trim() || null,
        protocolNumber: form.protocolNumber.trim(),
        sponsor: form.sponsor.trim(),
        startDate: form.startDate,
        endDate: form.endDate || null,
        plannedParticipants: Number(form.plannedParticipants) || 0,
        status: form.status,
      };
      if (editing) {
        return trialService.update(editing.id, payload);
      }
      return trialService.create(payload);
    },
    onSuccess: () => {
      toast.success(editing ? "Clinical trial updated" : "Clinical trial created");
      qc.invalidateQueries({ queryKey: ["trials-list"] });
      qc.invalidateQueries({ queryKey: ["dash-trials"] });
      qc.invalidateQueries({ queryKey: ["sim-trials"] });
      qc.invalidateQueries({ queryKey: ["ri-trials"] });
      setDialogOpen(false);
      setEditing(null);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to save trial");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => trialService.deactivate(id),
    onSuccess: () => {
      toast.success("Clinical trial deactivated");
      qc.invalidateQueries({ queryKey: ["trials-list"] });
      qc.invalidateQueries({ queryKey: ["dash-trials"] });
      qc.invalidateQueries({ queryKey: ["sim-trials"] });
      qc.invalidateQueries({ queryKey: ["ri-trials"] });
      setDeleteTarget(null);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "Failed to deactivate trial");
    },
  });

  const rows = useMemo(() => {
    const items = trialsQ.data?.items || [];
    return items.filter(
      (s) =>
        (!statusFilter || s.status === statusFilter) && (!phaseFilter || s.phase === phaseFilter),
    );
  }, [trialsQ.data, statusFilter, phaseFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  };

  const openEdit = (t: Trial) => {
    setEditing(t);
    setForm({
      trialCode: t.trialCode,
      trialTitle: t.trialTitle,
      description: t.description || "",
      phase: t.phase || "Phase II",
      therapeuticArea: t.therapeuticArea || "",
      protocolNumber: t.protocolNumber || "",
      sponsor: t.sponsor || "",
      startDate: t.startDate || "",
      endDate: t.endDate || "",
      plannedParticipants: t.plannedParticipants || 0,
      status: t.status,
    });
    setDialogOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    saveMutation.mutate();
  };

  const columns: Column<Trial>[] = [
    {
      key: "trialCode",
      header: "Study",
      sortValue: (r) => r.trialCode,
      render: (r) => (
        <div className="min-w-48">
          <p className="font-medium">{r.trialCode}</p>
          <p className="max-w-xs truncate text-[11px] text-muted-foreground">{r.trialTitle}</p>
        </div>
      ),
    },
    { key: "phase", header: "Phase", sortValue: (r) => r.phase, render: (r) => <span className="text-xs">{r.phase}</span> },
    { key: "area", header: "Area", render: (r) => <span className="text-xs">{r.therapeuticArea || "—"}</span> },
    { key: "sponsor", header: "Sponsor", render: (r) => <span className="text-xs">{r.sponsor}</span> },
    { key: "sites", header: "Sites", sortValue: (r) => r.numberOfSites, render: (r) => <span className="text-numeric text-xs tabular-nums">{r.numberOfSites}</span> },
    {
      key: "progress",
      header: "Recruitment",
      sortValue: (r) => (r.plannedParticipants > 0 ? r.enrolledParticipants / r.plannedParticipants : 0),
      render: (r) => {
        const pct = r.plannedParticipants > 0 ? Math.round((r.enrolledParticipants / r.plannedParticipants) * 100) : 0;
        return (
          <ProgressBar
            value={pct}
            tone={pct < 60 ? "warning" : "teal"}
            label={`${r.enrolledParticipants}/${r.plannedParticipants} · ${pct}%`}
          />
        );
      },
    },
    { key: "status", header: "Status", sortValue: (r) => r.status, render: (r) => <StatusBadge value={r.status} /> },
    {
      key: "actions",
      header: "Actions",
      render: (r) =>
        perms.canManageTrials || perms.canDeleteTrials ? (
          <div className="flex gap-1.5">
            {perms.canManageTrials && (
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
            {perms.canDeleteTrials && (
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

  return (
    <AppShell>
      <PageHeader
        eyebrow="Registry"
        title="Clinical trials"
        subtitle={`${rows.length} studies loaded from the CTMS registry.`}
        actions={
          perms.canManageTrials && (
            <Button onClick={openCreate}>
              <Plus className="size-4" /> New trial
            </Button>
          )
        }
      />

      <Section title="Study portfolio" description="Select a trial to open its protocol, sites and treatment arms" bodyClassName="p-0">
        <DataTable
          rows={rows}
          columns={columns}
          pageSize={12}
          searchPlaceholder="Search trial code, title, protocol or area…"
          searchKeys={(r) => `${r.trialCode} ${r.trialTitle} ${r.protocolNumber} ${r.therapeuticArea || ""}`}
          onRowClick={(r) => navigate(`/trials/${r.id}`)}
          emptyTitle={trialsQ.isLoading ? "Loading clinical trials…" : "No trials match these filters"}
          filters={
            <>
              <FilterSelect label="Status" value={statusFilter} onChange={setStatusFilter} options={[...TRIAL_STATUSES]} />
              <FilterSelect label="Phase" value={phaseFilter} onChange={setPhaseFilter} options={[...TRIAL_PHASES]} />
            </>
          }
        />
      </Section>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing.trialCode}` : "Create clinical trial"}</DialogTitle>
            <DialogDescription>Protocol metadata and recruitment targets.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="trialCode">Trial code</Label>
                <Input
                  id="trialCode"
                  required
                  disabled={Boolean(editing)}
                  value={form.trialCode}
                  onChange={(e) => setForm({ ...form, trialCode: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="protocolNumber">Protocol number</Label>
                <Input
                  id="protocolNumber"
                  required
                  value={form.protocolNumber}
                  onChange={(e) => setForm({ ...form, protocolNumber: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="trialTitle">Study title</Label>
              <Input
                id="trialTitle"
                required
                value={form.trialTitle}
                onChange={(e) => setForm({ ...form, trialTitle: e.target.value })}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="phase">Phase</Label>
                <select
                  id="phase"
                  value={form.phase}
                  onChange={(e) => setForm({ ...form, phase: e.target.value })}
                  className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm"
                >
                  {TRIAL_PHASES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="status">Status</Label>
                <select
                  id="status"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm"
                >
                  {TRIAL_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="planned">Target sample</Label>
                <Input
                  id="planned"
                  type="number"
                  min={1}
                  value={form.plannedParticipants}
                  onChange={(e) => setForm({ ...form, plannedParticipants: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="area">Therapeutic area</Label>
                <Input
                  id="area"
                  value={form.therapeuticArea}
                  onChange={(e) => setForm({ ...form, therapeuticArea: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sponsor">Sponsor</Label>
                <Input
                  id="sponsor"
                  required
                  value={form.sponsor}
                  onChange={(e) => setForm({ ...form, sponsor: e.target.value })}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="startDate">Start date</Label>
                <Input
                  id="startDate"
                  type="date"
                  required
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="endDate">End date</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="desc">Description</Label>
              <Textarea
                id="desc"
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Saving…" : editing ? "Save changes" : "Create trial"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Deactivate trial {deleteTarget?.trialCode}?</DialogTitle>
            <DialogDescription>
              This marks the clinical trial inactive and hides it from active listings while preserving clinical audit history.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
            >
              {deleteMutation.isPending ? "Deactivating…" : "Deactivate"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
