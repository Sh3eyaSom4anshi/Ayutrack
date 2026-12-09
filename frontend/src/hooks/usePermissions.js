import { useMemo } from 'react';
import { useAuth } from './useAuth';

export const ROLE_ALLOWED_ROUTES = {
  ADMIN: [
    '/dashboard',
    '/trials',
    '/sites',
    '/participants',
    '/visits',
    '/pharmacovigilance',
    '/compliance',
    '/data-quality',
    '/monitoring',
    '/documents',
    '/analytics',
    '/audit-trail',
    '/integrations',
    '/administration',
    '/role-management',
    '/ai-risk-prediction',
    '/shap-explainability',
    '/digital-twin',
  ],
  INVESTIGATOR: [
    '/dashboard',
    '/trials',
    '/sites',
    '/participants',
    '/visits',
    '/pharmacovigilance',
    '/documents',
    '/analytics',
    '/ai-risk-prediction',
    '/shap-explainability',
    '/digital-twin',
  ],
  RESEARCH_COORDINATOR: [
    '/dashboard',
    '/trials',
    '/sites',
    '/participants',
    '/visits',
    '/documents',
    '/ai-risk-prediction',
    '/digital-twin',
  ],
  CLINICAL_MONITOR: [
    '/dashboard',
    '/trials',
    '/sites',
    '/visits',
    '/compliance',
    '/data-quality',
    '/monitoring',
    '/documents',
  ],
  ETHICS_COMMITTEE: [
    '/dashboard',
    '/trials',
    '/compliance',
    '/documents',
  ],
  PHARMACOVIGILANCE: [
    '/dashboard',
    '/pharmacovigilance',
    '/documents',
    '/analytics',
    '/ai-risk-prediction',
    '/shap-explainability',
  ],
  REGULATOR: [
    '/dashboard',
    '/trials',
    '/pharmacovigilance',
    '/compliance',
    '/documents',
    '/audit-trail',
  ],
  VIEWER: [
    '/dashboard',
    '/trials',
  ],
};

export function usePermissions() {
  const { user } = useAuth();

  return useMemo(() => {
    const rawRoles = Array.isArray(user?.roles) && user.roles.length > 0 ? user.roles : ['VIEWER'];
    const roles = new Set(rawRoles);

    const isAdmin = roles.has('ADMIN');
    const isInvestigator = roles.has('INVESTIGATOR');
    const isCoordinator = roles.has('RESEARCH_COORDINATOR');
    const isClinicalMonitor = roles.has('CLINICAL_MONITOR');
    const isEthicsCommittee = roles.has('ETHICS_COMMITTEE');
    const isPharmacovigilance = roles.has('PHARMACOVIGILANCE');
    const isRegulator = roles.has('REGULATOR');
    const isViewer =
      !isAdmin &&
      !isInvestigator &&
      !isCoordinator &&
      !isClinicalMonitor &&
      !isEthicsCommittee &&
      !isPharmacovigilance &&
      !isRegulator;

    const allowedRoutes = new Set();
    rawRoles.forEach((role) => {
      const routes = ROLE_ALLOWED_ROUTES[role] || ROLE_ALLOWED_ROUTES.VIEWER;
      routes.forEach((r) => allowedRoutes.add(r));
    });

    const primaryRole =
      rawRoles.find((r) => r !== 'VIEWER') || rawRoles[0] || 'VIEWER';

    const canAccessRoute = (path) => allowedRoutes.has(path);

    return {
      roles: Array.from(roles),
      primaryRole,
      allowedRoutes,
      canAccessRoute,
      isAdmin,
      isInvestigator,
      isCoordinator,
      isClinicalMonitor,
      isEthicsCommittee,
      isPharmacovigilance,
      isRegulator,
      isViewer,

      // Clinical Trials
      canViewTrials: true,
      canManageTrials: isAdmin || isCoordinator,
      canDeleteTrials: isAdmin,

      // Research Sites
      canViewSites: isAdmin || isInvestigator || isCoordinator || isClinicalMonitor || isRegulator,
      canManageSites: isAdmin || isCoordinator,
      canDeleteSites: isAdmin,

      // Participants
      canViewParticipants: isAdmin || isInvestigator || isCoordinator || isClinicalMonitor || isPharmacovigilance,
      canManageParticipants: isAdmin || isInvestigator || isCoordinator,

      // Visits
      canViewVisits: isAdmin || isInvestigator || isCoordinator || isClinicalMonitor,
      canManageVisits: isAdmin || isInvestigator || isCoordinator,

      // Safety & Causality
      canViewSafetyEvents:
        isAdmin ||
        isInvestigator ||
        isCoordinator ||
        isClinicalMonitor ||
        isEthicsCommittee ||
        isPharmacovigilance ||
        isRegulator,
      canManageSafetyEvents: isAdmin || isInvestigator || isCoordinator || isPharmacovigilance,
      canViewCausality: isAdmin || isInvestigator || isEthicsCommittee || isPharmacovigilance || isRegulator,
      canAssessCausality: isAdmin || isInvestigator || isPharmacovigilance,

      // Documents (eTMF)
      canManageDocuments:
        isAdmin ||
        isInvestigator ||
        isCoordinator ||
        isClinicalMonitor ||
        isEthicsCommittee ||
        isPharmacovigilance,

      // AI & Analytics
      canViewPredictions:
        isAdmin || isInvestigator || isCoordinator || isClinicalMonitor || isPharmacovigilance || isRegulator,
      canRunAiPredictions: isAdmin || isInvestigator || isCoordinator || isPharmacovigilance,
      canRunTrialPredictions: isAdmin || isInvestigator || isCoordinator,
      canRunFederated: isAdmin || isInvestigator,

      // Governance & Administration
      canViewAuditTrail: isAdmin || isRegulator,
      canManageUsers: isAdmin,
      canManageRoles: isAdmin,
    };
  }, [user]);
}
