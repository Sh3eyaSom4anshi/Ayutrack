import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Network, Play } from "lucide-react";
import { toast } from "sonner";
import { federatedLearningService } from "@/services/federatedLearningService";
import { formatPercent } from "@/utils/format";
import { AppShell } from "@/components/trialguard/AppShell";
import {
  Disclaimer,
  EmptyState,
  KpiCard,
  PageHeader,
  Section,
  StatusBadge,
} from "@/components/trialguard/primitives";
import { TrendLines } from "@/components/trialguard/charts";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const WORKFLOW_STEPS = [
  "Local Study Data",
  "Local Learning Process",
  "Share Summary Updates",
  "Collaborative Update",
  "Global Research Update",
  "Evaluation Summary",
];

const DEMO_SITES = ["SITE_001", "SITE_002", "SITE_003", "SITE_004", "SITE_005"];

export default function FederatedLearningPage() {
  const [selectedSites, setSelectedSites] = useState<string[]>(["SITE_001", "SITE_002", "SITE_003"]);
  const [numRounds, setNumRounds] = useState(3);

  const baselineQ = useQuery({
    queryKey: ["collab-network-latest"],
    queryFn: ({ signal }) => federatedLearningService.getResults(signal),
  });

  const runMutation = useMutation({
    mutationFn: () =>
      federatedLearningService.runSimulation({
        clientSiteIds: selectedSites,
        numRounds,
      }),
    onSuccess: () => toast.success("Collaborative research round completed"),
    onError: (err) => toast.error(err instanceof Error ? err.message : "Collaborative network service unavailable"),
  });

  const data = runMutation.data || baselineQ.data;

  const toggleSite = (siteId: string) => {
    setSelectedSites((prev) =>
      prev.includes(siteId) ? prev.filter((s) => s !== siteId) : [...prev, siteId],
    );
  };

  return (
    <AppShell>
      <PageHeader
        eyebrow="Research intelligence · proof of concept simulation"
        title="Collaborative research network"
        subtitle="Combine multi-site safety insights across participating institutions without centrally pooling participant records."
        actions={<StatusBadge value="Proof of concept simulation" tone="info" />}
      />

      <Section title="Collaborative workflow" description="How participating sites contribute summary parameters without transferring raw data">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {WORKFLOW_STEPS.map((step, i) => (
            <div key={step} className="rounded-xl border border-border bg-secondary/40 p-3">
              <p className="text-[11px] font-semibold text-teal-foreground">Step {i + 1}</p>
              <p className="mt-1 text-xs font-medium">{step}</p>
            </div>
          ))}
        </div>
      </Section>

      {data && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard label="Participating sites" value={data.participating_sites_count} icon={<Network className="size-4" />} accent="primary" />
          <KpiCard label="Collaborative rounds" value={data.communication_rounds} accent="teal" />
          <KpiCard label="Combined accuracy" value={formatPercent(data.baseline_comparison.federated_global_accuracy * 100)} accent="success" />
          <KpiCard label="Retention vs pooled" value={formatPercent(data.baseline_comparison.auc_retention_pct)} accent="warning" />
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-3">
        <Section title="Run collaborative round" description="Select participating synthetic demonstration sites" className="xl:col-span-1">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Demonstration institutions</Label>
              <div className="space-y-1.5">
                {DEMO_SITES.map((s) => (
                  <label key={s} className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedSites.includes(s)}
                      onChange={() => toggleSite(s)}
                      className="size-3.5 accent-primary"
                    />
                    <span>{s} (Synthetic demonstration node)</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <Label>Rounds</Label>
                <span className="font-medium tabular-nums">{numRounds}</span>
              </div>
              <input
                type="range"
                min={1}
                max={6}
                value={numRounds}
                onChange={(e) => setNumRounds(Number(e.target.value))}
                className="w-full accent-primary"
              />
            </div>

            <Button
              className="w-full"
              disabled={selectedSites.length < 2 || runMutation.isPending}
              onClick={() => runMutation.mutate()}
            >
              <Play className="size-4" />
              {runMutation.isPending ? "Running collaborative round…" : "Run collaborative round"}
            </Button>
          </div>
        </Section>

        <Section title="Round-by-round progress" description="Global safety risk assessment convergence across rounds" className="xl:col-span-2">
          {!data ? (
            <EmptyState title="Loading simulation baseline…" />
          ) : (
            <TrendLines
              data={(data.rounds_history || []).map((r) => ({
                month: `Round ${r.round}`,
                accuracy: Number((r.global_accuracy * 100).toFixed(1)),
                f1: Number((r.global_f1 * 100).toFixed(1)),
              }))}
              series={[
                { key: "accuracy", label: "Global accuracy %", color: "var(--color-chart-2)" },
                { key: "f1", label: "Balance score %", color: "var(--color-chart-1)" },
              ]}
            />
          )}
        </Section>
      </div>

      {data && (
        <Section title="Participating institution breakdown" description="Local sample volume and summary metrics">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(data.client_breakdown || []).map((node) => (
              <div key={node.site_id} className="rounded-xl border border-border p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{node.site_id}</span>
                  <StatusBadge value="Synthetic node" tone="neutral" dot={false} />
                </div>
                <p className="mt-1 text-muted-foreground">{node.site_name}</p>
                <p className="mt-2 font-medium">{node.sample_count} local records</p>
              </div>
            ))}
          </div>
        </Section>
      )}

      <Disclaimer>
        Collaborative Research Network is a proof-of-concept simulation across synthetic site partitions, not a live multi-hospital network with differential privacy or secure hardware enclaves.
      </Disclaimer>
    </AppShell>
  );
}
