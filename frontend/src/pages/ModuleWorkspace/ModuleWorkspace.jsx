import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Search,
  Download,
  RefreshCw,
  FileText,
  ShieldCheck,
  Activity,
  Database,
  Eye,
  History,
  Share2,
  Settings,
  UserCheck,
  X,
} from "lucide-react";

import PageHeader from "../../components/common/PageHeader";
import Loading from "../../components/common/Loading";
import ErrorMessage from "../../components/feedback/ErrorMessage";
import { useNotifications } from "../../context/NotificationContext";
import { usePermissions } from "../../hooks/usePermissions";
import { adminService } from "../../services/adminService";
import { complianceService } from "../../services/complianceService";
import { documentService } from "../../services/documentService";
import { aiService } from "../../services/aiService";
import { analyticsService } from "../../services/analyticsService";
import { trialService } from "../../services/trialService";
import { siteService } from "../../services/siteService";
import { visitService } from "../../services/visitService";
import { safetyService } from "../../services/safetyService";
import { ROLES, ROLE_LABELS } from "../../utils/constants";
import { formatDate, formatDateTime } from "../../utils/formatDate";
import { extractApiErrorMessage } from "../../utils/validators";
import { participantService } from "../../services/participantService";
import "./ModuleWorkspace.css";

const MODULE_META = {
  compliance: {
    title: "Compliance Management",
    kicker: "REGULATORY GOVERNANCE",
    description:
      "Live GCP & NDCT 2019 readiness derived from trial deviations, overdue visits, SAE deadlines, and causality reviews.",
    icon: ShieldCheck,
    columns: [
      "Check ID",
      "Area & Signal",
      "Category",
      "Owner / Scope",
      "Status",
    ],
  },
  "data-quality": {
    title: "Data Quality Management",
    kicker: "DATA GOVERNANCE",
    description:
      "Live clinical data completeness and operational discrepancy checks across trials, visits, and safety records.",
    icon: Database,
    columns: ["Query ID", "Finding", "Study", "Scope", "Status"],
  },
  monitoring: {
    title: "Clinical Monitoring",
    kicker: "SITE OVERSIGHT",
    description:
      "Live site quality telemetry, investigator staffing, and protocol deviation oversight across registered research centers.",
    icon: Eye,
    columns: [
      "Site Code",
      "Research Site",
      "Quality Score",
      "Investigators",
      "Status",
    ],
  },
  documents: {
    title: "Document Management",
    kicker: "ELECTRONIC TRIAL MASTER FILE",
    description:
      "Organize clinical trial documents, track versions, and monitor eTMF review status (stored locally in browser storage).",
    icon: FileText,
    columns: [
      "Document ID",
      "Document Name",
      "Trial",
      "Category / Version",
      "Status",
    ],
  },
  "audit-trail": {
    title: "Audit Trail",
    kicker: "SYSTEM TRACEABILITY",
    description:
      "Immutable backend audit log of authentication, clinical edits, causality entries, and AI predictions.",
    icon: History,
    columns: ["Event ID", "Actor", "Action", "Target Entity", "Outcome"],
  },
  integrations: {
    title: "System Integrations",
    kicker: "CONNECTED SERVICES",
    description:
      "Live connectivity, readiness, and health status across Spring Boot, FastAPI AI service, ML model registry, and FedAvg.",
    icon: Share2,
    columns: [
      "Service ID",
      "Integration Endpoint",
      "Protocol",
      "Detail",
      "Status",
    ],
  },
  administration: {
    title: "Administration",
    kicker: "SYSTEM CONFIGURATION",
    description:
      "Manage CTMS user accounts, role-based access control (RBAC), and account status via Spring Boot.",
    icon: Settings,
    columns: ["User ID", "Full Name & Username", "Roles", "Email", "Status"],
  },
};

function exportCSV(columns, rows, filename) {
  const escapeCSV = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;

  const csv = [
    columns.map(escapeCSV).join(","),
    ...rows.map((row) => row.map(escapeCSV).join(",")),
  ].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `${filename}.csv`;
  link.click();

  URL.revokeObjectURL(url);
}

export default function ModuleWorkspace({ moduleKey }) {
  const meta = MODULE_META[moduleKey];
  const { notify } = useNotifications();
  const {
    isAdmin,
    canViewAuditTrail,
    canManageUsers,
    canViewVisits,
    canViewCausality,
    canManageDocuments,
  } = usePermissions();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [stats, setStats] = useState([]);
  const [rows, setRows] = useState([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [docForm, setDocForm] = useState({
    title: "",
    trialCode: "TRIAL_0001",
    category: "Protocol",
    version: "v1.0",
    status: "Current",
    notes: "",
  });

  const [userForm, setUserForm] = useState({
    username: "",
    email: "",
    fullName: "",
    password: "",
    role: "INVESTIGATOR",
  });

  const Icon = meta?.icon || Activity;

  const loadModuleData = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotice("");

    try {
      if (moduleKey === "compliance") {
        const snap = await complianceService.fetchComplianceSnapshot({
          canViewVisits,
          canViewCausality,
          canViewAuditTrail,
        });
        const openSaes = snap.adverseEvents.filter(
          (ae) => ae.serious && ae.eventStatus !== "CLOSED",
        );
        const overdueVisits = snap.visits.filter(
          (v) => v.visitStatus === "OVERDUE" || v.visitStatus === "MISSED",
        );
        const totalDeviations = snap.trials.reduce(
          (acc, t) => acc + (Number(t.protocolDeviations) || 0),
          0,
        );

        const nextRows = [
          [
            "CMP-TRIALS",
            `${snap.trials.length} registered clinical studies`,
            "Protocol Oversight",
            "CTMS MySQL",
            snap.trials.length > 0 ? "Compliant" : "Pending",
          ],
          [
            "CMP-DEV",
            `${totalDeviations} cumulative protocol deviations logged`,
            "GCP Compliance",
            "All Active Studies",
            totalDeviations === 0
              ? "Compliant"
              : totalDeviations <= 10
                ? "Under Review"
                : "Overdue",
          ],
          [
            "CMP-VISITS",
            `${overdueVisits.length} overdue or missed participant visits`,
            "Visit Adherence",
            "Site Coordinators",
            overdueVisits.length === 0 ? "Compliant" : "Overdue",
          ],
          [
            "CMP-SAE",
            `${openSaes.length} open Serious Adverse Events tracked`,
            "Pharmacovigilance",
            "Principal Investigators",
            openSaes.length === 0 ? "Compliant" : "Under Review",
          ],
          [
            "CMP-CAUS",
            `${snap.causalityAssessments.length} append-only investigator causality records`,
            "NDCT 2019",
            "Investigators",
            snap.causalityAssessments.length > 0 ? "Compliant" : "Pending",
          ],
        ];

        setStats([
          ["Active trials", String(snap.trials.length), "Registered in CTMS"],
          ["Open SAEs", String(openSaes.length), "Expedited oversight"],
          [
            "Overdue/Missed visits",
            String(overdueVisits.length),
            "Window adherence",
          ],
          [
            "Causality entries",
            String(snap.causalityAssessments.length),
            "Append-only trail",
          ],
        ]);
        setRows(nextRows);
        setNotice(
          "Live compliance snapshot aggregated from Spring Boot CTMS APIs.",
        );
      } else if (moduleKey === "data-quality") {
        const [trialsRes, partRes, visitsRes, aeRes] = await Promise.all([
          trialService.list({ page: 0, size: 100 }),
          participantService.list({ page: 0, size: 100 }),
          visitService.list({ page: 0, size: 100 }),
          safetyService.listAdverseEvents({ page: 0, size: 100 }),
        ]);

        const trials = trialsRes?.items || [];
        const parts = partRes?.items || [];
        const visits = visitsRes?.items || [];
        const aes = aeRes?.items || [];

        const missingVisitDates = visits.filter(
          (v) => v.visitStatus === "COMPLETED" && !v.actualDate,
        );
        const missingSaeDeadlines = aes.filter(
          (ae) => ae.serious && !ae.reportingDeadline,
        );
        const zeroSiteTrials = trials.filter(
          (t) => (t.numberOfSites || 0) === 0,
        );

        const nextRows = [
          [
            "DQ-001",
            `Completed visits missing actual date (${missingVisitDates.length})`,
            "All Studies",
            "Visits",
            missingVisitDates.length === 0 ? "Resolved" : "Open",
          ],
          [
            "DQ-002",
            `Serious AEs missing regulatory reporting deadline (${missingSaeDeadlines.length})`,
            "All Studies",
            "Pharmacovigilance",
            missingSaeDeadlines.length === 0 ? "Resolved" : "Open",
          ],
          [
            "DQ-003",
            `Trials with zero assigned sites (${zeroSiteTrials.length})`,
            zeroSiteTrials[0]?.trialCode || "Portfolio",
            "Trials & Sites",
            zeroSiteTrials.length === 0 ? "Resolved" : "In Review",
          ],
          ...trials
            .slice(0, 8)
            .map((t) => [
              `DQ-T${t.id}`,
              `${t.trialTitle} (${t.enrolledParticipants ?? 0}/${t.plannedParticipants ?? 0} enrolled)`,
              t.trialCode,
              `${t.overdueVisits ?? 0} overdue visits`,
              (t.overdueVisits || 0) > 10 ? "In Review" : "Resolved",
            ]),
        ];

        const openCount =
          missingVisitDates.length +
          missingSaeDeadlines.length +
          zeroSiteTrials.length;
        setStats([
          ["Trials checked", String(trials.length), "Live CTMS studies"],
          [
            "Participants",
            String(partRes?.totalElements ?? parts.length),
            "Pseudonymous records",
          ],
          [
            "Visits audited",
            String(visitsRes?.totalElements ?? visits.length),
            "Schedule completeness",
          ],
          ["Open data flags", String(openCount), "Computed from live records"],
        ]);
        setRows(nextRows);
        setNotice(
          "Live data quality checks computed from Spring Boot clinical endpoints.",
        );
      } else if (moduleKey === "monitoring") {
        const [sitesRes, trialsRes, visitsRes] = await Promise.all([
          siteService.list({ page: 0, size: 100 }),
          trialService.list({ page: 0, size: 100 }),
          visitService.list({ page: 0, size: 100 }),
        ]);

        const sites = sitesRes?.items || [];
        const trials = trialsRes?.items || [];
        const visits = visitsRes?.items || [];
        const activeSites = sites.filter((s) => s.siteStatus === "ACTIVE");
        const overdueVisits = visits.filter(
          (v) => v.visitStatus === "OVERDUE" || v.visitStatus === "MISSED",
        );

        const nextRows = sites.map((s) => [
          s.siteCode,
          `${s.siteName}${s.city ? ` (${s.city})` : ""}`,
          s.qualityScore != null ? Number(s.qualityScore).toFixed(2) : "—",
          String(s.activeInvestigators ?? 0),
          s.siteStatus === "ACTIVE" ? "Active" : s.siteStatus || "Pending",
        ]);

        setStats([
          [
            "Registered sites",
            String(sitesRes?.totalElements ?? sites.length),
            "Research network",
          ],
          ["Active sites", String(activeSites.length), "Currently enrolling"],
          [
            "Active studies",
            String(trialsRes?.totalElements ?? trials.length),
            "Portfolio scope",
          ],
          [
            "Overdue/Missed visits",
            String(overdueVisits.length),
            "Follow-up queue",
          ],
        ]);
        setRows(nextRows);
        setNotice(
          "Live site oversight directory loaded from /api/sites, /api/trials, and /api/visits.",
        );
      } else if (moduleKey === "documents") {
        const docs = await documentService.list();
        const approved = docs.filter(
          (d) => d.status === "Current" || d.status === "Approved",
        ).length;
        const pending = docs.filter(
          (d) => d.status !== "Current" && d.status !== "Approved",
        ).length;

        setStats([
          ["Total documents", String(docs.length), "eTMF repository"],
          ["Current / Approved", String(approved), "Controlled versions"],
          ["Pending / Draft", String(pending), "Awaiting sign-off"],
          ["Storage mode", "Browser", "Local eTMF index"],
        ]);
        setRows(
          docs.map((d) => [
            d.id,
            d.title,
            d.trialCode,
            `${d.category} • ${d.version}`,
            d.status === "Current" ? "Approved" : d.status,
          ]),
        );
        setNotice(
          "eTMF documents are persisted in browser localStorage via documentService (no dedicated backend document table in V1–V11).",
        );
      } else if (moduleKey === "audit-trail") {
        if (!canViewAuditTrail) {
          setStats([
            ["Access level", "Restricted", "ADMIN role required"],
            ["Endpoint", "/api/audit-logs", "Spring Security RBAC"],
            ["Audit retention", "Immutable", "MySQL audit_logs"],
            ["Your status", "Blocked", "403 Forbidden"],
          ]);
          setRows([]);
          setNotice(
            "Audit logs require ADMIN privileges (`GET /api/audit-logs`). Sign in as an ADMIN user to inspect the immutable audit trail.",
          );
          return;
        }

        const auditPage = await adminService.listAuditLogs({
          page: 0,
          size: 50,
        });
        const items = auditPage?.items || [];
        const successCount = items.filter(
          (a) => a.outcome === "SUCCESS",
        ).length;
        const failCount = items.filter((a) => a.outcome !== "SUCCESS").length;

        setStats([
          [
            "Total audit events",
            String(auditPage?.totalElements ?? items.length),
            "MySQL audit_logs",
          ],
          ["Loaded page", String(items.length), "Most recent 50 events"],
          ["Success outcomes", String(successCount), "Completed actions"],
          ["Failure outcomes", String(failCount), "Denied / failed calls"],
        ]);
        setRows(
          items.map((log) => [
            `AUD-${log.id}`,
            log.actorUsername || "system",
            log.action,
            `${log.entityType || "System"}${log.entityId ? ` #${log.entityId}` : ""} • ${formatDateTime(log.timestamp || log.createdAt)}`,
            log.outcome === "SUCCESS" ? "Completed" : "Open",
          ]),
        );
        setNotice(
          "Live immutable audit events retrieved from Spring Boot (`GET /api/audit-logs`).",
        );
      } else if (moduleKey === "integrations") {
        const [sbHealth, aiHealth, aiReady, modelsRes] = await Promise.all([
          analyticsService
            .getBackendHealth()
            .catch((err) => ({ _err: extractApiErrorMessage(err) })),
          aiService
            .health()
            .catch((err) => ({ _err: extractApiErrorMessage(err) })),
          aiService
            .readiness()
            .catch((err) => ({ _err: extractApiErrorMessage(err) })),
          aiService
            .getModels()
            .catch((err) => ({ _err: extractApiErrorMessage(err) })),
        ]);

        const sbUp = sbHealth?.status === "UP";
        const aiUp = aiHealth?.status === "UP";
        const readyOk = Boolean(aiReady?.ready);
        const modelCount = modelsRes?.models?.length ?? 0;

        const nextRows = [
          [
            "INT-SB",
            "Spring Boot CTMS Backend (:8080)",
            "HTTP REST + JWT",
            sbUp ? "Actuator UP" : sbHealth?._err || "Unavailable",
            sbUp ? "Connected" : "Disconnected",
          ],
          [
            "INT-AI-HEALTH",
            "FastAPI AI Microservice (:8000 /health)",
            "Spring -> FastAPI Token",
            aiUp
              ? `${aiHealth.service} v${aiHealth.version}`
              : aiHealth?._err || "Unavailable",
            aiUp ? "Connected" : "Disconnected",
          ],
          [
            "INT-AI-READY",
            "ML Model Registry & SHAP (/ready)",
            "Joblib + SHAP",
            readyOk
              ? `${aiReady.models_loaded}/${aiReady.models_total} models • SHAP ${aiReady.shap_available ? "Ready" : "Off"}`
              : aiReady?._err || "Not Ready",
            readyOk ? "Connected" : "Disconnected",
          ],
          ...(modelsRes?.models || []).map((m) => [
            `MODEL-${m.model_name.toUpperCase()}`,
            `ML Pipeline: ${m.model_name} (${m.model_version})`,
            `${m.feature_count} features`,
            m.pipeline_type || "sklearn",
            m.loaded ? "Active" : "Open",
          ]),
        ];

        const connectedCount = [sbUp, aiUp, readyOk].filter(Boolean).length;
        setStats([
          ["Core services", "3", "Backend, AI Health, Ready"],
          ["Connected", String(connectedCount), "Live verified probes"],
          ["Loaded ML models", String(modelCount), "Preserved .pkl pipelines"],
          [
            "SHAP explainer",
            aiReady?.shap_available ? "Ready" : "Off",
            "Feature attribution",
          ],
        ]);
        setRows(nextRows);
        setNotice(
          "Live connectivity probed across Spring Boot Actuator and FastAPI AI endpoints.",
        );
      } else if (moduleKey === "administration") {
        if (!canManageUsers) {
          setStats([
            ["Access level", "Restricted", "ADMIN role required"],
            ["Endpoint", "/api/users", "Spring Security RBAC"],
            ["Roles supported", "4", "ADMIN / PI / RC / VIEWER"],
            ["Your status", "Read-only", "403 Forbidden"],
          ]);
          setRows([]);
          setNotice(
            "User & role administration requires ADMIN privileges (`GET /api/users`).",
          );
          return;
        }

        const usersPage = await adminService.listUsers({ page: 0, size: 50 });
        const users = usersPage?.items || [];
        const activeCount = users.filter(
          (u) => u.status === "ACTIVE" && u.enabled,
        ).length;

        setStats([
          [
            "Total users",
            String(usersPage?.totalElements ?? users.length),
            "MySQL users table",
          ],
          ["Active users", String(activeCount), "Enabled accounts"],
          ["Roles configured", String(ROLES.length), "Full 8-role RBAC"],
          ["Auth mode", "JWT", "HS256 + Refresh Rotation"],
        ]);
        setRows(
          users.map((u) => [
            `USR-${u.id}`,
            `${u.fullName} (@${u.username})`,
            Array.isArray(u.roles) ? u.roles.join(", ") : "VIEWER",
            u.email,
            u.status === "ACTIVE" ? "Active" : u.status || "Pending",
          ]),
        );
        setNotice(
          "Live CTMS users loaded from Spring Boot (`GET /api/users`).",
        );
      }
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [
    moduleKey,
    isAdmin,
    canViewAuditTrail,
    canManageUsers,
    canViewVisits,
    canViewCausality,
  ]);

  useEffect(() => {
    setSearch("");
    setStatusFilter("All");
    setShowForm(false);
    loadModuleData();
  }, [loadModuleData]);

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      const matchesSearch = row.some((value) =>
        String(value).toLowerCase().includes(search.toLowerCase()),
      );

      const statusColumn = row[row.length - 1];
      const matchesStatus =
        statusFilter === "All" || statusColumn === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [rows, search, statusFilter]);

  if (!meta) {
    return <div className="card">Module configuration not found.</div>;
  }

  const handleCreateRecord = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      if (moduleKey === "documents") {
        await documentService.upload(docForm);
        notify.success(
          "Document saved",
          `${docForm.title} added to eTMF index`,
        );
        setDocForm({
          title: "",
          trialCode: "TRIAL_0001",
          category: "Protocol",
          version: "v1.0",
          status: "Current",
          notes: "",
        });
      } else if (moduleKey === "administration") {
        await adminService.createUser({
          username: userForm.username.trim(),
          email: userForm.email.trim(),
          fullName: userForm.fullName.trim(),
          password: userForm.password,
          roles: [userForm.role],
        });
        notify.success(
          "User created",
          `${userForm.username} provisioned as ${userForm.role}`,
        );
        setUserForm({
          username: "",
          email: "",
          fullName: "",
          password: "",
          role: "INVESTIGATOR",
        });
      }
      setShowForm(false);
      await loadModuleData();
    } catch (err) {
      notify.error("Save failed", extractApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const canAdd =
    (moduleKey === "documents" && canManageDocuments) ||
    (moduleKey === "administration" && canManageUsers);

  return (
    <div className="module-workspace">
      <PageHeader
        kicker={meta.kicker}
        title={meta.title}
        subtitle={meta.description}
        actions={
          <>
            {moduleKey === "administration" && canManageUsers && (
              <Link to="/role-management" className="btn btn-teal">
                <UserCheck size={15} />
                <span>Role Approvals</span>
              </Link>
            )}
            {canAdd && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShowForm(true)}
              >
                <Plus size={15} />
                <span>
                  {moduleKey === "administration"
                    ? "Create user"
                    : "Add document"}
                </span>
              </button>
            )}

            <button
              type="button"
              className="btn btn-secondary"
              onClick={loadModuleData}
              disabled={loading}
            >
              <RefreshCw size={15} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => exportCSV(meta.columns, filteredRows, moduleKey)}
              disabled={filteredRows.length === 0}
            >
              <Download size={15} />
              <span>Export CSV</span>
            </button>
          </>
        }
      />

      {notice && (
        <div className="module-demo-notice">
          <Activity size={16} />
          <span>{notice}</span>
        </div>
      )}

      <ErrorMessage message={error} onRetry={loadModuleData} />

      <div className="module-stat-grid">
        {stats.map(([label, value, caption]) => (
          <div className="module-stat-card" key={label}>
            <div className="module-stat-top">
              <span>{label}</span>
              <Icon size={18} />
            </div>
            <strong>{value}</strong>
            <small>{caption}</small>
          </div>
        ))}
      </div>

      {loading ? (
        <Loading text={`Loading ${meta.title}...`} />
      ) : (
        <section className="card module-table-card">
          <div className="module-table-heading">
            <div>
              <h3>{meta.title} Records</h3>
              <p>
                Live operational records synced on{" "}
                {formatDate(new Date().toISOString())}.
              </p>
            </div>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setSearch("");
                setStatusFilter("All");
              }}
            >
              <RefreshCw size={14} />
              Reset filters
            </button>
          </div>

          <div className="module-toolbar">
            <div className="module-search">
              <Search size={16} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search records..."
              />
            </div>

            <select
              className="form-select module-status-filter"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All">All statuses</option>
              {[...new Set(rows.map((row) => row[row.length - 1]))]
                .filter(Boolean)
                .map((status) => (
                  <option value={status} key={status}>
                    {status}
                  </option>
                ))}
            </select>
          </div>

          <div className="module-table-scroll">
            <table className="module-table">
              <thead>
                <tr>
                  {meta.columns.map((column) => (
                    <th key={column}>{column}</th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filteredRows.length > 0 ? (
                  filteredRows.map((row, index) => (
                    <tr key={`${row[0]}-${index}`}>
                      {row.map((value, cellIndex) => (
                        <td key={cellIndex}>
                          {cellIndex === row.length - 1 ? (
                            <span
                              className={`module-status ${String(value).toLowerCase().replaceAll(" ", "-")}`}
                            >
                              {value}
                            </span>
                          ) : (
                            value
                          )}
                        </td>
                      ))}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={meta.columns.length}>
                      <div className="module-empty">
                        No matching records found.
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="module-table-footer">
            Showing {filteredRows.length} of {rows.length} records
          </div>
        </section>
      )}

      {showForm && (
        <div
          className="module-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowForm(false);
          }}
        >
          <div className="module-modal">
            <div className="module-modal-header">
              <div>
                <h3>
                  {moduleKey === "administration"
                    ? "Provision CTMS User"
                    : "Add eTMF Document"}
                </h3>
                <p>{meta.title}</p>
              </div>
              <button
                type="button"
                className="module-close-button"
                onClick={() => setShowForm(false)}
                aria-label="Close form"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleCreateRecord}>
              {moduleKey === "administration" ? (
                <>
                  <div className="form-field">
                    <label className="form-label">Username</label>
                    <input
                      className="form-input mono"
                      required
                      minLength={3}
                      value={userForm.username}
                      onChange={(e) =>
                        setUserForm((p) => ({ ...p, username: e.target.value }))
                      }
                      placeholder="investigator2"
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Full Name</label>
                    <input
                      className="form-input"
                      required
                      value={userForm.fullName}
                      onChange={(e) =>
                        setUserForm((p) => ({ ...p, fullName: e.target.value }))
                      }
                      placeholder="Dr. Meera Kulkarni"
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-input"
                      required
                      value={userForm.email}
                      onChange={(e) =>
                        setUserForm((p) => ({ ...p, email: e.target.value }))
                      }
                      placeholder="meera@ayutrack.org"
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Password (min 8 chars)</label>
                    <input
                      type="password"
                      className="form-input"
                      required
                      minLength={8}
                      value={userForm.password}
                      onChange={(e) =>
                        setUserForm((p) => ({ ...p, password: e.target.value }))
                      }
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Role</label>
                    <select
                      className="form-select"
                      value={userForm.role}
                      onChange={(e) =>
                        setUserForm((p) => ({ ...p, role: e.target.value }))
                      }
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {ROLE_LABELS[r] || r} ({r})
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div className="form-field">
                    <label className="form-label">Document Title</label>
                    <input
                      className="form-input"
                      required
                      value={docForm.title}
                      onChange={(e) =>
                        setDocForm((p) => ({ ...p, title: e.target.value }))
                      }
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Trial Code</label>
                    <input
                      className="form-input mono"
                      required
                      value={docForm.trialCode}
                      onChange={(e) =>
                        setDocForm((p) => ({ ...p, trialCode: e.target.value }))
                      }
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Category</label>
                    <input
                      className="form-input"
                      required
                      value={docForm.category}
                      onChange={(e) =>
                        setDocForm((p) => ({ ...p, category: e.target.value }))
                      }
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Version</label>
                    <input
                      className="form-input mono"
                      required
                      value={docForm.version}
                      onChange={(e) =>
                        setDocForm((p) => ({ ...p, version: e.target.value }))
                      }
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={docForm.status}
                      onChange={(e) =>
                        setDocForm((p) => ({ ...p, status: e.target.value }))
                      }
                    >
                      <option value="Current">Current</option>
                      <option value="Pending signature">
                        Pending signature
                      </option>
                      <option value="Draft">Draft</option>
                    </select>
                  </div>
                </>
              )}

              <div className="module-modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
