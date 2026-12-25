import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, History, Lightbulb, Play } from "lucide-react";
import { toast } from "sonner";
import { aiService } from "@/services/aiService";
import { trialService } from "@/services/trialService";
import { participantService } from "@/services/participantService";
import { usePermissions } from "@/hooks/usePermissions";
import { formatDateTime } from "@/utils/format";
import type { NormalizedPrediction, ShapExplainResult } from "@/types/ctms";
import { AppShell } from "@/components/trialguard/AppShell";
import {
  Disclaimer,
  EmptyState,
  KpiCard,
  PageHeader,
  RiskPill,
  Section,
  StatusBadge,
} from "@/components/trialguard/primitives";
import { DataTable, type Column } from "@/components/trialguard/data-table";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

type IntelligenceView = "detection" | "factors" | "history";

const VIEW_META: Record<IntelligenceView, { eyebrow: string; title: string; subtitle: string }> = {
  detection: {
    eyebrow: "Research intelligence",
    title: "Early risk detection",
    subtitle: "Estimate trial operational delay, recruitment shortfall and 30-day participant safety risk.",
  },
  factors: {
    eyebrow: "Research intelligence",
    title: "Understand risk factors",
    subtitle: "Inspect the clinical and operational contributing factors behind a risk assessment.",
  },
  history: {
    eyebrow: "Research intelligence",
    title: "Prediction history",
    subtitle: "Logged portfolio risk assessments across trials and participants.",
  },
};

export default function RiskIntelligencePage({ view = "detection" }: { view?: IntelligenceView }) {
  const perms = usePermissions();
  const qc = useQueryClient();
  const meta = VIEW_META[view];

  const [assessmentMode, setAssessmentMode] = useState<"delay" | "recruitment" | "safety">("delay");
  const [selectedTrialId, setSelectedTrialId] = useState("");
  const [selectedParticipantId, setSelectedParticipantId] = useState("");
  const [latestResult, setLatestResult] = useState<NormalizedPrediction | null>(null);
  const [factorResult, setFactorResult] = useState<ShapExplainResult | null>(null);

  const trialsQ = useQuery({
    queryKey: ["ri-trials"],
    queryFn: ({ signal }) => trialService.list({ page: 0, size: 500 }, signal),
  });
  const partsQ = useQuery({
    queryKey: ["ri-participants"],
    queryFn: ({ signal }) => participantService.list({ page: 0, size: 500 }, signal),
  });
  const historyQ = useQuery({
    queryKey: ["ri-history"],
    queryFn: ({ signal }) => aiService.listPredictionHistory({ page: 0, size: 500 }, signal),
  });

  const trials = trialsQ.data?.items || [];
  const participants = partsQ.data?.items || [];
  const activeTrialId = selectedTrialId || String(trials[0]?.id || "");
  const activePartId = selectedParticipantId || String(participants[0]?.id || "");

  const assessMutation = useMutation({
    mutationFn: async () => {
      if (assessmentMode === "delay") {
        return aiService.predictTrialDelay({ trialId: Number(activeTrialId), includeExplanation: true, topNExplanations: 6 });
      }
      if (assessmentMode === "recruitment") {
        return aiService.predictRecruitment({ trialId: Number(activeTrialId), includeExplanation: true, topNExplanations: 3 });
      }
      return aiService.predictSafetyRisk({
        participantId: Number(activePartId),
        predictionHorizonDays: 30,
        includeExplanation: true,
        topNExplanations: 6,
      });
    },
    onSuccess: (res) => {
      setLatestResult(res);
      qc.invalidateQueries({ queryKey: ["ri-history"] });
      qc.invalidateQueries({ queryKey: ["dash-predictions"] });
      toast.success("Risk assessment completed");
    },
    onError: (err) => {
      setLatestResult(null);
      toast.error(err instanceof Error ? err.message : "Risk assessment service unavailable");
    },
  });

  const [factorModel, setFactorModel] = useState<"trial_delay" | "recruitment_shortfall" | "safety_signal_v3">("trial_delay");

  const factorMutation = useMutation({
    mutationFn: async () => {
      if (factorModel === "safety_signal_v3") {
        const res = await aiService.predictSafetyRisk({
          participantId: Number(activePartId),
          predictionHorizonDays: 30,
          includeExplanation: true,
          topNExplanations: 6,
        });
        return {
          recordId: res.recordId,
          modelName: res.modelName || "safety_signal_v3",
          modelVersion: res.modelVersion || "v3",
          explanationMethod: "SHAP",
          featureContributions: res.featureContributions,
          explanation: res.explanation,
          disclaimer: res.disclaimer || "Decision-support estimate only; does not establish clinical causality.",
          timestamp: res.timestamp || new Date().toISOString(),
        } satisfies ShapExplainResult;
      }
      const trial = trials.find((t) => String(t.id) === activeTrialId);
      if (!trial) throw new Error("Select a trial record first");
      const features =
        factorModel === "recruitment_shortfall"
          ? {
              recruitment_rate: Math.min(1, Math.max(0, trial.recruitmentRate ?? 0.65)),
              number_of_sites: Math.max(1, trial.numberOfSites ?? 5),
              mean_site_activation_delay: Math.max(0, trial.meanSiteActivationDelay ?? 20),
            }
          : {
              recruitment_rate: Math.min(1, Math.max(0, trial.recruitmentRate ?? 0.65)),
              number_of_sites: Math.max(1, trial.numberOfSites ?? 5),
              mean_site_activation_delay: Math.max(0, trial.meanSiteActivationDelay ?? 20),
              protocol_deviations: Math.max(0, trial.protocolDeviations ?? 2),
              visit_completion_rate: Math.min(1, Math.max(0, trial.visitCompletionRate ?? 0.85)),
              overdue_visits: Math.max(0, trial.overdueVisits ?? 5),
            };
      return aiService.explainPrediction({
        recordId: trial.trialCode,
     
        modelName: factorModel,
        features,
        topN: factorModel === "recruitment_shortfall" ? 3 : 6,
      });
     
    },
    onSuccess: (res) => {
      setFactorResult(res);
      toast.success("Contributing factors updated");
    },
    onError: (err) => {
      setFactorResult(null);
      toast.error(err instanceof Error ? err.message : "Unable to load contributing factors");
    },
  });

  const historyItems = historyQ.data?.items || [];
  const highRiskCount = useMemo(
    () => historyItems.filter((h) => h.riskCategory === "High").length,
    [historyItems],
  );

  const historyCols: Column<NormalizedPrediction>[] = [
    { key: "ref", header: "Record", sortValue: (r) => r.recordId, render: (r) => <span className="font-medium">{r.trialCode || r.participantCode || r.recordId}</span> },
    { key: "type", header: "Assessment type", render: (r) => <span className="text-xs">{(r.predictionType || "RISK_ASSESSMENT").replace(/_/g, " ")}</span> },
    {
      key: "risk",
      header: "Risk rating",
      sortValue: (r) => r.riskScore ?? 0,
      render: (r) =>
        r.riskScore !== null && r.riskCategory ? (
          <RiskPill score={Math.round(r.riskScore)} band={r.riskCategory} />
        ) : (
          <StatusBadge value={r.riskCategory || "Pending"} dot={false} />
        ),
    },
    { key: "status", header: "Outcome status", render: (r) => <StatusBadge value={r.predictionStatus || "SUCCESS"} dot={false} /> },
    { key: "date", header: "Assessed at", render: (r) => <span className="text-xs">{formatDateTime(r.timestamp)}</span> },
  ];

  const activeFactors =
    view === "factors"
      ? factorResult?.featureContributions || latestResult?.featureContributions || []
      : latestResult?.featureContributions || [];

  const activeSummaryLines =
    view === "factors"
      ? factorResult?.explanation || latestResult?.explanation || []
      : latestResult?.explanation || [];

  return (
    <AppShell>
      <PageHeader eyebrow={meta.eyebrow} title={meta.title} subtitle={meta.subtitle} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard label="Total assessments" value={historyQ.data?.totalElements ?? historyItems.length} icon={<History className="size-4" />} accent="primary" />
        <KpiCard label="Elevated risk records" value={highRiskCount} icon={<Activity className="size-4" />} accent={highRiskCount > 0 ? "danger" : "success"} />
        <KpiCard label="Studies monitored" value={trials.length} icon={<Lightbulb className="size-4" />} accent="teal" />
      </div>

      {view === "detection" && (
        <div className="grid gap-5 xl:grid-cols-5">
          <Section title="Run risk assessment" description="Choose assessment scope and target record" className="xl:col-span-2">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>Assessment focus</Label>
                <select
                  value={assessmentMode}
                  onChange={(e) => setAssessmentMode(e.target.value as "delay" | "recruitment" | "safety")}
                  className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm"
                >
                  <option value="delay">Clinical trial operational delay</option>
                  <option value="recruitment">Recruitment shortfall</option>
                  <option value="safety">Participant 30-day serious safety risk</option>
                </select>
              </div>

              {assessmentMode === "safety" ? (
                <div className="space-y-1.5">
                  <Label>Participant</Label>
                  <select
                    value={activePartId}
                    onChange={(e) => setSelectedParticipantId(e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm"
                  >
                    {participants.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.participantCode} · {p.trialCode} (Age {p.age})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label>Clinical trial</Label>
                  <select
                    value={activeTrialId}
                    onChange={(e) => setSelectedTrialId(e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-card px-2.5 text-sm"
                  >
                    {trials.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.trialCode} · {t.trialTitle}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <Button
                className="w-full"
                disabled={
                  !perms.canRunRiskAssessment ||
                  assessMutation.isPending ||
                  (assessmentMode === "safety" ? !activePartId : !activeTrialId)
                }
                onClick={() => assessMutation.mutate()}
              >
                <Play className="size-4" />
                {assessMutation.isPending ? "Running risk assessment…" : "Run risk assessment"}
              </Button>
            </div>
          </Section>

          <Section title="Assessment result" description="Score, category and key contributing factors" className="xl:col-span-3">
            {!latestResult ? (
              <EmptyState title="No assessment run yet" description="Select a trial or participant and run a risk assessment." />
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-secondary/40 p-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Record: {latestResult.trialCode || latestResult.participantCode || latestResult.recordId}</p>
                    <p className="mt-1 text-numeric text-2xl font-semibold">
                      Risk score {latestResult.riskScore !== null ? Math.round(latestResult.riskScore) : "—"} / 100
                    </p>
                  </div>
                  <StatusBadge value={latestResult.riskCategory || "Assessed"} />
                </div>

                {activeFactors.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Top contributing factors</p>
                    {activeFactors.map((fc) => {
                      const inc = fc.shapValue >= 0;
                      const width = Math.min(100, Math.max(8, Math.abs(fc.shapValue) * 400));
                      return (
                        <div key={fc.feature} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium">{fc.description || fc.feature.replace(/_/g, " ")}</span>
                            <span className={inc ? "text-destructive" : "text-success"}>
                              {inc ? "Increases risk" : "Lowers risk"}
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-muted">
                            <div
                              className={`h-full rounded-full ${inc ? "bg-destructive/75" : "bg-teal"}`}
                              style={{ width: `${width}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {activeSummaryLines.length > 0 && (
                  <ul className="space-y-1.5 border-t border-border pt-3 text-xs text-muted-foreground">
                    {activeSummaryLines.map((line, i) => (
                      <li key={i}>· {line}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </Section>
        </div>
      )}

      {view === "factors" && (
        <Section
          title="Contributing factors breakdown"
          description="Select a model and clinical record to review the contributing factors behind its assessment"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={factorModel}
                onChange={(e) => {
                  setFactorModel(e.target.value as "trial_delay" | "recruitment_shortfall" | "safety_signal_v3");
                  setFactorResult(null);
                }}
                className="h-9 rounded-md border border-input bg-card px-2.5 text-xs"
              >
                <option value="trial_delay">Trial delay factors</option>
                <option value="recruitment_shortfall">Recruitment shortfall factors</option>
                <option value="safety_signal_v3">Participant safety factors (30-day)</option>
              </select>
              {factorModel === "safety_signal_v3" ? (
                <select
                  value={activePartId}
                  onChange={(e) => setSelectedParticipantId(e.target.value)}
                  className="h-9 rounded-md border border-input bg-card px-2.5 text-xs"
                >
                  {participants.map((p) => (
                    <option key={p.id} value={p.id}>{p.participantCode}</option>
                  ))}
                </select>
              ) : (
                <select
                  value={activeTrialId}
                  onChange={(e) => setSelectedTrialId(e.target.value)}
                  className="h-9 rounded-md border border-input bg-card px-2.5 text-xs"
                >
                  {trials.map((t) => (
                    <option key={t.id} value={t.id}>{t.trialCode} · {t.trialTitle}</option>
                  ))}
                </select>
              )}
              <Button
                size="sm"
                disabled={(factorModel === "safety_signal_v3" ? !activePartId : !activeTrialId) || factorMutation.isPending}
                onClick={() => factorMutation.mutate()}
              >
                <Lightbulb className="size-4" /> {factorMutation.isPending ? "Analyzing…" : "Analyze factors"}
              </Button>
            </div>
          }
        >
          {factorMutation.isError && (
            <p className="mb-3 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {factorMutation.error instanceof Error ? factorMutation.error.message : "Unable to load contributing factors from AI service."}
            </p>
          )}
          {activeFactors.length === 0 ? (
            <EmptyState title="Select a record and click Analyze factors" />
          ) : (
            <div className="space-y-3">
              <div className="grid gap-3 md:grid-cols-2">
                {activeFactors.map((fc) => (
                  <div key={fc.feature} className="rounded-xl border border-border p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{fc.description || fc.feature.replace(/_/g, " ")}</span>
                      <StatusBadge
                        value={fc.shapValue >= 0 ? "Increases risk" : "Protective"}
                        tone={fc.shapValue >= 0 ? "danger" : "success"}
                        dot={false}
                      />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">Observed value: {String(fc.value ?? "—")}</p>
                  </div>
                ))}
              </div>
              {activeSummaryLines.length > 0 && (
                <div className="rounded-xl border border-border bg-muted/30 p-3 text-xs text-muted-foreground space-y-1">
                  {activeSummaryLines.map((line, i) => (
                    <p key={i}>• {line}</p>
                  ))}
                </div>
              )}
            </div>
          )}
        </Section>
      )}

      {view === "history" && (
        <Section title="Assessment ledger" bodyClassName="p-0">
          {historyQ.isError && (
            <p className="m-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {historyQ.error instanceof Error ? historyQ.error.message : "Unable to load prediction history."}
            </p>
          )}
          <DataTable
            rows={historyItems.map((item, idx) => ({ ...item, id: item.id ?? idx + 1 }))}
            columns={historyCols}
            pageSize={12}
            searchPlaceholder="Search trial code, participant or risk band…"
            searchKeys={(r) => `${r.trialCode || ""} ${r.participantCode || ""} ${r.riskCategory || ""} ${r.predictionType || ""}`}
          />
        </Section>
      )}

      <Disclaimer>
        Risk indicators and contributing factors are automated decision-support outputs for expert review and do not determine medicine causality or constitute clinical diagnosis.
      </Disclaimer>
    </AppShell>
  );
}
