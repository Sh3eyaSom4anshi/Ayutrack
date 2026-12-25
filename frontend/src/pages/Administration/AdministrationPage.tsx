import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, ServerCog, ShieldCheck, Users } from "lucide-react";
import { toast } from "sonner";
import { adminService } from "@/services/adminService";
import { aiService } from "@/services/aiService";
import { usePermissions } from "@/hooks/usePermissions";
import { ASSIGNABLE_ROLES, ROLE_LABELS } from "@/utils/constants";
import { formatDateTime } from "@/utils/format";
import type { AdminUserRecord, RoleName } from "@/types/ctms";
import { AppShell } from "@/components/trialguard/AppShell";
import {
  EmptyState,
  KpiCard,
  PageHeader,
  Section,
  StatusBadge,
} from "@/components/trialguard/primitives";
import { DataTable, type Column } from "@/components/trialguard/data-table";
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

type AdminView = "users" | "permissions" | "status";

const PERMISSION_ROWS = [
  { module: "Clinical Trials & Sites", ADMIN: "Full", INVESTIGATOR: "View", RESEARCH_COORDINATOR: "Write", CLINICAL_MONITOR: "View", PHARMACOVIGILANCE: "View", ETHICS_COMMITTEE: "View", REGULATOR: "View" },
  { module: "Participants & Visits", ADMIN: "Full", INVESTIGATOR: "Write", RESEARCH_COORDINATOR: "Write", CLINICAL_MONITOR: "View", PHARMACOVIGILANCE: "View", ETHICS_COMMITTEE: "View", REGULATOR: "View" },
  { module: "Products & Arms", ADMIN: "Full", INVESTIGATOR: "View", RESEARCH_COORDINATOR: "Write", CLINICAL_MONITOR: "—", PHARMACOVIGILANCE: "View", ETHICS_COMMITTEE: "—", REGULATOR: "—" },
  { module: "Adverse & Serious Events", ADMIN: "Full", INVESTIGATOR: "Write", RESEARCH_COORDINATOR: "Write", CLINICAL_MONITOR: "—", PHARMACOVIGILANCE: "Write", ETHICS_COMMITTEE: "View", REGULATOR: "View" },
  { module: "Causality (Append-only)", ADMIN: "Append", INVESTIGATOR: "Append", RESEARCH_COORDINATOR: "—", CLINICAL_MONITOR: "—", PHARMACOVIGILANCE: "Append", ETHICS_COMMITTEE: "—", REGULATOR: "—" },
  { module: "Monitoring & Compliance", ADMIN: "Full", INVESTIGATOR: "—", RESEARCH_COORDINATOR: "View", CLINICAL_MONITOR: "View", PHARMACOVIGILANCE: "—", ETHICS_COMMITTEE: "View", REGULATOR: "View" },
  { module: "Audit Trail", ADMIN: "Full", INVESTIGATOR: "—", RESEARCH_COORDINATOR: "—", CLINICAL_MONITOR: "—", PHARMACOVIGILANCE: "—", ETHICS_COMMITTEE: "—", REGULATOR: "View" },
  { module: "User Administration", ADMIN: "Full", INVESTIGATOR: "—", RESEARCH_COORDINATOR: "—", CLINICAL_MONITOR: "—", PHARMACOVIGILANCE: "—", ETHICS_COMMITTEE: "—", REGULATOR: "—" },
];

export default function AdministrationPage({ view = "users" }: { view?: AdminView }) {
  const perms = usePermissions();
  const qc = useQueryClient();
  const [userOpen, setUserOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUserRecord | null>(null);
  const [form, setForm] = useState({
    username: "",
    fullName: "",
    email: "",
    password: "",
    role: "INVESTIGATOR" as RoleName,
  });

  const usersQ = useQuery({
    queryKey: ["admin-users"],
    queryFn: ({ signal }) => adminService.listUsers({ page: 0, size: 500 }, signal),
    enabled: perms.canManageUsers,
  });

  const backendHealthQ = useQuery({
    queryKey: ["sys-backend-health"],
    queryFn: ({ signal }) => adminService.getBackendHealth(signal),
    enabled: perms.canManageUsers,
  });

  const aiHealthQ = useQuery({
    queryKey: ["sys-ai-health"],
    queryFn: ({ signal }) => aiService.health(signal),
    enabled: perms.canManageUsers,
  });

  const aiReadinessQ = useQuery({
    queryKey: ["sys-ai-readiness"],
    queryFn: ({ signal }) => aiService.readiness(signal),
    enabled: perms.canManageUsers && view === "status",
  });

  const saveUserMutation = useMutation({
    mutationFn: () => {
      if (editingUser) {
        return adminService.updateUser(editingUser.id, {
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          roles: [form.role],
        });
      }
      return adminService.createUser({
        username: form.username.trim(),
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        roles: [form.role],
      });
    },
    onSuccess: () => {
      toast.success(editingUser ? "User account updated" : "User account created");
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      setUserOpen(false);
      setEditingUser(null);
      setForm({ username: "", fullName: "", email: "", password: "", role: "INVESTIGATOR" });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to save user"),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: (u: AdminUserRecord) =>
      adminService.updateUserStatus(u.id, {
        status: u.enabled ? "INACTIVE" : "ACTIVE",
        enabled: !u.enabled,
      }),
    onSuccess: () => {
      toast.success("User status updated");
      qc.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Failed to update status"),
  });

  if (!perms.canManageUsers) {
    return (
      <AppShell>
        <EmptyState
          title="Administrator access required"
          description="User, role and service controls are restricted to Administrator accounts."
        />
      </AppShell>
    );
  }

  const users = usersQ.data?.items || [];

  const userCols: Column<AdminUserRecord>[] = [
    {
      key: "name",
      header: "User",
      sortValue: (r) => r.fullName,
      render: (r) => (
        <div>
          <p className="font-medium">{r.fullName}</p>
          <p className="text-[11px] text-muted-foreground">{r.username} · {r.email}</p>
        </div>
      ),
    },
    {
      key: "roles",
      header: "Assigned roles",
      render: (r) => <span className="text-xs">{r.roles.map((role) => ROLE_LABELS[role] || role).join(", ")}</span>,
    },
    { key: "login", header: "Last login", render: (r) => <span className="text-xs">{formatDateTime(r.lastLoginAt)}</span> },
    { key: "status", header: "Status", sortValue: (r) => r.status, render: (r) => <StatusBadge value={r.status} dot={false} /> },
    {
      key: "actions",
      header: "Actions",
      render: (r) => (
        <div className="flex gap-1.5">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setEditingUser(r);
              setForm({
                username: r.username,
                fullName: r.fullName,
                email: r.email,
                password: "",
                role: r.roles[0] || "INVESTIGATOR",
              });
              setUserOpen(true);
            }}
          >
            <Pencil className="size-3.5" /> Edit
          </Button>
          <Button size="sm" variant="outline" onClick={() => toggleStatusMutation.mutate(r)}>
            {r.enabled ? "Disable" : "Enable"}
          </Button>
        </div>
      ),
    },
  ];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    saveUserMutation.mutate();
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="Administration"
        title={view === "permissions" ? "Permissions" : view === "status" ? "Service status" : "User management"}
        subtitle="Manage research accounts, clinical role boundaries and backend service availability."
        actions={
          view === "users" && (
            <Button
              onClick={() => {
                setEditingUser(null);
                setForm({ username: "", fullName: "", email: "", password: "", role: "INVESTIGATOR" });
                setUserOpen(true);
              }}
            >
              <Plus className="size-4" /> Create user
            </Button>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Registered accounts" value={usersQ.data?.totalElements ?? users.length} icon={<Users className="size-4" />} accent="primary" />
        <KpiCard label="Supported login roles" value={ASSIGNABLE_ROLES.length} icon={<ShieldCheck className="size-4" />} accent="teal" />
        <KpiCard label="CTMS backend" value={backendHealthQ.data?.status === "UP" ? "UP" : "Checking"} icon={<ServerCog className="size-4" />} accent="success" />
        <KpiCard label="Risk engine" value={aiHealthQ.data?.status === "UP" || aiHealthQ.data?.status === "ok" || aiHealthQ.data?.status === "healthy" ? "Ready" : aiHealthQ.isError ? "Unavailable" : "Checking"} accent="teal" />
      </div>

      {view === "users" && (
        <Section title="Platform users" bodyClassName="p-0">
          <DataTable
            rows={users}
            columns={userCols}
            pageSize={10}
            searchPlaceholder="Search name, username, email or role…"
            searchKeys={(r) => `${r.fullName} ${r.username} ${r.email} ${r.roles.join(" ")}`}
          />
        </Section>
      )}

      {view === "permissions" && (
        <Section title="Role-based permission matrix" description="Enforced by Spring Boot authorization checks">
          <div className="grid gap-3 pb-5 md:grid-cols-3">
            {ASSIGNABLE_ROLES.map((r) => (
              <div key={r} className="rounded-lg border border-border p-4">
                <p className="text-sm font-semibold">{ROLE_LABELS[r]}</p>
                <p className="mt-1 text-xs text-muted-foreground">{r}</p>
              </div>
            ))}
          </div>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-secondary/60 text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Module / Action</th>
                  {ASSIGNABLE_ROLES.map((r) => (
                    <th key={r} className="px-3 py-2.5 font-semibold">{ROLE_LABELS[r]}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {PERMISSION_ROWS.map((row) => (
                  <tr key={row.module}>
                    <td className="px-3 py-2.5 text-xs font-medium">{row.module}</td>
                    {ASSIGNABLE_ROLES.map((r) => (
                      <td key={r} className="px-3 py-2.5 text-xs">{row[r as keyof typeof row]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      {view === "status" && (
        <Section title="Connected backend & analytics services" description="Runtime health checks without exposing credentials">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-border p-4 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">CTMS Backend Service</span>
                <StatusBadge value={backendHealthQ.data?.status === "UP" ? "Active" : "Checking"} dot={false} />
              </div>
              <p className="text-muted-foreground">Spring Boot REST API · Role-based access & MySQL persistence</p>
            </div>
            <div className="rounded-xl border border-border p-4 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Risk Intelligence Service</span>
                <StatusBadge value={aiReadinessQ.data?.ready ? "Ready" : "Checking"} dot={false} />
              </div>
              <p className="text-muted-foreground">
                Loaded modules: {aiReadinessQ.data?.models_loaded ?? "—"} / {aiReadinessQ.data?.models_total ?? "—"} · Scenario engine{" "}
                {aiReadinessQ.data?.digital_twin_ready ? "ready" : "pending"}
              </p>
            </div>
          </div>
        </Section>
      )}

      <Dialog open={userOpen} onOpenChange={(o) => { setUserOpen(o); if (!o) setEditingUser(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editingUser ? `Edit ${editingUser.username}` : "Create user account"}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1"><Label>Username</Label><Input required disabled={Boolean(editingUser)} value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /></div>
              <div className="space-y-1"><Label>Full name</Label><Input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
            </div>
            <div className="space-y-1"><Label>Email</Label><Input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              {!editingUser && (
                <div className="space-y-1"><Label>Password</Label><Input type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
              )}
              <div className="space-y-1">
                <Label>Role</Label>
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as RoleName })} className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm">
                  {ASSIGNABLE_ROLES.map((r) => (
                    <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                  ))}
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setUserOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saveUserMutation.isPending}>{editingUser ? "Save changes" : "Create user"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
