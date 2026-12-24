import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  ChevronRight,
  Eye,
  EyeOff,
  LineChart,
  Loader2,
  LockKeyhole,
  ShieldAlert,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { authService } from "@/services/authService";
import { tokenStorage } from "@/services/apiClient";
import type { DemoProfile, RoleName } from "@/types/ctms";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Disclaimer } from "@/components/trialguard/primitives";

export default function LoginPage() {
  const { isAuthenticated, login, demoLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || "/dashboard";

  const [username, setUsername] = useState(() => tokenStorage.getSavedUsername());
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => tokenStorage.getRememberMe());
  const [activeRole, setActiveRole] = useState<RoleName | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const demoConfigQ = useQuery({
    queryKey: ["auth-demo-config"],
    queryFn: ({ signal }) => authService.getDemoConfig(signal),
    retry: 1,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, from]);

  const handleDemoSelect = async (profile: DemoProfile) => {
    if (submitting) return;
    setActiveRole(profile.role);
    setSubmitting(true);
    setError("");
    try {
      await demoLogin(profile.role);
      navigate(from, { replace: true });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : `Unable to sign in as ${profile.title}.`,
      );
      setActiveRole(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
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

  const demoEnabled = demoConfigQ.data?.demoLoginEnabled === true;
  const demoProfiles = demoConfigQ.data?.profiles || [];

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

      <section className="flex items-center justify-center bg-background px-6 py-10">
        <div className="w-full max-w-md space-y-5">
          {demoConfigQ.isLoading ? (
            <div className="surface-card flex items-center justify-center gap-2.5 p-8 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-teal-foreground" />
              Loading workspace configuration…
            </div>
          ) : demoEnabled ? (
            <>
              <div>
                <h2 className="text-xl font-semibold">Sign in to the demo workspace</h2>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Pick any demo identity below — each role opens a scoped clinical module workspace.
                </p>
              </div>

              {error && (
                <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {error}
                </p>
              )}

              <div className="surface-card divide-y divide-border p-1" role="list" aria-label="Demo role profiles">
                {demoProfiles.map((profile) => {
                  const isBusy = submitting && activeRole === profile.role;
                  return (
                    <button
                      key={profile.role}
                      type="button"
                      disabled={submitting}
                      onClick={() => handleDemoSelect(profile)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors hover:bg-accent/60 disabled:cursor-wait disabled:opacity-75",
                        isBusy && "bg-accent/60",
                      )}
                    >
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                        {profile.initials}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-foreground">{profile.title}</span>
                          <span className="text-[11px] text-muted-foreground">{profile.fullName}</span>
                        </span>
                        <span className="block truncate text-[11px] text-muted-foreground">
                          {profile.email} · {profile.description}
                        </span>
                      </span>
                      {isBusy ? (
                        <Loader2 className="size-4 shrink-0 animate-spin text-primary" />
                      ) : (
                        <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" />
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <div>
                <h2 className="text-xl font-semibold">Sign in to the workspace</h2>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Enter your assigned research credentials to continue.
                </p>
              </div>

              <form className="surface-card space-y-4 p-5" onSubmit={handlePasswordSubmit}>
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
                    placeholder="Enter username"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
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

                <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="size-3.5 rounded border-input accent-primary"
                  />
                  Remember username
                </label>

                {error && (
                  <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                    {error}
                  </p>
                )}

                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? "Entering workspace…" : "Enter workspace"}
                </Button>
              </form>
            </>
          )}

          <Disclaimer>
            Research data shown in this environment is synthetic. Risk indicators and scenario projections
            support expert review and do not constitute clinical diagnosis or regulatory decisions.
          </Disclaimer>
        </div>
      </section>
    </div>
  );
}
