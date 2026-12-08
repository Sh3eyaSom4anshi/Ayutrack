import { useMemo } from 'react';
import { useAuth } from './useAuth';

export function usePermissions() {
  const { user } = useAuth();

  return useMemo(() => {
    const roles = new Set(user?.roles || []);
    const isAdmin = roles.has('ADMIN');
    const isInvestigator = roles.has('INVESTIGATOR');
    const isCoordinator = roles.has('RESEARCH_COORDINATOR');
    const isViewer = !isAdmin && !isInvestigator && !isCoordinator;

    return {
      roles: Array.from(roles),
      primaryRole: user?.roles?.[0] || 'VIEWER',
      isAdmin,
      isInvestigator,
      isCoordinator,
      isViewer,
      canManageTrials: isAdmin || isCoordinator,
      canDeleteTrials: isAdmin,
      canManageSites: isAdmin || isCoordinator,
      canDeleteSites: isAdmin,
      canManageParticipants: isAdmin || isInvestigator || isCoordinator,
      canManageVisits: isAdmin || isInvestigator || isCoordinator,
      canManageSafetyEvents: isAdmin || isInvestigator || isCoordinator,
      canAssessCausality: isAdmin || isInvestigator,
      canRunAiPredictions: isAdmin || isInvestigator || isCoordinator,
      canRunFederated: isAdmin || isInvestigator,
      canViewAuditTrail: isAdmin,
      canManageUsers: isAdmin,
    };
  }, [user]);
}
