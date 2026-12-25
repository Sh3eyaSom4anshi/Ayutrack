import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  Bell,
  Building2,
  CalendarCheck,
  ChevronDown,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ClipboardCheck,
  Database,
  FileCheck2,
  FlaskConical,
  HelpCircle,
  History,
  LayoutDashboard,
  Lightbulb,
  LineChart,
  LogOut,
  Menu,
  Network,
  Pill,
  Scale,
  ScrollText,
  Search,
  ServerCog,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  Stethoscope,
  Syringe,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import { ROLE_LABELS } from "@/utils/constants";
import { trialService } from "@/services/trialService";
import { siteService } from "@/services/siteService";
import { participantService } from "@/services/participantService";
import { safetyService } from "@/services/safetyService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StatusBadge } from "./primitives";

interface NavItem {
  label: string;
  to: string;
  icon: typeof LayoutDashboard;
  adminOnly?: boolean;
}

interface NavGroup {
  id: string;
  label: string;
  adminOnly?: boolean;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: "overview",
    label: "Overview",
    items: [{ label: "Overview", to: "/dashboard", icon: LayoutDashboard }],
  },
  {
    id: "clinical",
    label: "Clinical Operations",
    items: [
      { label: "Clinical Trials", to: "/trials", icon: FlaskConical },
      { label: "Research Sites", to: "/sites", icon: Building2 },
      { label: "Participants", to: "/participants", icon: Users },
      { label: "Visits & Scheduling", to: "/visits", icon: CalendarCheck },
    ],
  },
  {
    id: "treatment",
    label: "Treatment Management",
    items: [
      { label: "Investigational Products", to: "/products", icon: Pill },
      { label: "Formulations", to: "/formulations", icon: Sparkles },
      { label: "Treatment Arms", to: "/treatment-arms", icon: Sliders },
      { label: "Medication Exposure", to: "/medication-exposure", icon: Syringe },
    ],
  },
  {
    id: "safety",
    label: "Patient Safety",
    items: [
      { label: "Adverse Events", to: "/safety/adverse-events", icon: AlertTriangle },
      { label: "Serious Adverse Events", to: "/safety/serious-events", icon: AlertOctagon },
      { label: "Safety Assessments", to: "/safety/assessments", icon: Stethoscope },
      { label: "Causality Assessments", to: "/safety/causality", icon: Scale },
    ],
  },
  {
    id: "intelligence",
    label: "Research Intelligence",
    items: [
      { label: "Early Risk Detection", to: "/intelligence/risk-detection", icon: Activity },
      { label: "Understand Risk Factors", to: "/intelligence/risk-factors", icon: Lightbulb },
      { label: "Prediction History", to: "/intelligence/history", icon: History },
      { label: "Trial Scenario Simulator", to: "/intelligence/scenario-simulator", icon: LineChart },
      { label: "Collaborative Research Network", to: "/intelligence/collaborative-network", icon: Network },
    ],
  },
  {
    id: "quality",
    label: "Quality & Compliance",
    items: [
      { label: "Monitoring", to: "/monitoring", icon: ClipboardCheck },
      { label: "Regulatory Documents", to: "/compliance", icon: ScrollText },
      { label: "Data Quality", to: "/data-quality", icon: Database },
      { label: "Audit Trail", to: "/audit", icon: FileCheck2, adminOnly: true },
    ],
  },
  {
    id: "admin",
    label: "Administration",
    adminOnly: true,
    items: [
      { label: "User Management", to: "/administration", icon: Settings, adminOnly: true },
      { label: "Permissions", to: "/administration/permissions", icon: ShieldCheck, adminOnly: true },
      { label: "Service Status", to: "/administration/status", icon: ServerCog, adminOnly: true },
    ],
  },
];

function getInitials(name?: string | null, fallback?: string): string {
  const src = (name || fallback || "AT").trim();
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase();
  }
  return src.slice(0, 2).toUpperCase();
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const perms = usePermissions();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    overview: true,
    clinical: true,
    treatment: true,
    safety: true,
    intelligence: true,
    quality: true,
    admin: true,
  });

  const visibleGroups = useMemo(
    () =>
      NAV_GROUPS.map((g) => ({
        ...g,
        items: g.items.filter((i) => perms.canAccessRoute(i.to)),
      })).filter((g) => g.items.length > 0),
    [perms],
  );

  const routeAllowed = perms.canAccessRoute(pathname);

  // Auto-open the group containing the active route
  useEffect(() => {
    const match = visibleGroups.find((g) =>
      g.items.some((i) => pathname === i.to || pathname.startsWith(`${i.to}/`)),
    );
    if (match && !openGroups[match.id]) {
      setOpenGroups((prev) => ({ ...prev, [match.id]: true }));
    }
    setMobileOpen(false);
  }, [pathname]);

  // Live alerts from safety events (SAEs and open events)
  const { data: alertEvents } = useQuery({
    queryKey: ["shell-safety-alerts"],
    queryFn: ({ signal }) => safetyService.listAdverseEvents({ page: 0, size: 15 }, signal),
    staleTime: 60_000,
    enabled: Boolean(user),
  });

  const smartAlerts = useMemo(() => {
    const events = alertEvents?.items || [];
    return events
      .filter((e) => e.serious || e.eventStatus === "OPEN" || e.reportingStatus === "OVERDUE")
      .slice(0, 6);
  }, [alertEvents]);

  // Live Global Search across Trials, Sites, Participants, Safety Events
  const searchEnabled = searchOpen && query.trim().length >= 2;
  const searchTrials = useQuery({
    queryKey: ["global-search-trials", query],
    queryFn: ({ signal }) => trialService.list({ page: 0, size: 6, search: query.trim() }, signal),
    enabled: searchEnabled,
  });
  const searchSites = useQuery({
    queryKey: ["global-search-sites", query],
    queryFn: ({ signal }) => siteService.list({ page: 0, size: 6, search: query.trim() }, signal),
    enabled: searchEnabled,
  });
  const searchParticipants = useQuery({
    queryKey: ["global-search-participants", query],
    queryFn: ({ signal }) => participantService.list({ page: 0, size: 6, search: query.trim() }, signal),
    enabled: searchEnabled,
  });
  const searchEvents = useQuery({
    queryKey: ["global-search-events", query],
    queryFn: ({ signal }) => safetyService.listAdverseEvents({ page: 0, size: 6, search: query.trim() }, signal),
    enabled: searchEnabled,
  });

  const searchHits = useMemo(() => {
    const hits: { group: string; label: string; sub: string; to: string }[] = [];
    (searchTrials.data?.items || []).forEach((t) =>
      hits.push({
        group: "Trial",
        label: t.trialCode,
        sub: `${t.trialTitle} · ${t.phase}`,
        to: `/trials/${t.id}`,
      }),
    );
    (searchSites.data?.items || []).forEach((s) =>
      hits.push({
        group: "Site",
        label: `${s.siteCode} · ${s.siteName}`,
        sub: `${s.city || "Site"} · PI: ${s.principalInvestigator || "Unassigned"}`,
        to: "/sites",
      }),
    );
    (searchParticipants.data?.items || []).forEach((p) =>
      hits.push({
        group: "Participant",
        label: p.participantCode,
        sub: `${p.trialCode} · ${p.siteCode} · ${p.enrollmentStatus}`,
        to: "/participants",
      }),
    );
    (searchEvents.data?.items || []).forEach((e) =>
      hits.push({
        group: e.serious ? "SAE" : "AE",
        label: `${e.eventCode} · ${e.eventTerm}`,
        sub: `${e.participantCode} · ${e.severity} · ${e.eventStatus}`,
        to: e.serious ? "/safety/serious-events" : "/safety/adverse-events",
      }),
    );
    return hits.slice(0, 14);
  }, [searchTrials.data, searchSites.data, searchParticipants.data, searchEvents.data]);

  const toggleGroup = useCallback((id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const displayRole = ROLE_LABELS[perms.primaryRole] || perms.primaryRole;
  const initials = getInitials(user?.fullName, user?.username);

  const renderNavContent = (isCompact: boolean) => (
    <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-3">
      {visibleGroups.map((group) => {
        if (group.id === "overview") {
          const item = group.items[0]!;
          const active = pathname === item.to;
          return (
            <div key={group.id}>
              <Link
                to={item.to}
                title={item.label}
                className={cn(
                  "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                )}
              >
                {active && (
                  <span className="absolute left-0 top-1/2 h-6 w-0.5 -translate-y-1/2 rounded-full bg-sidebar-primary" />
                )}
                <item.icon className={cn("size-4 shrink-0", active && "text-sidebar-primary")} />
                {!isCompact && <span className="truncate font-medium">{item.label}</span>}
              </Link>
            </div>
          );
        }

        const isOpen = openGroups[group.id] ?? true;
        return (
          <div key={group.id} className="space-y-0.5">
            {!isCompact ? (
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                className="flex w-full items-center justify-between px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-sidebar-foreground/45 hover:text-sidebar-foreground/75"
              >
                <span className="truncate">{group.label}</span>
                {isOpen ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
              </button>
            ) : (
              <div className="mx-2 my-1 border-t border-sidebar-border/60" />
            )}

            {(isCompact || isOpen) && (
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
                  return (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        title={item.label}
                        className={cn(
                          "group relative flex items-center gap-3 rounded-lg px-3 py-1.5 text-[13px] transition-colors",
                          active
                            ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                            : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                        )}
                      >
                        {active && (
                          <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-sidebar-primary" />
                        )}
                        <item.icon className={cn("size-4 shrink-0", active && "text-sidebar-primary")} />
                        {!isCompact && <span className="truncate">{item.label}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col gradient-navy text-sidebar-foreground transition-[width] duration-300 md:flex",
          collapsed ? "w-[74px]" : "w-[264px]",
        )}
      >
        <div className="grid-blueprint flex h-16 items-center gap-3 border-b border-sidebar-border px-4">
          <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-sidebar-primary/20 ring-1 ring-sidebar-primary/40">
            <ShieldAlert className="size-5 text-sidebar-primary" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-semibold tracking-tight text-navy-foreground">
                AyuTrack
              </p>
              <p className="whitespace-nowrap text-[9.5px] uppercase tracking-[0.06em] text-sidebar-foreground/65">
                Clinical Research Intelligence
              </p>
            </div>
          )}
        </div>

        {renderNavContent(collapsed)}

        <div className="border-t border-sidebar-border p-3">
          {!collapsed && (
            <div className="mb-2.5 rounded-lg bg-sidebar-accent/50 p-2.5">
              <p className="text-[11px] font-medium text-sidebar-primary">Research workspace</p>
              <p className="mt-0.5 text-[11px] text-sidebar-foreground/70">{displayRole}</p>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
          >
            {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
            {!collapsed && "Collapse sidebar"}
          </button>
        </div>
      </aside>

      {/* Mobile slide-over sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex h-full w-[264px] flex-col gradient-navy text-sidebar-foreground">
            <div className="grid-blueprint flex h-16 items-center justify-between border-b border-sidebar-border px-4">
              <div className="flex items-center gap-3">
                <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-sidebar-primary/20 ring-1 ring-sidebar-primary/40">
                  <ShieldAlert className="size-5 text-sidebar-primary" />
                </div>
                <div>
                  <p className="font-display text-sm font-semibold text-navy-foreground">AyuTrack</p>
                  <p className="text-[10px] uppercase tracking-[0.14em] text-sidebar-foreground/60">
                    Research Intelligence
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setMobileOpen(false)} className="p-1 text-sidebar-foreground/75">
                <X className="size-4" />
              </button>
            </div>
            {renderNavContent(false)}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass-panel sticky top-0 z-30 flex h-16 items-center gap-3 border-b px-4 md:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Open menu"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="size-5" />
          </Button>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex h-9 flex-1 items-center gap-2 rounded-lg border border-input bg-card/70 px-3 text-sm text-muted-foreground transition-colors hover:border-ring/50 md:max-w-md"
          >
            <Search className="size-4" />
            <span className="truncate">Search studies, participants, sites, safety events…</span>
          </button>

          <div className="ml-auto flex items-center gap-1.5">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
                  <Bell className="size-4" />
                  {smartAlerts.length > 0 && (
                    <span className="absolute right-1.5 top-1.5 grid size-4 place-items-center rounded-full bg-destructive text-[9px] font-semibold text-destructive-foreground">
                      {smartAlerts.length}
                    </span>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-88">
                <DropdownMenuLabel className="flex items-center justify-between">
                  Safety &amp; operational alerts
                  <span className="text-[10px] font-normal text-muted-foreground">Live CTMS</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {smartAlerts.length === 0 ? (
                  <p className="px-3 py-4 text-center text-xs text-muted-foreground">
                    No urgent open safety alerts.
                  </p>
                ) : (
                  smartAlerts.map((e) => (
                    <DropdownMenuItem key={e.id} asChild>
                      <Link
                        to={e.serious ? "/safety/serious-events" : "/safety/adverse-events"}
                        className="flex flex-col items-start gap-1 py-2"
                      >
                        <span className="flex w-full items-center justify-between gap-2">
                          <span className="truncate text-xs font-medium">{e.eventTerm}</span>
                          <StatusBadge
                            value={e.serious ? "SAE" : e.severity}
                            tone={e.serious || e.severity === "SEVERE" ? "danger" : "warning"}
                            dot={false}
                          />
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {e.eventCode} · {e.participantCode} · {e.eventStatus}
                        </span>
                      </Link>
                    </DropdownMenuItem>
                  ))
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <Button variant="ghost" size="icon" aria-label="Help" onClick={() => setHelpOpen(true)}>
              <HelpCircle className="size-4" />
            </Button>

            <div className="mx-1 hidden h-8 w-px bg-border lg:block" />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2.5 rounded-lg px-1.5 py-1 transition-colors hover:bg-accent/60">
                  <span className="grid size-8 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                    {initials}
                  </span>
                  <span className="hidden text-left lg:block">
                    <span className="block text-xs font-semibold leading-tight">
                      {user?.fullName || user?.username}
                    </span>
                    <span className="block text-[10px] leading-tight text-muted-foreground">
                      {displayRole}
                    </span>
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-68">
                <DropdownMenuLabel>
                  <p className="text-sm">{user?.fullName || user?.username}</p>
                  <p className="text-xs font-normal text-muted-foreground">{user?.email}</p>
                  <p className="mt-1 text-[11px] font-normal text-muted-foreground">
                    Role: {displayRole}
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={async () => {
                    await logout();
                    navigate("/login", { replace: true });
                  }}
                >
                  <LogOut className="size-3.5" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 py-6 md:px-6 lg:px-8">
          {!routeAllowed ? (
            <div className="surface-card mx-auto mt-10 max-w-lg p-8 text-center">
              <ShieldAlert className="mx-auto size-8 text-warning" />
              <h1 className="mt-4 text-lg font-semibold">Module not available for this role</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                The <strong>{displayRole}</strong> role does not have access to this workspace view.
              </p>
              <Button className="mt-5" onClick={() => navigate("/dashboard")}>
                Back to overview
              </Button>
            </div>
          ) : (
            <div className="mx-auto max-w-[1600px] space-y-6">{children}</div>
          )}
        </main>
      </div>

      {/* Global search dialog */}
      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="max-w-xl p-0">
          <DialogHeader className="border-b border-border px-4 py-3">
            <DialogTitle className="text-sm">Global search</DialogTitle>
          </DialogHeader>
          <div className="px-4 pb-2 pt-2">
            <Input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search trial code, site code, participant ID or safety term…"
              className="h-10"
            />
          </div>
          <div className="max-h-80 overflow-y-auto px-2 pb-3">
            {query.trim().length < 2 && (
              <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                Enter at least 2 characters to search live CTMS records.
              </p>
            )}
            {query.trim().length >= 2 &&
              (searchTrials.isFetching || searchSites.isFetching || searchParticipants.isFetching || searchEvents.isFetching) && (
                <p className="px-3 py-6 text-center text-xs text-muted-foreground">Searching…</p>
              )}
            {query.trim().length >= 2 &&
              !searchTrials.isFetching &&
              !searchSites.isFetching &&
              !searchParticipants.isFetching &&
              !searchEvents.isFetching &&
              searchHits.length === 0 && (
                <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                  No matching records found.
                </p>
              )}
            {searchHits.map((h, i) => (
              <Link
                key={`${h.group}-${h.label}-${i}`}
                to={h.to}
                onClick={() => {
                  setSearchOpen(false);
                  setQuery("");
                }}
                className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 hover:bg-accent/60"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{h.label}</span>
                  <span className="block truncate text-[11px] text-muted-foreground">{h.sub}</span>
                </span>
                <span className="shrink-0 text-[10px] uppercase tracking-wider text-muted-foreground">
                  {h.group}
                </span>
              </Link>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Help dialog */}
      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>About AyuTrack CTMS</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm text-muted-foreground">
            <p>
              AyuTrack is an Ayurveda clinical trial management and pharmacovigilance platform. Research
              datasets shown in demonstration mode contain synthetic study records only.
            </p>
            <p>
              Early risk assessments and scenario projections provide decision support for expert review
              and do not replace investigator judgment or regulatory determination.
            </p>
            <p className="text-xs">
              Signed in role: <strong className="text-foreground">{displayRole}</strong>
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
