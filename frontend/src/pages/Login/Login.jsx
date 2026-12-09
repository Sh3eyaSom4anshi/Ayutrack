import React, { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Eye,
  EyeOff,
  Info,
  Lock,
  ShieldCheck,
} from "lucide-react";

import AuthLayout from "../../layouts/AuthLayout";
import { useAuth } from "../../hooks/useAuth";
import { useNotifications } from "../../context/NotificationContext";
import { ROLE_LABELS, ROLE_SCOPES } from "../../utils/constants";
import {
  extractApiErrorMessage,
  isRequired,
  isValidEmail,
} from "../../utils/validators";

import "./Login.css";

const PERMITTED_REGISTRATION_ROLES = [
  { value: "VIEWER", label: "Viewer — Immediate read-only access" },
  { value: "INVESTIGATOR", label: "Principal Investigator" },
  { value: "RESEARCH_COORDINATOR", label: "Study Coordinator" },
  { value: "CLINICAL_MONITOR", label: "Clinical Monitor" },
  { value: "ETHICS_COMMITTEE", label: "Ethics Committee" },
  { value: "PHARMACOVIGILANCE", label: "Pharmacovigilance" },
  { value: "REGULATOR", label: "Regulator" },
];

export default function Login() {
  const { isAuthenticated, login, register } = useAuth();
  const { notify } = useNotifications();

  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from?.pathname || "/dashboard";

  const [mode, setMode] = useState("login");
  const [requestedRole, setRequestedRole] = useState("VIEWER");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [form, setForm] = useState({
    username: "",
    email: "",
    fullName: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const updateField = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
    setError("");
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
    setShowPassword(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!isRequired(form.username) || !isRequired(form.password)) {
      setError(
        mode === "login"
          ? "Username or work email and password are required."
          : "Username and password are required."
      );
      return;
    }

    if (mode === "register") {
      if (!isRequired(form.fullName)) {
        setError("Please enter your full name.");
        return;
      }

      if (form.username.trim().length < 3) {
        setError("Username must contain at least 3 characters.");
        return;
      }

      if (!isValidEmail(form.email)) {
        setError("Please enter a valid work email address.");
        return;
      }

      if (form.password.length < 8) {
        setError("Password must contain at least 8 characters.");
        return;
      }

      if (!PERMITTED_REGISTRATION_ROLES.some((r) => r.value === requestedRole)) {
        setError("Please select a valid access role.");
        return;
      }
    }

    setSubmitting(true);

    try {
      if (mode === "login") {
        const response = await login(
          form.username.trim(),
          form.password,
          rememberMe
        );

        notify.success(
          "Workspace unlocked",
          `Welcome ${response.user?.fullName || response.user?.username}`
        );
      } else {
        await register({
          username: form.username.trim(),
          email: form.email.trim(),
          fullName: form.fullName.trim(),
          password: form.password,
          requestedRole,
        });

        if (requestedRole === "VIEWER") {
          notify.success("Account created", "Your Viewer workspace is ready.");
        } else {
          notify.success(
            "Role request submitted",
            `Initial Viewer access granted. Your ${ROLE_LABELS[requestedRole]} request is awaiting administrator approval.`
          );
        }
      }

      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(extractApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <div className="login-panel-card">
        <div className="login-header">
          <div className="login-badge">
            <ShieldCheck size={14} />
            <span>AyuTrack Secure Workspace</span>
          </div>
          <h2 className="login-title">
            {mode === "login" ? "Sign in to workspace" : "Create your account"}
          </h2>
          <p className="login-subtitle">
            {mode === "login"
              ? "Authenticate with your username or work email to access role-scoped clinical workflows."
              : "Register your institutional account and request the role aligned with your clinical responsibilities."}
          </p>
        </div>

        <div className="login-mode-tabs" role="tablist" aria-label="Authentication mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={`login-mode-tab ${mode === "login" ? "active" : ""}`}
            onClick={() => switchMode("login")}
          >
            Sign in
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            className={`login-mode-tab ${mode === "register" ? "active" : ""}`}
            onClick={() => switchMode("register")}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="login-error" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          {mode === "register" && (
            <div className="form-field">
              <label className="form-label" htmlFor="login-fullname">
                Full name
              </label>
              <input
                id="login-fullname"
                type="text"
                className="form-input"
                placeholder="Dr. Ananya Rao"
                autoComplete="name"
                value={form.fullName}
                onChange={(e) => updateField("fullName", e.target.value)}
              />
            </div>
          )}

          <div className="form-field">
            <label className="form-label" htmlFor="login-username">
              {mode === "login" ? "Username or work email" : "Username"}
            </label>
            <input
              id="login-username"
              type="text"
              className="form-input"
              placeholder={
                mode === "login"
                  ? "Enter username or work email"
                  : "Choose a username (min 3 chars)"
              }
              autoComplete="username"
              value={form.username}
              onChange={(e) => updateField("username", e.target.value)}
            />
          </div>

          {mode === "register" && (
            <div className="form-field">
              <label className="form-label" htmlFor="login-email">
                Work email
              </label>
              <input
                id="login-email"
                type="email"
                className="form-input"
                placeholder="researcher@institute.org"
                autoComplete="email"
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
              />
            </div>
          )}

          <div className="form-field">
            <label className="form-label" htmlFor="login-password">
              Password
            </label>
            <div className="login-password-wrap">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                className="form-input login-password-input"
                placeholder={
                  mode === "register"
                    ? "Minimum 8 characters"
                    : "Enter your password"
                }
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                value={form.password}
                onChange={(e) => updateField("password", e.target.value)}
              />
              <button
                type="button"
                className="login-password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {mode === "login" && (
            <div className="login-options-row">
              <label className="login-remember-label">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me on this device</span>
              </label>
            </div>
          )}

          {mode === "register" && (
            <div className="form-field">
              <label className="form-label" htmlFor="requested-role">
                Requested role
              </label>
              <select
                id="requested-role"
                className="form-select"
                value={requestedRole}
                onChange={(e) => {
                  setRequestedRole(e.target.value);
                  setError("");
                }}
              >
                {PERMITTED_REGISTRATION_ROLES.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>

              <div
                className={`role-approval-callout ${
                  requestedRole === "VIEWER" ? "immediate" : "pending"
                }`}
              >
                <Info size={15} />
                <div>
                  {requestedRole === "VIEWER" ? (
                    <span>
                      <strong>Immediate Viewer access:</strong> View general trial
                      portfolio summaries right away.
                    </span>
                  ) : (
                    <span>
                      <strong>Administrator approval required:</strong> Your
                      account initially receives <strong>Viewer</strong>{" "}
                      permissions. {ROLE_LABELS[requestedRole]} privileges
                      activate only after administrator review.
                    </span>
                  )}
                  <div className="role-scope-preview">
                    {ROLE_SCOPES[requestedRole]}
                  </div>
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            className="login-submit-btn"
            disabled={submitting}
          >
            <Lock size={15} />
            <span>
              {submitting
                ? "Authenticating..."
                : mode === "login"
                  ? "Sign in"
                  : "Create account & continue"}
            </span>
          </button>
        </form>
      </div>

      <p className="login-disclaimer">
        Administrator accounts cannot self-register. Synthetic clinical research
        datasets are used for decision-support demonstration and require expert
        review.
      </p>
    </AuthLayout>
  );
}
