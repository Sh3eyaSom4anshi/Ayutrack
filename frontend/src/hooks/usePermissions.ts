import { useMemo } from "react";
import { useAuth } from "./useAuth";
import type { RoleName } from "@/types/ctms";

export function usePermissions() {
  const { user } = useAuth();

  return useMemo(() => {
    const roles = new Set<RoleName>(user?.roles || []);
    const isAdmin = roles.has("ADMIN");
    const isInvestigator = roles.has("INVESTIGATOR");
    const isCoordinator = roles.has("RESEARCH_COORDINATOR");
    const isViewer = !isAdmin && !isInvestigator && !isCoordinator;

    return {
      roles: Array.from(roles),
      primaryRole: (user?.roles?.[0] || "RESEARCH_COORDINATOR") as RoleName,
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
      canManageProducts: isAdmin || isCoordinator,
      canManageExposures: isAdmin || isInvestigator || isCoordinator,
      canManageSafetyEvents: isAdmin || isInvestigator || isCoordinator,
      canAssessCausality: isAdmin || isInvestigator,
      canRunRiskAssessment: isAdmin || isInvestigator || isCoordinator,
      canRunLegacySafetyCheck: isAdmin || isInvestigator,
      canRunScenarioSimulator: isAdmin || isInvestigator || isCoordinator,
      canRunCollaborativeNetwork: isAdmin || isInvestigator || isCoordinator,
      canViewAuditTrail: isAdmin,
      canManageUsers: isAdmin,
    };
  }, [user]);
}
