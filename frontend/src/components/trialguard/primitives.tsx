import { type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Severity = "critical" | "high" | "medium" | "low";

/* ------------------------------------------------------------ status badge */

type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "teal";

const TONE_CLASS: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground border-border",
  success: "bg-success/10 text-success border-success/25",
  warning: "bg-warning/15 text-warning-foreground border-warning/35",
  danger: "bg-destructive/10 text-destructive border-destructive/25",
  info: "bg-info/10 text-info border-info/25",
  teal: "bg-teal/12 text-teal-foreground border-teal/30",
};

const KEYWORD_TONE: Record<string, Tone> = {
  // TrialGuard + AyuTrack Spring Boot statuses
  Recruiting: "info",
  RECRUITING: "info",
  Ongoing: "teal",
  ONGOING: "teal",
  Delayed: "danger",
  ON_HOLD: "warning",
  TERMINATED: "danger",
  Completed: "success",
  COMPLETED: "success",
  "Closed-out": "neutral",
  CLOSED: "neutral",
  Active: "success",
  ACTIVE: "success",
  PLANNED: "info",
  PENDING_ACTIVATION: "warning",
  INACTIVE: "neutral",
  Scheduled: "info",
  SCHEDULED: "info",
  Missed: "danger",
  MISSED: "danger",
  "Out of window": "warning",
  Overdue: "danger",
  OVERDUE: "danger",
  CANCELLED: "neutral",
  "In progress": "info",
  "Up to date": "success",
  "Due soon": "warning",
  Withdrawn: "warning",
  WITHDRAWN: "warning",
  Screening: "neutral",
  SCREENED: "neutral",
  ENROLLED: "teal",
  SCREEN_FAILED: "danger",
  DISCONTINUED: "neutral",
  INTERRUPTED: "warning",
  UNEXPOSED: "neutral",
  LOCKED: "danger",
  // risk / severity
  Low: "success",
  LOW: "success",
  Medium: "warning",
  MEDIUM: "warning",
  High: "danger",
  HIGH: "danger",
  Mild: "success",
  MILD: "success",
  Moderate: "warning",
  MODERATE: "warning",
  Severe: "danger",
  SEVERE: "danger",
  "Life-threatening": "danger",
  Critical: "danger",
  Major: "warning",
  Minor: "neutral",
  Weak: "info",
  Strong: "danger",
  Optimal: "success",
  Watchlist: "warning",
  // compliance / causality
  COMPLIANT: "success",
  "DUE SOON": "warning",
  "UNDER REVIEW": "info",
  UNDER_REVIEW: "info",
  Approved: "success",
  Pending: "warning",
  OPEN: "warning",
  RESOLVED: "success",
  SUCCESS: "success",
  FAILED: "danger",
  SAE: "danger",
  AE: "info",
  Related: "danger",
  Certain: "danger",
  Probable: "warning",
  "Possibly related": "warning",
  Possible: "warning",
  "Unlikely related": "info",
  Unrelated: "success",
  Unassessable: "neutral",
  "Not yet assessed": "neutral",
};

export function StatusBadge({
  value,
  tone,
  className,
  dot = true,
}: {
  value: string;
  tone?: Tone;
  className?: string;
  dot?: boolean;
}) {
  const resolved = tone ?? KEYWORD_TONE[value] ?? "neutral";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium",
        TONE_CLASS[resolved],
        className,
      )}
    >
      {dot && <span className="size-1.5 rounded-full bg-current opacity-70" />}
      {value}
    </span>
  );
}

export const severityTone: Record<Severity, Tone> = {
  critical: "danger",
  high: "danger",
  medium: "warning",
  low: "info",
};

/* ------------------------------------------------------------- page header */

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
      <div>
        {eyebrow && (
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-teal-foreground/70">
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl font-semibold text-foreground md:text-[1.75rem]">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-3xl text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* --------------------------------------------------------------- kpi card */

export function KpiCard({
  label,
  value,
  unit,
  trend,
  trendTone = "neutral",
  status,
  icon,
  onClick,
  accent,
}: {
  label: string;
  value: string | number;
  unit?: string;
  trend?: string;
  trendTone?: "up" | "down" | "neutral";
  status?: string;
  icon?: ReactNode;
  onClick?: () => void;
  accent?: "primary" | "teal" | "warning" | "danger" | "success";
}) {
  const accentClass = {
    primary: "from-primary/12",
    teal: "from-teal/16",
    warning: "from-warning/18",
    danger: "from-destructive/14",
    success: "from-success/16",
  }[accent ?? "primary"];

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "surface-card group relative overflow-hidden p-4 text-left transition-all duration-200",
        "hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
      )}
    >
      <div
        className={cn(
          "pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-gradient-to-br to-transparent opacity-70",
          accentClass,
        )}
      />
      <div className="relative flex items-start justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
        {icon && <span className="text-muted-foreground transition-colors group-hover:text-teal-foreground">{icon}</span>}
      </div>
      <div className="relative mt-3 flex items-baseline gap-1">
        <span className="text-numeric text-3xl font-semibold text-foreground">{value}</span>
        {unit && <span className="text-sm font-medium text-muted-foreground">{unit}</span>}
      </div>
      <div className="relative mt-2.5 flex items-center gap-2 text-xs">
        {trend && (
          <span
            className={cn(
              "font-medium",
              trendTone === "up" && "text-success",
              trendTone === "down" && "text-destructive",
              trendTone === "neutral" && "text-muted-foreground",
            )}
          >
            {trend}
          </span>
        )}
        {status && <span className="truncate text-muted-foreground">{status}</span>}
      </div>
    </button>
  );
}

/* ----------------------------------------------------------------- section */

export function Section({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("surface-card overflow-hidden", className)}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">{title}</h2>
          {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

/* ------------------------------------------------------------- meter / bar */

export function ProgressBar({
  value,
  tone = "primary",
  label,
}: {
  value: number;
  tone?: "primary" | "teal" | "warning" | "danger" | "success";
  label?: string;
}) {
  const bar = {
    primary: "bg-primary",
    teal: "bg-teal",
    warning: "bg-warning",
    danger: "bg-destructive",
    success: "bg-success",
  }[tone];
  return (
    <div className="min-w-24">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full transition-all duration-500", bar)}
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
      {label && <p className="mt-1 text-[11px] tabular-nums text-muted-foreground">{label}</p>}
    </div>
  );
}

export function RiskPill({ score, band }: { score: number; band: string }) {
  const tone = band === "High" ? "danger" : band === "Medium" ? "warning" : "success";
  return (
    <span className="inline-flex items-center gap-2">
      <span className="text-numeric text-sm font-semibold tabular-nums">{score}</span>
      <StatusBadge value={band} tone={tone as never} dot={false} />
    </span>
  );
}

/* ------------------------------------------------------------- empty state */

export function EmptyState({ title, description, icon }: { title: string; description?: string; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border px-6 py-14 text-center">
      {icon && <div className="mb-3 text-muted-foreground/70">{icon}</div>}
      <p className="text-sm font-medium text-foreground">{title}</p>
      {description && <p className="mt-1 max-w-sm text-xs text-muted-foreground">{description}</p>}
    </div>
  );
}

/* -------------------------------------------------------------- disclaimer */

export function Disclaimer({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-lg border border-info/25 bg-info/8 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
      {children}
    </p>
  );
}
