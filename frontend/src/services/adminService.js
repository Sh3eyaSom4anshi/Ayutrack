import { apiClient, buildQuery } from './apiClient';

const ALERT_RULES_STORAGE_KEY = 'ayutrack_alert_rules_v1';

const DEFAULT_ALERT_RULES = [
  {
    id: 'RULE-01',
    name: 'SAE Expedited Reporting Deadline',
    category: 'Pharmacovigilance',
    condition: 'Serious AE not submitted within 7 calendar days of awareness',
    threshold: '7 days',
    severity: 'critical',
    ownerRole: 'INVESTIGATOR',
    enabled: true,
  },
  {
    id: 'RULE-02',
    name: 'High SAE ML Risk Triage',
    category: 'AI Safety Signal',
    condition: 'safety_signal_v3 predicted riskScore >= 70',
    threshold: 'Risk >= 70',
    severity: 'critical',
    ownerRole: 'INVESTIGATOR',
    enabled: true,
  },
  {
    id: 'RULE-03',
    name: 'Trial Enrollment Shortfall Alert',
    category: 'Recruitment',
    condition: 'Actual enrollment lags planned participants by > 25%',
    threshold: '25% lag',
    severity: 'high',
    ownerRole: 'RESEARCH_COORDINATOR',
    enabled: true,
  },
  {
    id: 'RULE-04',
    name: 'Overdue Visit Window Breach',
    category: 'Visits & Retention',
    condition: 'Participant visit remains OVERDUE or MISSED > 14 days',
    threshold: '14 days',
    severity: 'high',
    ownerRole: 'RESEARCH_COORDINATOR',
    enabled: true,
  },
  {
    id: 'RULE-05',
    name: 'Protocol Deviation Spike',
    category: 'Compliance',
    condition: 'Trial protocolDeviations >= 5 in active phase',
    threshold: '>= 5 deviations',
    severity: 'medium',
    ownerRole: 'ADMIN',
    enabled: true,
  },
  {
    id: 'RULE-06',
    name: 'Site Quality Score Watchlist',
    category: 'Monitoring',
    condition: 'Research site qualityScore drops below 0.75',
    threshold: '< 0.75',
    severity: 'medium',
    ownerRole: 'RESEARCH_COORDINATOR',
    enabled: true,
  },
];

export const adminService = {
  listUsers(params = {}) {
    return apiClient.get(`/api/users${buildQuery(params)}`);
  },

  getUser(id) {
    return apiClient.get(`/api/users/${id}`);
  },

  createUser(payload) {
    return apiClient.post('/api/users', payload);
  },

  updateUser(id, payload) {
    return apiClient.put(`/api/users/${id}`, payload);
  },

  updateUserStatus(id, payload) {
    return apiClient.patch(`/api/users/${id}/status`, payload);
  },

  getUserAssignments(id) {
    return apiClient.get(`/api/users/${id}/assignments`);
  },

  updateUserAssignments(id, payload) {
    return apiClient.put(`/api/users/${id}/assignments`, payload);
  },

  listRoleRequests(params = {}) {
    return apiClient.get(`/api/role-requests${buildQuery(params)}`);
  },

  getRoleRequestSummary() {
    return apiClient.get('/api/role-requests/summary');
  },

  approveRoleRequest(id, reviewComments = '') {
    return apiClient.post(`/api/role-requests/${id}/approve`, {
      reviewComments: reviewComments?.trim() || null,
    });
  },

  rejectRoleRequest(id, reviewComments = '') {
    return apiClient.post(`/api/role-requests/${id}/reject`, {
      reviewComments: reviewComments?.trim() || null,
    });
  },

  getMyRoleRequests() {
    return apiClient.get('/api/role-requests/my');
  },

  submitRoleRequest(requestedRole) {
    return apiClient.post('/api/role-requests', { requestedRole });
  },

  listAuditLogs(params = {}) {
    return apiClient.get(`/api/audit-logs${buildQuery(params)}`);
  },

  getAlertRules() {
    try {
      const raw = localStorage.getItem(ALERT_RULES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_ALERT_RULES;
  },

  saveAlertRules(rules) {
    try {
      localStorage.setItem(ALERT_RULES_STORAGE_KEY, JSON.stringify(rules));
    } catch {
      // ignore
    }
    return rules;
  },
};
