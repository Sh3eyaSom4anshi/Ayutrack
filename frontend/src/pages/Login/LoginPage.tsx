import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  Eye,
  EyeOff,
  LineChart,
  LockKeyhole,
  ShieldAlert,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { tokenStorage } from "@/services/apiClient";
import type { RoleName } from "@/types/ctms";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Disclaimer } from "@/components/trialguard/primitives";

type LoginRoleOption = {
  role: Exclude<RoleName, "VIEWER">;
  initials: string;
  label: string;
  suggestedUsername: string;
  summary: string;
};

const LOGIN_ROLE_OPTIONS: LoginRoleOption[] = [
  {
    role: "ADMIN",
    initials: "AD",
    label: "Administrator",
    suggestedUsername: "admin",
    summary: "Full platform access across clinical operations, audit trail and administration.",
  },
  {
    role: "INVESTIGATOR",
    initials: "PI",
    label: "Principal Investigator",
    suggestedUsername: "investigator",
    summary: "Assigned trials, participant safety, adverse events, causality review and risk detection.",
  },
  {
    role: "RESEARCH_COORDINATOR",
    initials: "RC",
    label: "Research Coordinator",
    suggestedUsername: "coordinator",
    summary: "Trials, research sites, participants, visit scheduling, data quality and monitoring.",
  },
];

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || "/dashboard";

  const [username, setUsername] = useState(() => tokenStorage.getSavedUsername() || "admin");
  const [selectedRole, setSelectedRole] = useState<Exclude<RoleName, "VIEWER">>("ADMIN");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => tokenStorage.getRememberMe());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, from]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = username.trim();
    if (!trimmed || !password) {
      setError("Enter your username and password.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      await login(trimmed, password, rememberMe);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed. Check your credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="gradient-navy grid-blueprint relative flex flex-col justify-between p-8 text-navy-foreground lg:p-12">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-sidebar-primary/20 ring-1 ring-sidebar-primary/40">
            <ShieldAlert className="size-5 text-sidebar-primary" />
          </div>
          <div>
            <p className="font-display text-base font-semibold">AyuTrack</p>
            <p className="text-[11px] uppercase tracking-[0.16em] text-navy-foreground/60">
              Clinical Research Intelligence
            </p>
          </div>
        </div>

        <div className="max-w-xl py-10">
          <h1 className="font-display text-3xl font-semibold leading-tight md:text-4xl">
            From fragmented clinical-trial data to real-time research intelligence.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-navy-foreground/75">
            Unified clinical trial management, investigational formulation tracking and pharmacovigilance
            oversight across studies, sites, participants, safety events and regulatory milestones.
          </p>
          <ul className="mt-8 grid gap-3 text-sm text-navy-foreground/80 sm:grid-cols-2">
            {[
              [Activity, "Early risk detection across trials and participants"],
              [LineChart, "Enrollment, formulation and safety analytics"],
              [ShieldAlert, "Expedited SAE deadlines & causality review"],
              [LockKeyhole, "Role-scoped access with immutable audit trail"],
            ].map(([Icon, text]) => {
              const I = Icon as typeof Activity;
              return (
                <li key={text as string} className="flex items-start gap-2.5">
                  <I className="mt-0.5 size-4 shrink-0 text-sidebar-primary" />
                  <span>{text as string}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <p className="text-[11px] text-navy-foreground/55">
          AyuTrack Clinical Trial Management System · synthetic demonstration data
        </p>
      </section>

      <section className="flex items-center justify-center bg-background px-6 py-12">
        <div className="w-full max-w-md space-y-6">
          <div>
            <h2 className="text-xl font-semibold">Sign in to the workspace</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Select your role below and enter your credentials — each role sees a scoped workspace.
            </p>
          </div>

          <form className="surface-card space-y-4 p-5" onSubmit={handleSubmit}>
            <div className="space-y-1.5">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                autoComplete="username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setError("");
                }}
                placeholder="admin"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  ref={passwordInputRef}
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  placeholder="Enter assigned password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex cursor-pointer items-center gap-2 text-muted-foreground">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="size-3.5 rounded border-input accent-primary"
                />
                Remember username
              </label>
            </div>

            {error && (
              <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {error}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Entering workspace…" : "Enter workspace"}
            </Button>
          </form>

          <div className="surface-card divide-y divide-border p-1">
            {LOGIN_ROLE_OPTIONS.map((item) => {
              const selected = selectedRole === item.role;
              return (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => {
                    setSelectedRole(item.role);
                    setUsername(item.suggestedUsername);
                    setError("");
                    passwordInputRef.current?.focus();
                  }}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-left transition-colors hover:bg-accent/60",
                    selected && "bg-accent/60",
                  )}
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                    {item.initials}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{item.label}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {item.suggestedUsername} · {item.summary}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <Disclaimer>
            Research data shown in this environment is synthetic. Risk indicators and scenario projections
            support expert review and do not constitute clinical diagnosis or regulatory decisions.
          </Disclaimer>
        </div>
      </section>
    </div>
  );
}
