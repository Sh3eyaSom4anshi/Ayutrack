import React, { useMemo, useState } from "react";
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
  BarChart3,
  History,
  Share2,
  Settings,
  X,
} from "lucide-react";

import PageHeader from "../../components/common/PageHeader";
import { useNotifications } from "../../context/NotificationContext";
import "./ModuleWorkspace.css";

const MODULES = {
  compliance: {
    title: "Compliance Management",
    kicker: "REGULATORY GOVERNANCE",
    description:
      "Monitor regulatory obligations, ethics approvals, GCP compliance and study documentation.",
    icon: ShieldCheck,
    stats: [
      ["Total requirements", "128"],
      ["Compliant", "104"],
      ["Under review", "16"],
      ["Overdue", "8"],
    ],
    columns: ["Requirement ID", "Requirement", "Category", "Owner", "Status"],
    rows: [
      [
        "CMP-001",
        "Ethics committee approval",
        "Ethics",
        "Dr. Sharma",
        "Compliant",
      ],
      [
        "CMP-002",
        "Clinical trial registration",
        "Regulatory",
        "Research Team",
        "Under Review",
      ],
      [
        "CMP-003",
        "Investigator training records",
        "GCP",
        "Site Manager",
        "Overdue",
      ],
      [
        "CMP-004",
        "Informed consent documentation",
        "Ethics",
        "Coordinator",
        "Compliant",
      ],
    ],
    formFields: ["Requirement", "Category", "Owner", "Status"],
  },

  "data-quality": {
    title: "Data Quality Management",
    kicker: "DATA GOVERNANCE",
    description:
      "Review data completeness, identify discrepancies and track resolution of clinical data queries.",
    icon: Database,
    stats: [
      ["Total records", "2,480"],
      ["Validated", "2,210"],
      ["Open queries", "184"],
      ["Critical issues", "12"],
    ],
    columns: ["Query ID", "Description", "Study", "Assigned To", "Status"],
    rows: [
      [
        "DQ-001",
        "Missing participant assessment",
        "AYU-2026-01",
        "Coordinator",
        "Open",
      ],
      [
        "DQ-002",
        "Inconsistent visit date",
        "AYU-2026-02",
        "Data Manager",
        "In Review",
      ],
      [
        "DQ-003",
        "Incomplete laboratory result",
        "AYU-2026-01",
        "Investigator",
        "Resolved",
      ],
    ],
    formFields: ["Description", "Study", "Assigned To", "Status"],
  },

  monitoring: {
    title: "Clinical Monitoring",
    kicker: "SITE OVERSIGHT",
    description:
      "Manage monitoring visits, site findings, corrective actions and monitoring progress.",
    icon: Eye,
    stats: [
      ["Active sites", "24"],
      ["Visits scheduled", "18"],
      ["Open findings", "32"],
      ["CAPA pending", "9"],
    ],
    columns: ["Monitoring ID", "Site", "Visit Type", "Monitor", "Status"],
    rows: [
      [
        "MON-001",
        "Pune Research Centre",
        "On-site",
        "A. Kulkarni",
        "Scheduled",
      ],
      ["MON-002", "Mumbai Clinical Unit", "Remote", "R. Patil", "Completed"],
      [
        "MON-003",
        "Nashik Ayurveda Centre",
        "On-site",
        "S. Joshi",
        "In Progress",
      ],
    ],
    formFields: ["Site", "Visit Type", "Monitor", "Status"],
  },

  documents: {
    title: "Document Management",
    kicker: "ELECTRONIC TRIAL MASTER FILE",
    description:
      "Organize clinical trial documents, track versions and monitor document review status.",
    icon: FileText,
    stats: [
      ["Total documents", "856"],
      ["Approved", "712"],
      ["Under review", "96"],
      ["Expiring soon", "48"],
    ],
    columns: ["Document ID", "Document Name", "Category", "Version", "Status"],
    rows: [
      ["DOC-001", "Study Protocol", "Protocol", "v2.0", "Approved"],
      ["DOC-002", "Informed Consent Form", "Consent", "v1.2", "Under Review"],
      ["DOC-003", "Investigator Brochure", "Reference", "v3.0", "Approved"],
    ],
    formFields: ["Document Name", "Category", "Version", "Status"],
  },

  analytics: {
    title: "Research Analytics",
    kicker: "INTELLIGENCE & INSIGHTS",
    description:
      "Explore clinical trial performance, enrollment trends, safety indicators and research insights.",
    icon: BarChart3,
    stats: [
      ["Active studies", "18"],
      ["Participants enrolled", "1,240"],
      ["Average enrollment", "78%"],
      ["Risk indicators", "7"],
    ],
    columns: [
      "Analysis ID",
      "Analysis Name",
      "Study",
      "Generated On",
      "Status",
    ],
    rows: [
      [
        "AN-001",
        "Enrollment Forecast",
        "AYU-2026-01",
        "08 Dec 2026",
        "Available",
      ],
      [
        "AN-002",
        "Trial Delay Prediction",
        "AYU-2026-02",
        "07 Dec 2026",
        "Available",
      ],
      [
        "AN-003",
        "Safety Signal Analysis",
        "AYU-2026-01",
        "06 Dec 2026",
        "Processing",
      ],
    ],
    formFields: ["Analysis Name", "Study", "Status"],
  },

  "audit-trail": {
    title: "Audit Trail",
    kicker: "SYSTEM TRACEABILITY",
    description:
      "Review recorded system activities, user actions and security-related events.",
    icon: History,
    stats: [
      ["Total events", "12,840"],
      ["Today", "248"],
      ["User activities", "196"],
      ["Security events", "4"],
    ],
    columns: ["Event ID", "User", "Action", "Module", "Timestamp"],
    rows: [
      ["AUD-001", "admin", "User login", "Authentication", "08 Dec 2026 09:20"],
      [
        "AUD-002",
        "investigator1",
        "Updated study",
        "Clinical Trials",
        "08 Dec 2026 09:14",
      ],
      [
        "AUD-003",
        "coordinator1",
        "Viewed participant",
        "Participants",
        "08 Dec 2026 08:55",
      ],
    ],
    formFields: [],
  },

  integrations: {
    title: "System Integrations",
    kicker: "CONNECTED SERVICES",
    description:
      "Monitor connections with external services, APIs and research infrastructure.",
    icon: Share2,
    stats: [
      ["Total integrations", "8"],
      ["Connected", "6"],
      ["Disconnected", "1"],
      ["Attention required", "1"],
    ],
    columns: ["Integration ID", "Service", "Type", "Last Sync", "Status"],
    rows: [
      ["INT-001", "Spring Boot API", "REST API", "08 Dec 2026", "Connected"],
      ["INT-002", "AI Inference Engine", "FastAPI", "08 Dec 2026", "Connected"],
      [
        "INT-003",
        "External Research API",
        "REST API",
        "07 Dec 2026",
        "Disconnected",
      ],
    ],
    formFields: ["Service", "Type", "Status"],
  },

  administration: {
    title: "Administration",
    kicker: "SYSTEM CONFIGURATION",
    description:
      "Manage user access, roles, system configuration and administrative settings.",
    icon: Settings,
    stats: [
      ["Total users", "42"],
      ["Active users", "38"],
      ["Pending users", "3"],
      ["Roles configured", "4"],
    ],
    columns: ["User ID", "Name", "Role", "Email", "Status"],
    rows: [
      [
        "USR-001",
        "System Administrator",
        "ADMIN",
        "admin@example.org",
        "Active",
      ],
      [
        "USR-002",
        "Dr. Ananya Sharma",
        "INVESTIGATOR",
        "ananya@example.org",
        "Active",
      ],
      [
        "USR-003",
        "Research Coordinator",
        "RESEARCH_COORDINATOR",
        "research@example.org",
        "Pending",
      ],
    ],
    formFields: ["Name", "Role", "Email", "Status"],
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
  const config = MODULES[moduleKey];
  const { notify } = useNotifications();

  const [rows, setRows] = useState(() =>
    config ? config.rows.map((row) => [...row]) : [],
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({});

  const Icon = config?.icon || Activity;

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

  if (!config) {
    return <div className="card">Module configuration not found.</div>;
  }

  const handleSubmit = (event) => {
    event.preventDefault();

    const newRow = config.formFields.map(
      (field) => form[field] || "Not specified",
    );

    const record = [
      `${moduleKey.toUpperCase().slice(0, 3)}-${String(rows.length + 1).padStart(3, "0")}`,
      ...newRow,
    ];

    setRows((previous) => [...previous, record]);
    setForm({});
    setShowForm(false);

    notify.success(
      "Draft record added",
      "This record is currently stored in local page state only.",
    );
  };

  return (
    <div className="module-workspace">
      <PageHeader
        kicker={config.kicker}
        title={config.title}
        subtitle={config.description}
        actions={
          <>
            {config.formFields.length > 0 && (
              <button
                className="btn btn-primary"
                onClick={() => setShowForm(true)}
              >
                <Plus size={15} />
                Add record
              </button>
            )}

            <button
              className="btn btn-secondary"
              onClick={() => exportCSV(config.columns, filteredRows, moduleKey)}
            >
              <Download size={15} />
              Export CSV
            </button>
          </>
        }
      />

      <div className="module-demo-notice">
        <Activity size={16} />
        <span>
          Demonstration workspace: displayed sample data and newly added records
          are not yet connected to the backend.
        </span>
      </div>

      <div className="module-stat-grid">
        {config.stats.map(([label, value], index) => (
          <div className="module-stat-card" key={label}>
            <div className="module-stat-top">
              <span>{label}</span>
              <Icon size={18} />
            </div>
            <strong>{value}</strong>
            <small>
              {index === 0 ? "Workspace overview" : "Illustrative sample"}
            </small>
          </div>
        ))}
      </div>

      <section className="card module-table-card">
        <div className="module-table-heading">
          <div>
            <h3>{config.title} Records</h3>
            <p>Review and manage available workspace records.</p>
          </div>

          <button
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
                {config.columns.map((column) => (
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
                  <td colSpan={config.columns.length}>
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
                <h3>Add new record</h3>
                <p>{config.title}</p>
              </div>
              <button
                className="module-close-button"
                onClick={() => setShowForm(false)}
                aria-label="Close form"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {config.formFields.map((field) => (
                <div className="form-field" key={field}>
                  <label className="form-label">{field}</label>

                  {field === "Status" ? (
                    <select
                      className="form-select"
                      required
                      value={form[field] || ""}
                      onChange={(event) =>
                        setForm((previous) => ({
                          ...previous,
                          [field]: event.target.value,
                        }))
                      }
                    >
                      <option value="">Select status</option>
                      <option>Active</option>
                      <option>Pending</option>
                      <option>Under Review</option>
                      <option>Completed</option>
                      <option>Open</option>
                    </select>
                  ) : (
                    <input
                      className="form-input"
                      required
                      value={form[field] || ""}
                      onChange={(event) =>
                        setForm((previous) => ({
                          ...previous,
                          [field]: event.target.value,
                        }))
                      }
                    />
                  )}
                </div>
              ))}

              <div className="module-modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="btn btn-primary">
                  Save draft record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
