import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Shield, Stethoscope, ClipboardList, Eye, AlertCircle } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../context/NotificationContext';
import { ROLE_LABELS, ROLE_SCOPES } from '../../utils/constants';
import { extractApiErrorMessage, isRequired, isValidEmail } from '../../utils/validators';
import './Login.css';

const ROLE_CARDS = [
  { key: 'ADMIN', code: 'AD', icon: Shield },
  { key: 'INVESTIGATOR', code: 'PI', icon: Stethoscope },
  { key: 'RESEARCH_COORDINATOR', code: 'RC', icon: ClipboardList },
  { key: 'VIEWER', code: 'VW', icon: Eye },
];

export default function Login() {
  const { isAuthenticated, login, register } = useAuth();
  const { notify } = useNotifications();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    username: '',
    email: '',
    fullName: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isRequired(form.username) || !isRequired(form.password)) {
      setError('Username and password are required.');
      return;
    }

    if (mode === 'register') {
      if (form.username.trim().length < 3) {
        setError('Username must be at least 3 characters.');
        return;
      }
      if (!isValidEmail(form.email)) {
        setError('Please enter a valid work email address.');
        return;
      }
      if (!isRequired(form.fullName)) {
        setError('Full name is required.');
        return;
      }
      if (form.password.length < 8) {
        setError('Password must be at least 8 characters.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await login(form.username.trim(), form.password);
        notify.success('Workspace unlocked', `Signed in as ${res.user?.fullName || res.user?.username}`);
      } else {
        const res = await register({
          username: form.username.trim(),
          email: form.email.trim(),
          fullName: form.fullName.trim(),
          password: form.password,
        });
        notify.success('Account created', `Registered as ${res.user?.username} (VIEWER)`);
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
      <div className="login-header">
        <h2 className="login-title">
          {mode === 'login' ? 'Sign in to workspace' : 'Create researcher account'}
        </h2>
        <p className="login-subtitle">
          {mode === 'login'
            ? 'Authenticate with your AyuTrack CTMS credentials — modules and actions adapt to your assigned role.'
            : 'New self-registered accounts are provisioned with read-only VIEWER access.'}
        </p>
      </div>

      <div className="login-card">
        <div className="login-mode-tabs">
          <button
            type="button"
            className={`login-mode-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Sign in
          </button>
          <button
            type="button"
            className={`login-mode-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Register (Viewer)
          </button>
        </div>

        {error && (
          <div className="login-error" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label className="form-label" htmlFor="login-username">
              Username
            </label>
            <input
              id="login-username"
              type="text"
              className="form-input"
              placeholder="e.g. investigator1"
              autoComplete="username"
              value={form.username}
              onChange={(e) => updateField('username', e.target.value)}
            />
          </div>

          {mode === 'register' && (
            <>
              <div className="form-field">
                <label className="form-label" htmlFor="login-fullname">
                  Full name
                </label>
                <input
                  id="login-fullname"
                  type="text"
                  className="form-input"
                  placeholder="Dr. Ananya Rao"
                  value={form.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                />
              </div>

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
                  onChange={(e) => updateField('email', e.target.value)}
                />
              </div>
            </>
          )}

          <div className="form-field">
            <label className="form-label" htmlFor="login-password">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              className="form-input"
              placeholder="Enter your password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={form.password}
              onChange={(e) => updateField('password', e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary login-submit-btn" disabled={submitting}>
            {submitting
              ? 'Authenticating...'
              : mode === 'login'
              ? 'Enter workspace'
              : 'Create account & sign in'}
          </button>
        </form>
      </div>

      <div className="login-roles-card">
        <div className="login-roles-heading">Role-based access scopes</div>
        <div className="login-roles-list">
          {ROLE_CARDS.map(({ key, code }) => (
            <div key={key} className="login-role-row">
              <span className="login-role-avatar">{code}</span>
              <div className="login-role-copy">
                <div className="login-role-name">{ROLE_LABELS[key]}</div>
                <div className="login-role-desc">{ROLE_SCOPES[key]}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="login-disclaimer">
        Synthetic &amp; clinical decision-support platform. AI risk scores and compliance alerts require
        expert clinical review and are not autonomous regulatory determinations.
      </div>
    </AuthLayout>
  );
}
