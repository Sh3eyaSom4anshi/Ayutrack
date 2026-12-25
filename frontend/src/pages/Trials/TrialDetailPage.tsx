import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { trialService } from "@/services/trialService";
import { productService } from "@/services/productService";
import { safetyService } from "@/services/safetyService";
import { usePermissions } from "@/hooks/usePermissions";
import { formatDate, formatPercent } from "@/utils/format";
import type { TreatmentArm } from "@/types/ctms";
import { AppShell } from "@/components/trialguard/AppShell";
import {
  EmptyState,
  KpiCard,
  PageHeader,
  ProgressBar,
  Section,
  StatusBadge,
} from "@/components/trialguard/primitives";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

export default function TrialDetailPage() {
  const { trialId = "" } = useParams();
  const perms = usePermissions();
  const qc = useQueryClient();
  const [armDialogOpen, setArmDialogOpen] = useState(false);
  const [editingArm, setEditingArm] = useState<TreatmentArm | null>(null);
  const [armForm, setArmForm] = useState({
    armCode: "",
    armName: "",
    interventionType: "Ayurvedic Formulation",
    productId: "",
    plannedDose: "",
    doseUnit: "mg",
    administrationRoute: "Oral",
    frequency: "Twice daily",
    plannedDurationDays: 90,
    controlOrComparator: false,
  });

  const trialQ = useQuery({
    queryKey: ["trial-detail", trialId],
    queryFn: ({ signal }) => trialService.get(trialId, signal),
    enabled: Boolean(trialId),
  });
  const sitesQ = useQuery({
    queryKey: ["trial-sites", trialId],
    queryFn: ({ signal }) => trialService.listSites(trialId, signal),
    enabled: Boolean(trialId),
  });
  const armsQ = useQuery({
    queryKey: ["trial-arms", trialId],
    queryFn: ({ signal }) => trialService.listTreatmentArms(trialId, signal),
    enabled: Boolean(trialId),
  });
  const participantsQ = useQuery({
    queryKey: ["trial-participants", trialId],
    queryFn: ({ signal }) => trialService.listParticipants(trialId, { page: 0, size: 100 }, signal),
    enabled: Boolean(trialId),
  });
  const productsQ = useQuery({
    queryKey: ["products-ref"],
    queryFn: ({ signal }) => productService.list({ page: 0, size: 100 }, signal),
    enabled: armDialogOpen,
  });
  const eventsQ = useQuery({
    queryKey: ["trial-events", trialId],
    queryFn: ({ signal }) => safetyService.listAdverseEvents({ trialId, page: 0, size: 50 }, signal),
    enabled: Boolean(trialId),
  });

  const saveArmMutation = useMutation({
    mutationFn: () => {
      const payload = {
        armCode: armForm.armCode.trim(),
        armName: armForm.armName.trim(),
        interventionType: armForm.interventionType,
        productId: Number(armForm.productId),
        plannedDose: armForm.plannedDose ? Number(armForm.plannedDose) : null,
        doseUnit: armForm.doseUnit || null,
        administrationRoute: armForm.administrationRoute || null,
        frequency: armForm.frequency || null,
        plannedDurationDays: Number(armForm.plannedDurationDays) || null,
        controlOrComparator: armForm.controlOrComparator,
      };
      return editingArm
        ? trialService.updateTreatmentArm(trialId, editingArm.id, payload)
        : trialService.createTreatmentArm(trialId, payload);
    },
    onSuccess: () => {
      toast.success(editingArm ? "Treatment arm updated" : "Treatment arm added");
      qc.invalidateQueries({ queryKey: ["trial-arms", trialId] });
      qc.invalidateQueries({ queryKey: ["treatment-arms"] });
      setArmDialogOpen(false);
      setEditingArm(null);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to save treatment arm"),
  });

  const deleteArmMutation = useMutation({
    mutationFn: (armId: number) => trialService.deleteTreatmentArm(trialId, armId),
    onSuccess: () => {
      toast.success("Treatment arm removed");
      qc.invalidateQueries({ queryKey: ["trial-arms", trialId] });
      qc.invalidateQueries({ queryKey: ["treatment-arms"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to delete treatment arm"),
  });

  if (trialQ.isLoading) {
    return (
      <AppShell>
        <p className="text-sm text-muted-foreground">Loading trial profile…</p>
      </AppShell>
    );
  }

  const trial = trialQ.data;
  if (!trial) {
    return (
      <AppShell>
        <EmptyState title="Trial not found" description="Unable to load the selected study." />
      </AppShell>
    );
  }

  const pct =
    trial.plannedParticipants > 0
      ? Math.round((trial.enrolledParticipants / trial.plannedParticipants) * 100)
      : 0;
  const sites = sitesQ.data || [];
  const arms = armsQ.data || [];
  const participants = participantsQ.data?.items || [];
  const events = eventsQ.data?.items || [];

  const submitArm = (e: FormEvent) => {
    e.preventDefault();
    saveArmMutation.mutate();
  };

  const openEditArm = (arm: TreatmentArm) => {
    setEditingArm(arm);
    setArmForm({
      armCode: arm.armCode,
      armName: arm.armName,
      interventionType: arm.interventionType || "Ayurvedic Formulation",
      productId: String(arm.productId),
      plannedDose: arm.plannedDose != null ? String(arm.plannedDose) : "",
      doseUnit: arm.doseUnit || "mg",
      administrationRoute: arm.administrationRoute || "Oral",
      frequency: arm.frequency || "Twice daily",
      plannedDurationDays: arm.plannedDurationDays ?? 90,
      controlOrComparator: arm.controlOrComparator,
    });
    setArmDialogOpen(true);
  };

  return (
    <AppShell>
      <Link
        to="/trials"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" /> Back to trials
      </Link>

      <PageHeader
        eyebrow={`${trial.trialCode} · ${trial.phase} · ${trial.therapeuticArea || "Ayurveda CTMS"}`}
        title={trial.trialTitle}
        subtitle={`Protocol ${trial.protocolNumber} · Sponsor ${trial.sponsor} · Start ${formatDate(trial.startDate)}`}
        actions={<StatusBadge value={trial.status} />}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Recruitment"
          value={`${pct}%`}
          status={`${trial.enrolledParticipants} of ${trial.plannedParticipants}`}
          accent="teal"
        />
        <KpiCard
          label="Activated sites"
          value={sites.length || trial.numberOfSites}
          status={`Mean delay ${trial.meanSiteActivationDelay}d`}
          accent="primary"
        />
        <KpiCard
          label="Visit completion"
          value={formatPercent(trial.visitCompletionRate * 100)}
          status={`${trial.overdueVisits} overdue visits`}
          accent="warning"
        />
        <KpiCard
          label="Safety events"
          value={events.length}
          status={`${events.filter((e) => e.serious).length} serious events`}
          accent="danger"
        />
      </div>

      <Section title="Study operations & protocol assignments" bodyClassName="p-0">
        <Tabs defaultValue="sites">
          <TabsList className="mx-4 mt-4">
            <TabsTrigger value="sites">Assigned sites ({sites.length})</TabsTrigger>
            <TabsTrigger value="arms">Treatment arms ({arms.length})</TabsTrigger>
            <TabsTrigger value="participants">Participants ({participants.length})</TabsTrigger>
            <TabsTrigger value="safety">Safety events ({events.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="sites" className="p-5">
            {sites.length === 0 ? (
              <EmptyState title="No sites assigned" description="Assign a research site from the Sites module." />
            ) : (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {sites.map((s) => {
                  const sPct =
                    s.plannedParticipants > 0
                      ? Math.round((s.enrolledParticipants / s.plannedParticipants) * 100)
                      : 0;
                  return (
                    <div key={s.id} className="rounded-xl border border-border p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold">{s.siteCode}</p>
                        <StatusBadge value={s.siteStatus} dot={false} />
                      </div>
                      <p className="mt-1 truncate text-xs text-muted-foreground">{s.siteName}</p>
                      <div className="mt-3">
                        <ProgressBar
                          value={sPct}
                          tone="teal"
                          label={`${s.enrolledParticipants}/${s.plannedParticipants} participants`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="arms" className="space-y-4 p-5">
            <div className="flex justify-end">
              {perms.canManageProducts && (
                <Button
                  size="sm"
                  onClick={() => {
                    setEditingArm(null);
                    setArmForm({
                      armCode: "",
                      armName: "",
                      interventionType: "Ayurvedic Formulation",
                      productId: "",
                      plannedDose: "",
                      doseUnit: "mg",
                      administrationRoute: "Oral",
                      frequency: "Twice daily",
                      plannedDurationDays: 90,
                      controlOrComparator: false,
                    });
                    setArmDialogOpen(true);
                  }}
                >
                  <Plus className="size-4" /> Add treatment arm
                </Button>
              )}
            </div>
            {arms.length === 0 ? (
              <EmptyState title="No treatment arms configured" description="Add study arms to link investigational products." />
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {arms.map((arm) => (
                  <div key={arm.id} className="rounded-xl border border-border p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold">{arm.armName}</p>
                      <div className="flex items-center gap-1.5">
                        <StatusBadge
                          value={arm.controlOrComparator ? "Comparator / Control" : "Investigational"}
                          tone={arm.controlOrComparator ? "neutral" : "teal"}
                          dot={false}
                        />
                        {perms.canManageProducts && (
                          <>
                            <Button size="sm" variant="ghost" onClick={() => openEditArm(arm)}>
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive"
                              onClick={() => deleteArmMutation.mutate(arm.id)}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {arm.armCode} · {arm.productName} ({arm.productCode})
                    </p>
                    <p className="mt-2 text-xs">
                      Dose: {arm.plannedDose ?? "Not specified"} {arm.doseUnit || ""} · Route:{" "}
                      {arm.administrationRoute || "—"} · {arm.frequency || "—"}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="participants" className="p-5">
            {participants.length === 0 ? (
              <EmptyState title="No participants enrolled in this study yet" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-secondary/60 text-[11px] uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2">Participant</th>
                      <th className="px-3 py-2">Site</th>
                      <th className="px-3 py-2">Age / Sex</th>
                      <th className="px-3 py-2">Enrolled</th>
                      <th className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {participants.map((p) => (
                      <tr key={p.id}>
                        <td className="px-3 py-2 font-medium">{p.participantCode}</td>
                        <td className="px-3 py-2 text-xs">{p.siteCode}</td>
                        <td className="px-3 py-2 text-xs">{p.age} · {p.sex || "—"}</td>
                        <td className="px-3 py-2 text-xs">{formatDate(p.enrollmentDate)}</td>
                        <td className="px-3 py-2"><StatusBadge value={p.enrollmentStatus} dot={false} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>

          <TabsContent value="safety" className="p-5">
            {events.length === 0 ? (
              <EmptyState title="No adverse events recorded for this study" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-secondary/60 text-[11px] uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2">Event</th>
                      <th className="px-3 py-2">Participant</th>
                      <th className="px-3 py-2">Term</th>
                      <th className="px-3 py-2">Severity</th>
                      <th className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {events.map((e) => (
                      <tr key={e.id}>
                        <td className="px-3 py-2 font-medium">{e.eventCode}</td>
                        <td className="px-3 py-2 text-xs">{e.participantCode}</td>
                        <td className="px-3 py-2 text-xs">{e.eventTerm}</td>
                        <td className="px-3 py-2"><StatusBadge value={e.severity} dot={false} /></td>
                        <td className="px-3 py-2"><StatusBadge value={e.eventStatus} dot={false} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </Section>

      <Dialog open={armDialogOpen} onOpenChange={setArmDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingArm ? `Edit ${editingArm.armCode}` : "Add treatment arm"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submitArm} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Arm code</Label>
                <Input required disabled={Boolean(editingArm)} value={armForm.armCode} onChange={(e) => setArmForm({ ...armForm, armCode: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>Arm name</Label>
                <Input required value={armForm.armName} onChange={(e) => setArmForm({ ...armForm, armName: e.target.value })} />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Investigational product</Label>
              <select
                required
                value={armForm.productId}
                onChange={(e) => setArmForm({ ...armForm, productId: e.target.value })}
                className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm"
              >
                <option value="">Select product…</option>
                {(productsQ.data?.items || []).map((p) => (
                  <option key={p.id} value={p.id}>{p.productCode} · {p.productName}</option>
                ))}
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label>Dose</Label>
                <Input type="number" step="any" value={armForm.plannedDose} onChange={(e) => setArmForm({ ...armForm, plannedDose: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>Unit</Label>
                <Input value={armForm.doseUnit} onChange={(e) => setArmForm({ ...armForm, doseUnit: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>Duration (d)</Label>
                <Input type="number" value={armForm.plannedDurationDays} onChange={(e) => setArmForm({ ...armForm, plannedDurationDays: Number(e.target.value) })} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setArmDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saveArmMutation.isPending}>
                {saveArmMutation.isPending ? "Saving…" : editingArm ? "Save changes" : "Add arm"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
