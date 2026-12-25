import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Link2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { siteService } from "@/services/siteService";
import { trialService } from "@/services/trialService";
import { usePermissions } from "@/hooks/usePermissions";
import { SITE_STATUSES } from "@/utils/constants";
import type { ResearchSite } from "@/types/ctms";
import { AppShell } from "@/components/trialguard/AppShell";
import {
  KpiCard,
  PageHeader,
  ProgressBar,
  Section,
  StatusBadge,
} from "@/components/trialguard/primitives";
import { DataTable, FilterSelect, type Column } from "@/components/trialguard/data-table";
import { BarsChart } from "@/components/trialguard/charts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const EMPTY_SITE = {
  siteCode: "",
  siteName: "",
  tier: "Tier 1",
  qualityScore: 0.9,
  activeInvestigators: 2,
  city: "",
  state: "",
  country: "India",
  principalInvestigator: "",
  contactEmail: "",
  siteStatus: "ACTIVE",
};

export default function SitesPage() {
  const perms = usePermissions();
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [assignSite, setAssignSite] = useState<ResearchSite | null>(null);
  const [assignTrialId, setAssignTrialId] = useState("");
  const [editing, setEditing] = useState<ResearchSite | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ResearchSite | null>(null);
  const [form, setForm] = useState(EMPTY_SITE);

  const sitesQ = useQuery({
    queryKey: ["sites-list"],
    queryFn: ({ signal }) => siteService.list({ page: 0, size: 500 }, signal),
  });
  const trialsQ = useQuery({
    queryKey: ["sites-trials-ref"],
    queryFn: ({ signal }) => trialService.list({ page: 0, size: 500 }, signal),
    enabled: Boolean(assignSite),
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        ...form,
        contactEmail: form.contactEmail.trim() || null,
        qualityScore: Number(form.qualityScore) || 0,
        activeInvestigators: Number(form.activeInvestigators) || 1,
      };
      return editing ? siteService.update(editing.id, payload) : siteService.create(payload);
    },
    onSuccess: () => {
      toast.success(editing ? "Research site updated" : "Research site created");
      qc.invalidateQueries({ queryKey: ["sites-list"] });
      qc.invalidateQueries({ queryKey: ["dash-sites"] });
      qc.invalidateQueries({ queryKey: ["mon-sites"] });
      setDialogOpen(false);
      setEditing(null);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to save site"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => siteService.delete(id),
    onSuccess: () => {
      toast.success("Research site deleted");
      qc.invalidateQueries({ queryKey: ["sites-list"] });
      qc.invalidateQueries({ queryKey: ["dash-sites"] });
      qc.invalidateQueries({ queryKey: ["mon-sites"] });
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to delete site"),
  });

  const assignMutation = useMutation({
    mutationFn: () =>
      siteService.assignToTrial(assignTrialId, assignSite!.id, {
        plannedParticipants: 30,
        siteStatus: "ACTIVE",
      }),
    onSuccess: () => {
      toast.success("Site assigned to trial");
      qc.invalidateQueries({ queryKey: ["trial-sites", assignTrialId] });
      qc.invalidateQueries({ queryKey: ["trials-list"] });
      setAssignSite(null);
      setAssignTrialId("");
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to assign site"),
  });

  const allSites = sitesQ.data?.items || [];
  const rows = useMemo(
    () => allSites.filter((s) => !statusFilter || s.siteStatus === statusFilter),
    [allSites, statusFilter],
  );

  const activeCount = allSites.filter((s) => s.siteStatus === "ACTIVE").length;
  const totalInvestigators = allSites.reduce((acc, s) => acc + (s.activeInvestigators || 0), 0);

  const openEdit = (s: ResearchSite) => {
    setEditing(s);
    setForm({
      siteCode: s.siteCode,
      siteName: s.siteName,
      tier: s.tier || "Tier 1",
      qualityScore: s.qualityScore ?? 0.9,
      activeInvestigators: s.activeInvestigators || 1,
      city: s.city || "",
      state: s.state || "",
      country: s.country || "India",
      principalInvestigator: s.principalInvestigator || "",
      contactEmail: s.contactEmail || "",
      siteStatus: s.siteStatus,
    });
    setDialogOpen(true);
  };

  const columns: Column<ResearchSite>[] = [
    {
      key: "siteName",
      header: "Site",
      sortValue: (r) => r.siteName,
      render: (r) => (
        <div className="min-w-44">
          <p className="font-medium">{r.siteCode} · {r.siteName}</p>
          <p className="text-[11px] text-muted-foreground">
            {r.city || "—"}, {r.state || ""} · {r.principalInvestigator || "Unassigned PI"}
          </p>
        </div>
      ),
    },
    { key: "tier", header: "Tier", sortValue: (r) => r.tier || "", render: (r) => <span className="text-xs">{r.tier || "—"}</span> },
    {
      key: "quality",
      header: "Quality score",
      sortValue: (r) => r.qualityScore ?? 0,
      render: (r) => {
        const q = Math.round((r.qualityScore ?? 0) * 100);
        return <ProgressBar value={q} tone={q >= 80 ? "teal" : "warning"} label={`${q}%`} />;
      },
    },
    { key: "inv", header: "Investigators", sortValue: (r) => r.activeInvestigators, render: (r) => <span className="text-xs tabular-nums">{r.activeInvestigators}</span> },
    { key: "status", header: "Status", sortValue: (r) => r.siteStatus, render: (r) => <StatusBadge value={r.siteStatus} /> },
    {
      key: "actions",
      header: "Actions",
      render: (r) =>
        perms.canManageSites || perms.canDeleteSites ? (
          <div className="flex gap-1.5">
            {perms.canManageSites && (
              <>
                <Button variant="outline" size="sm" onClick={() => openEdit(r)}>
                  <Pencil className="size-3.5" /> Edit
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setAssignSite(r)}>
                  <Link2 className="size-3.5" /> Assign
                </Button>
              </>
            )}
            {perms.canDeleteSites && (
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive hover:text-destructive"
                onClick={() => setDeleteTarget(r)}
              >
                <Trash2 className="size-3.5" />
              </Button>
            )}
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">Read only</span>
        ),
    },
  ];

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    saveMutation.mutate();
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="Network"
        title="Research sites"
        subtitle={`${allSites.length} clinical sites registered across the network.`}
        actions={
          perms.canManageSites && (
            <Button
              onClick={() => {
                setEditing(null);
                setForm(EMPTY_SITE);
                setDialogOpen(true);
              }}
            >
              <Plus className="size-4" /> Register site
            </Button>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Registered sites" value={allSites.length} icon={<Building2 className="size-4" />} accent="primary" />
        <KpiCard label="Active sites" value={activeCount} accent="success" />
        <KpiCard label="Pending / Inactive" value={allSites.length - activeCount} accent="warning" />
        <KpiCard label="Active investigators" value={totalInvestigators} accent="teal" />
      </div>

      <Section title="Site quality & investigator distribution" description="Top sites by quality index">
        <BarsChart
          data={allSites.slice(0, 12).map((s) => ({
            site: s.siteCode,
            quality: Math.round((s.qualityScore ?? 0) * 100),
            investigators: s.activeInvestigators,
          }))}
          xKey="site"
          series={[
            { key: "quality", label: "Quality %", color: "var(--color-chart-2)" },
            { key: "investigators", label: "Investigators", color: "var(--color-chart-1)" },
          ]}
        />
      </Section>

      <Section title="Site directory" bodyClassName="p-0">
        <DataTable
          rows={rows}
          columns={columns}
          pageSize={12}
          searchPlaceholder="Search site code, name, city or investigator…"
          searchKeys={(r) => `${r.siteCode} ${r.siteName} ${r.city || ""} ${r.principalInvestigator || ""}`}
          filters={<FilterSelect label="Status" value={statusFilter} onChange={setStatusFilter} options={[...SITE_STATUSES]} />}
        />
      </Section>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing.siteCode}` : "Register research site"}</DialogTitle>
            <DialogDescription>Site profile, quality tier and primary investigator.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Site code</Label>
                <Input required disabled={Boolean(editing)} value={form.siteCode} onChange={(e) => setForm({ ...form, siteCode: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>Status</Label>
                <select value={form.siteStatus} onChange={(e) => setForm({ ...form, siteStatus: e.target.value })} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">
                  {SITE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Site name</Label>
              <Input required value={form.siteName} onChange={(e) => setForm({ ...form, siteName: e.target.value })} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Principal investigator</Label>
                <Input value={form.principalInvestigator} onChange={(e) => setForm({ ...form, principalInvestigator: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>City</Label>
                <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saveMutation.isPending}>Save site</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(assignSite)} onOpenChange={(o) => !o && setAssignSite(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Assign {assignSite?.siteCode} to trial</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Label>Select study</Label>
            <select value={assignTrialId} onChange={(e) => setAssignTrialId(e.target.value)} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">
              <option value="">Choose study…</option>
              {(trialsQ.data?.items || []).map((t) => (
                <option key={t.id} value={t.id}>{t.trialCode} · {t.trialTitle}</option>
              ))}
            </select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignSite(null)}>Cancel</Button>
            <Button disabled={!assignTrialId || assignMutation.isPending} onClick={() => assignMutation.mutate()}>Assign</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete site {deleteTarget?.siteCode}?</DialogTitle>
            <DialogDescription>
              Sites currently assigned to clinical trials cannot be deleted to preserve clinical trial integrity.
            </DialogDescription>
          </DialogHeader>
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
