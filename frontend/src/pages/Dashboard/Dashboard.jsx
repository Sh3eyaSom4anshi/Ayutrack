import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Calendar, Database, Filter, RefreshCw } from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import Loading from "../../components/common/Loading";
import ErrorMessage from "../../components/feedback/ErrorMessage";
import StatusBadge from "../../components/common/StatusBadge";
import DashboardStats from "./components/DashboardStats";
import EnrollmentChart from "./components/EnrollmentChart";
import StudyStatusChart from "./components/StudyStatusChart";
import PortfolioChartsRow from "./components/PortfolioChartsRow";
import SmartAlerts from "./components/SmartAlerts";
import UpcomingMilestones from "./components/UpcomingMilestones";
import RecentActivity from "./components/RecentActivity";
import { trialService } from "../../services/trialService";
import { participantService } from "../../services/participantService";
import { visitService } from "../../services/visitService";
import { safetyService } from "../../services/safetyService";
import { siteService } from "../../services/siteService";
import { analyticsService } from "../../services/analyticsService";
import { adminService } from "../../services/adminService";
import { aiService } from "../../services/aiService";
import { useNotifications } from "../../context/NotificationContext";
import { usePermissions } from "../../hooks/usePermissions";
import { extractApiErrorMessage } from "../../utils/validators";
import "./Dashboard.css";

function normalizeSyntheticTrials(items = []) {
  return items.map((t) => ({
    id: t.trial_id,
    trialCode: t.trial_id,
    trialTitle: t.trial_title,
    phase: t.phase,
    therapeuticArea: t.therapeutic_area,
    sponsor: t.therapeutic_area,
    status: "ACTIVE",
    plannedParticipants: t.planned_participants ?? 200,
    enrolledParticipants:
      t.enrolled_participants ??
      Math.round((t.planned_participants ?? 200) * (Number(t.recruitment_rate) || 0)),
    recruitmentRate: t.recruitment_rate,
    numberOfSites: t.number_of_sites,
    visitCompletionRate: t.visit_completion_rate,
    overdueVisits: t.overdue_visits,
    protocolDeviations: t.protocol_deviations,
    adverseEvents: t.adverse_events ?? 0,
    endDate: t.snapshot_date || null,
  }));
}

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [portfolioSource, setPortfolioSource] = useState("auto"); // 'auto' | 'live' | 'synthetic'
  const [phaseFilter, setPhaseFilter] = useState("ALL");

  const [data, setData] = useState({
    liveTrials: [],
    liveTrialsTotal: 0,
    syntheticTrials: [],
    syntheticTrialsTotal: 0,
    participantsTotal: 0,
    visits: [],
    sites: [],
    adverseEvents: [],
    predictions: [],
    auditLogs: [],
    twin: null,
  });
  const { updateAlerts } = useNotifications();
  const {
    canViewSites,
    canViewParticipants,
    canViewVisits,
    canViewSafetyEvents,
    canViewPredictions,
    canViewAuditTrail,
    canManageTrials,
  } = usePermissions();

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [
        trialsPage,
        participantsPage,
        visitsPage,
        sitesPage,
        aePage,
        predPage,
        synTrialsRes,
        auditPage,
      ] = await Promise.all([
        trialService.list({ page: 0, size: 100 }).catch(() => ({ items: [], totalElements: 0 })),
        canViewParticipants
          ? participantService.list({ page: 0, size: 100 }).catch(() => ({ items: [], totalElements: 0 }))
          : Promise.resolve({ items: [], totalElements: 0 }),
        canViewVisits
          ? visitService.list({ page: 0, size: 100 }).catch(() => ({ items: [] }))
          : Promise.resolve({ items: [] }),
        canViewSites
          ? siteService.list({ page: 0, size: 50 }).catch(() => ({ items: [] }))
          : Promise.resolve({ items: [] }),
        canViewSafetyEvents
          ? safetyService.listAdverseEvents({ page: 0, size: 100 }).catch(() => ({ items: [] }))
          : Promise.resolve({ items: [] }),
        canViewPredictions
          ? analyticsService.listPredictions({ page: 0, size: 30 }).catch(() => ({ items: [] }))
          : Promise.resolve({ items: [] }),
        aiService.getSyntheticTrials().catch(() => ({ items: [], total: 0 })),
        canViewAuditTrail
          ? adminService.listAuditLogs({ page: 0, size: 8 }).catch(() => ({ items: [] }))
          : Promise.resolve({ items: [] }),
      ]);

      const liveTrials = trialsPage?.items || [];
      const syntheticTrials = normalizeSyntheticTrials(synTrialsRes?.items || []);

      let twin = null;
      if (canViewPredictions) {
        if (liveTrials.length > 0) {
          twin = await analyticsService.getLiveDigitalTwin(liveTrials[0].id).catch(() => null);
        } else if (syntheticTrials.length > 0) {
          twin = await aiService.getDigitalTwin(syntheticTrials[0].trialCode).catch(() => null);
        }
      }

      setData({
        liveTrials,
        liveTrialsTotal: trialsPage?.totalElements ?? liveTrials.length,
        syntheticTrials,
        syntheticTrialsTotal: synTrialsRes?.total ?? syntheticTrials.length,
        participantsTotal:
          participantsPage?.totalElements ?? (participantsPage?.items || []).length,
        visits: visitsPage?.items || [],
        sites: sitesPage?.items || [],
        adverseEvents: aePage?.items || [],
        predictions: predPage?.items || [],
        auditLogs: auditPage?.items || [],
        twin,
      });
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [
    canViewSites,
    canViewParticipants,
    canViewVisits,
    canViewSafetyEvents,
    canViewPredictions,
    canViewAuditTrail,
  ]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const effectiveSource =
    portfolioSource === "auto"
      ? data.liveTrials.length > 0
        ? "live"
        : "synthetic"
      : portfolioSource;

  const isSyntheticView = effectiveSource === "synthetic";

  const activeTrialPool = useMemo(() => {
    const base = isSyntheticView ? data.syntheticTrials : data.liveTrials;
    if (phaseFilter === "ALL") return base;
    return base.filter((t) => t.phase === phaseFilter);
  }, [isSyntheticView, data.syntheticTrials, data.liveTrials, phaseFilter]);

  const smartAlerts = useMemo(() => {
    const items = [];
    data.adverseEvents
      .filter((ae) => ae.serious && ae.eventStatus !== "CLOSED")
      .slice(0, 3)
      .forEach((ae) => {
        items.push({
          id: `ae-${ae.id}`,
          title: `SAE reported: ${ae.eventTerm}`,
          meta: `${ae.participantCode || `Participant #${ae.participantId}`} • Status: ${ae.eventStatus}`,
          severity: "critical",
          badge: ae.reportingDeadline ? `Due ${ae.reportingDeadline}` : "Expedited",
          route: "/pharmacovigilance",
        });
      });

    data.predictions
      .filter((p) => p.riskCategory === "High" || Number(p.riskScore) >= 70)
      .slice(0, 3)
      .forEach((p) => {
        items.push({
          id: `pred-${p.id}`,
          title: `High ${p.predictionType} signal (${Math.round(Number(p.riskScore || 0))}/100)`,
          meta: `${p.trialCode || p.participantCode || p.modelName} • AI decision-support`,
          severity: "high",
          badge: `Risk ${Math.round(Number(p.riskScore || 0))}`,
          route: "/ai-risk-prediction",
        });
      });

    activeTrialPool
      .filter(
        (t) =>
          (t.plannedParticipants || 0) > 0 &&
          (t.enrolledParticipants || 0) / t.plannedParticipants < 0.72,
      )
      .slice(0, 3)
      .forEach((t) => {
        const pct = Math.round(((t.enrolledParticipants || 0) / t.plannedParticipants) * 100);
        items.push({
          id: `trial-lag-${t.id}`,
          title: `Enrollment lagging (${pct}% of target): ${t.trialCode}`,
          meta: `${t.trialTitle} • ${t.enrolledParticipants || 0}/${t.plannedParticipants} enrolled`,
          severity: pct < 68 ? "high" : "medium",
          badge: `${100 - pct}% gap`,
          route: isSyntheticView ? "/ai-risk-prediction" : "/trials",
        });
      });

    const overdueCount = data.visits.filter(
      (v) => v.visitStatus === "OVERDUE" || v.visitStatus === "MISSED",
    ).length;
    if (overdueCount > 0) {
      items.push({
        id: "visits-overdue",
        title: `${overdueCount} participant visit(s) overdue or missed`,
        meta: "Site coordinators notified for follow-up",
        severity: overdueCount >= 5 ? "high" : "medium",
        badge: `${overdueCount} visits`,
        route: "/visits",
      });
    }

    return items.slice(0, 6);
  }, [data.adverseEvents, data.predictions, data.visits, activeTrialPool, isSyntheticView]);

  useEffect(() => {
    updateAlerts(smartAlerts);
  }, [smartAlerts, updateAlerts]);

  const milestones = useMemo(() => {
    const list = [];
    data.adverseEvents
      .filter((ae) => ae.serious && ae.reportingDeadline)
      .slice(0, 3)
      .forEach((ae) => {
        list.push({
          id: `ms-ae-${ae.id}`,
          title: `SAE expedited report: ${ae.eventCode}`,
          date: ae.reportingDeadline,
          subtitle: `${ae.eventTerm} • Pharmacovigilance`,
        });
      });

    activeTrialPool
      .filter((t) => t.endDate)
      .slice(0, 5)
      .forEach((t) => {
        list.push({
          id: `ms-trial-${t.id}`,
          title: `${isSyntheticView ? "Snapshot checkpoint" : "Study target completion"}: ${t.trialCode}`,
          date: t.endDate,
          subtitle: `${t.phase} • ${t.sponsor || "AyuTrack"}`,
        });
      });

    return list.slice(0, 6);
  }, [data.adverseEvents, activeTrialPool, isSyntheticView]);

  const recentActivities = useMemo(() => {
    if (data.auditLogs.length > 0) {
      return data.auditLogs.slice(0, 5).map((log) => ({
        id: `audit-${log.id}`,
        title: `${log.action} (${log.entityType || "System"})`,
        actor: log.actorUsername || "system",
        timestamp: log.createdAt,
        status: log.outcome || "SUCCESS",
      }));
    }
    return data.predictions.slice(0, 5).map((p) => ({
      id: `pred-act-${p.id}`,
      title: `AI ${p.predictionType} (${p.riskCategory})`,
      actor: p.modelName,
      timestamp: p.predictionTimestamp,
      status: p.predictionStatus,
    }));
  }, [data.auditLogs, data.predictions]);

  const highRiskTrials = useMemo(() => {
    return [...activeTrialPool]
      .sort(
        (a, b) =>
          (b.protocolDeviations || 0) +
          (b.overdueVisits || 0) -
          ((a.protocolDeviations || 0) + (a.overdueVisits || 0)),
      )
      .slice(0, 5);
  }, [activeTrialPool]);

  const reportingPeriod = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  if (loading) {
    return <Loading text="Synchronizing AyuTrack portfolio command centre..." />;
  }

  return (
    <div className="dashboard-page">
      <PageHeader
        kicker="CLINICAL RESEARCH COMMAND CENTRE"
        title="Portfolio Command Centre"
        subtitle="Portfolio health, recruitment velocity, safety signals, and site oversight across clinical trials."
        actions={
          <div className="dashboard-toolbar">
            <span className="dashboard-period-pill">
              <Calendar size={13} />
              <span>As of {reportingPeriod}</span>
            </span>

            <label className="dashboard-filter-pill">
              <Database size={13} />
              <select
                value={effectiveSource}
                onChange={(e) => setPortfolioSource(e.target.value)}
                aria-label="Portfolio data source"
              >
                <option value="live">Live CTMS ({data.liveTrialsTotal})</option>
                <option value="synthetic">
                  Synthetic Portfolio ({data.syntheticTrialsTotal})
                </option>
              </select>
            </label>

            <label className="dashboard-filter-pill">
              <Filter size={13} />
              <select
                value={phaseFilter}
                onChange={(e) => setPhaseFilter(e.target.value)}
                aria-label="Filter by trial phase"
              >
                <option value="ALL">All Phases</option>
                <option value="Phase I">Phase I</option>
                <option value="Phase II">Phase II</option>
                <option value="Phase III">Phase III</option>
              </select>
            </label>

            <button type="button" className="btn btn-secondary" onClick={loadDashboard}>
              <RefreshCw size={14} />
              <span>Refresh</span>
            </button>
          </div>
        }
      />

      {isSyntheticView && data.liveTrialsTotal === 0 && (
        <div className="dashboard-source-banner">
          <span>
            Showing the <strong>Synthetic Trial Portfolio</strong> ({data.syntheticTrialsTotal}{" "}
            records from <code>trials.csv</code> via Spring Boot &rarr; FastAPI) because the MySQL
            CTMS registry currently contains 0 live trials.
          </span>
          {canManageTrials && (
            <Link to="/trials" className="dashboard-all-link">
              <span>Register a Live Trial</span>
              <ArrowRight size={13} />
            </Link>
          )}
        </div>
      )}

      <ErrorMessage message={error} onRetry={loadDashboard} />

      <DashboardStats
        trials={activeTrialPool}
        trialsTotal={
          phaseFilter === "ALL"
            ? isSyntheticView
              ? data.syntheticTrialsTotal
              : data.liveTrialsTotal
            : activeTrialPool.length
        }
        participantsTotal={data.participantsTotal}
        visits={data.visits}
        adverseEvents={data.adverseEvents}
        twin={data.twin}
        isSyntheticView={isSyntheticView}
      />

      <div className="charts-row">
        <EnrollmentChart trials={activeTrialPool} />
        <StudyStatusChart trials={activeTrialPool} isSyntheticView={isSyntheticView} />
      </div>

      <PortfolioChartsRow
        trials={activeTrialPool}
        sites={data.sites}
        adverseEvents={data.adverseEvents}
        isSyntheticView={isSyntheticView}
      />

      <div className="dashboard-alerts-grid">
        <SmartAlerts alerts={smartAlerts} />
        <UpcomingMilestones milestones={milestones} />
      </div>

      <div className="dashboard-bottom-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Portfolio oversight watchlist</h3>
              <p className="card-subtitle">
                Ranked by protocol deviations, overdue visits, and enrollment progress
              </p>
            </div>
            <Link
              to={isSyntheticView ? "/ai-risk-prediction" : "/trials"}
              className="dashboard-all-link"
            >
              <span>{isSyntheticView ? "Analyze in AI" : "All studies"}</span>
              <ArrowRight size={14} />
            </Link>
          </div>
          <div className="card-body">
            {!highRiskTrials.length ? (
              <div className="dashboard-empty-row">No clinical trials match the active filter.</div>
            ) : (
              <div className="watchlist-list">
                {highRiskTrials.map((trial) => {
                  const planned = trial.plannedParticipants || 0;
                  const enrolled = trial.enrolledParticipants || 0;
                  const pct =
                    planned > 0 ? Math.min(100, Math.round((enrolled / planned) * 100)) : 0;
                  return (
                    <div key={trial.id} className="watchlist-item">
                      <div className="watchlist-main">
                        <div className="watchlist-code mono">{trial.trialCode}</div>
                        <div className="watchlist-sub">
                          {trial.trialTitle} &bull; {trial.phase}
                        </div>
                      </div>
                      <div className="watchlist-metrics">
                        <StatusBadge status={trial.status} dot />
                        <span className="watchlist-deviations tabular">
                          {trial.protocolDeviations || 0} dev &bull; {trial.overdueVisits || 0} overdue
                        </span>
                        <div className="progress-wrap">
                          <div className="progress-track">
                            <div
                              className={`progress-fill ${pct >= 75 ? "teal" : pct >= 55 ? "amber" : "danger"}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="progress-label tabular">{pct}%</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <RecentActivity activities={recentActivities} />
      </div>
    </div>
  );
}
