import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { LineChart, Play, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { digitalTwinService } from "@/services/digitalTwinService";
import { trialService } from "@/services/trialService";
import { formatPercent } from "@/utils/format";
import { AppShell } from "@/components/trialguard/AppShell";
import {
  Disclaimer,
  EmptyState,
  KpiCard,
  PageHeader,
  ProgressBar,
  Section,
  StatusBadge,
} from "@/components/trialguard/primitives";
import { BarsChart, TrendLines } from "@/components/trialguard/charts";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export default function DigitalTwinPage() {
  const [selectedTrialId, setSelectedTrialId] = useState("");
  const [recruitmentBoostPct, setRecruitmentBoostPct] = useState(20);
  const [overdueReductionPct, setOverdueReductionPct] = useState(25);
  const [addTier1Sites, setAddTier1Sites] = useState(2);

  const trialsQ = useQuery({
    queryKey: ["sim-trials"],
    queryFn: ({ signal }) => trialService.list({ page: 0, size: 100 }, signal),
  });

  const trials = trialsQ.data?.items || [];
  const activeTrial = trials.find((t) => String(t.id) === selectedTrialId) || trials[0];

  const baselineQ = useQuery({
    queryKey: ["trial-scenario-baseline", activeTrial?.id],
    queryFn: ({ signal }) => digitalTwinService.getLiveTwin(activeTrial!.id, signal),
    enabled: Boolean(activeTrial?.id),
  });

  const simMutation = useMutation({
    mutationFn: () =>
      digitalTwinService.simulateWhatIf({
        trialCode: activeTrial!.trialCode,
        recruitmentBoostPct,
        overdueReductionPct,
        addTier1Sites,
      }),
    onSuccess: () => toast.success("Scenario projection computed"),
    onError: (err) => toast.error(err instanceof Error ? err.message : "Scenario simulator unavailable"),
  });

  const handleReset = () => {
    setRecruitmentBoostPct(0);
    setOverdueReductionPct(0);
    setAddTier1Sites(0);
    simMutation.reset();
  };

  const twin = baselineQ.data?.data;
  const sim = simMutation.data;

  return (
    <AppShell>
      <PageHeader
        eyebrow="Research intelligence"
        title="Trial scenario simulator"
        subtitle="Model operational changes in recruitment pace, visit adherence and site capacity."
        actions={
          <select
            aria-label="Select study"
            value={activeTrial ? String(activeTrial.id) : ""}
            onChange={(e) => {
              setSelectedTrialId(e.target.value);
              simMutation.reset();
            }}
            className="h-9 rounded-md border border-input bg-card px-3 text-xs font-medium"
          >
            {trials.map((t) => (
              <option key={t.id} value={t.id}>{t.trialCode} · {t.trialTitle}</option>
            ))}
          </select>
        }
      />

      {twin ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Study health score"
              value={Math.round(twin.summary_kpis.health_score)}
              status={twin.summary_kpis.health_tier}
              icon={<LineChart className="size-4" />}
              accent={twin.summary_kpis.health_tier === "Critical" ? "danger" : "teal"}
            />
            <KpiCard
              label="Recruitment progress"
              value={formatPercent(twin.summary_kpis.recruitment_rate * 100)}
              status={`${twin.summary_kpis.enrolled_participants} / ${twin.summary_kpis.planned_participants}`}
              accent="primary"
            />
            <KpiCard
              label="Visit completion"
              value={formatPercent(twin.summary_kpis.visit_completion_rate * 100)}
              status={`${twin.summary_kpis.overdue_visits} overdue visits`}
              accent="warning"
            />
            <KpiCard
              label="Active sites"
              value={twin.summary_kpis.active_sites}
              status={`${twin.summary_kpis.serious_adverse_events} serious events`}
              accent="success"
            />
          </div>

          <div className="grid gap-5 xl:grid-cols-5">
            <Section
              title="Scenario assumptions"
              description="Adjust supported operational levers"
              className="xl:col-span-2"
            >
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <Label>Recruitment rate boost</Label>
                    <span className="font-medium tabular-nums">+{recruitmentBoostPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    step={5}
                    value={recruitmentBoostPct}
                    onChange={(e) => setRecruitmentBoostPct(Number(e.target.value))}
                    className="w-full accent-primary"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <Label>Overdue visit reduction</Label>
                    <span className="font-medium tabular-nums">-{overdueReductionPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={80}
                    step={5}
                    value={overdueReductionPct}
                    onChange={(e) => setOverdueReductionPct(Number(e.target.value))}
                    className="w-full accent-primary"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <Label>Additional Tier-1 sites</Label>
                    <span className="font-medium tabular-nums">+{addTier1Sites} sites</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    step={1}
                    value={addTier1Sites}
                    onChange={(e) => setAddTier1Sites(Number(e.target.value))}
                    className="w-full accent-primary"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <Button className="flex-1" disabled={simMutation.isPending || !activeTrial} onClick={() => simMutation.mutate()}>
                    <Play className="size-4" /> {simMutation.isPending ? "Simulating…" : "Run scenario"}
                  </Button>
                  <Button variant="outline" onClick={handleReset}>
                    <RotateCcw className="size-4" /> Reset
                  </Button>
                </div>
                {simMutation.isError && (
                  <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                    {simMutation.error instanceof Error ? simMutation.error.message : "Scenario simulation failed."}
                  </p>
                )}
              </div>
            </Section>

            <Section title="Baseline vs projected scenario" description="Operational projection summary" className="xl:col-span-3">
              {!sim ? (
                <EmptyState title="Adjust sliders and run scenario" description="Compare current operational baseline against your projected scenario." />
              ) : (
                <div className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-border p-4">
                      <p className="text-xs text-muted-foreground">Baseline health</p>
                      <div className="mt-1 flex items-center justify-between">
                        <span className="text-numeric text-2xl font-semibold">{Math.round(sim.baseline.health_score)}</span>
                        <StatusBadge value={sim.baseline.health_tier} dot={false} />
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {sim.baseline.enrolled_participants} enrolled · {sim.baseline.overdue_visits} overdue visits ·{" "}
                        {Math.round((sim.baseline.recruitment_rate || 0) * 100)}% recruitment
                      </p>
                    </div>
                    <div className="rounded-xl border border-teal/40 bg-teal/8 p-4">
                      <p className="text-xs text-muted-foreground">Projected health</p>
                      <div className="mt-1 flex items-center justify-between">
                        <span className="text-numeric text-2xl font-semibold">
                          {Math.round(sim.simulated.health_score)}
                          <span className="ml-1.5 text-xs text-success">
                            ({sim.simulated.health_score_delta >= 0 ? "+" : ""}
                            {sim.simulated.health_score_delta.toFixed(1)})
                          </span>
                        </span>
                        <StatusBadge value={sim.simulated.health_tier} dot={false} />
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {sim.simulated.enrolled_participants} enrolled · {sim.simulated.overdue_visits} overdue visits ·{" "}
                        {Math.round((sim.simulated.recruitment_rate || 0) * 100)}% recruitment
                      </p>
                    </div>
                  </div>
                  <BarsChart
                    height={210}
                    data={[
                      { metric: "Health score", baseline: Math.round(sim.baseline.health_score), projected: Math.round(sim.simulated.health_score) },
                      { metric: "Enrolled", baseline: sim.baseline.enrolled_participants, projected: sim.simulated.enrolled_participants },
                      { metric: "Overdue visits", baseline: sim.baseline.overdue_visits, projected: sim.simulated.overdue_visits },
                    ]}
                    xKey="metric"
                    series={[
                      { key: "baseline", label: "Baseline", color: "var(--color-chart-1)" },
                      { key: "projected", label: "Projected", color: "var(--color-chart-2)" },
                    ]}
                  />
                </div>
              )}
            </Section>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {(twin.historical_snapshots || []).length > 0 && (
              <Section title="Trial trajectory" description="Milestone health progression">
                <TrendLines
                  data={(twin.historical_snapshots || []).map((s) => ({
                    month: `Day ${s.milestone_day}`,
                    health: s.trial_health_score,
                    enrolled: s.enrolled_participants,
                  }))}
                  series={[
                    { key: "health", label: "Health score", color: "var(--color-chart-2)" },
                    { key: "enrolled", label: "Enrolled", color: "var(--color-chart-1)" },
                  ]}
                />
              </Section>
            )}

            {(twin.sites || []).length > 0 && (
              <Section title="Site operational breakdown" description="Enrollment and quality across participating sites">
                <div className="space-y-3">
                  {(twin.sites || []).slice(0, 6).map((s) => (
                    <div key={s.site_id} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium">{s.site_id} · {s.site_name}</span>
                        <span className="text-muted-foreground">Score {Math.round(s.site_performance_score)}</span>
                      </div>
                      <ProgressBar value={Math.round(s.recruitment_rate * 100)} tone="teal" />
                    </div>
                  ))}
                </div>
              </Section>
            )}
          </div>
        </>
      ) : (
        <EmptyState
          title={baselineQ.isLoading ? "Loading study scenario baseline…" : "Scenario simulator unavailable"}
          description={
            baselineQ.isError
              ? (baselineQ.error instanceof Error ? baselineQ.error.message : "Unable to reach the scenario simulator service.")
              : undefined
          }
        />
      )}

      <Disclaimer>
        Scenario outputs illustrate operational sensitivities using synthetic planning assumptions and are not clinical forecasts.
      </Disclaimer>
    </AppShell>
  );
}
