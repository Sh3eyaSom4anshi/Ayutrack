import { apiClient, buildQuery } from './apiClient';

/**
 * Compliance aggregates live CTMS signals (protocol deviations, overdue visits,
 * SAE reporting deadlines, and audit logs when permitted) to evaluate GCP & NDCT readiness.
 */
export const complianceService = {
  async fetchComplianceSnapshot({
    canViewVisits = false,
    canViewCausality = false,
    canViewAuditTrail = false,
  } = {}) {
    const [trialsPage, visitsPage, saesPage, causalityPage, auditPage] = await Promise.all([
      apiClient.get(`/api/trials${buildQuery({ page: 0, size: 100 })}`).catch(() => ({ items: [] })),
      canViewVisits
        ? apiClient.get(`/api/visits${buildQuery({ page: 0, size: 100 })}`).catch(() => ({ items: [] }))
        : Promise.resolve({ items: [] }),
      apiClient.get(`/api/adverse-events${buildQuery({ page: 0, size: 100 })}`).catch(() => ({ items: [] })),
      canViewCausality
        ? apiClient.get(`/api/causality-assessments${buildQuery({ page: 0, size: 100 })}`).catch(() => ({ items: [] }))
        : Promise.resolve({ items: [] }),
      canViewAuditTrail
        ? apiClient.get(`/api/audit-logs${buildQuery({ page: 0, size: 50 })}`).catch(() => null)
        : Promise.resolve(null),
    ]);

    return {
      trials: trialsPage?.items || [],
      visits: visitsPage?.items || [],
      adverseEvents: saesPage?.items || [],
      causalityAssessments: causalityPage?.items || [],
      auditLogs: auditPage?.items || [],
    };
  },
};
