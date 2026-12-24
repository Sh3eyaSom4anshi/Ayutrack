import { useMemo } from "react";
import { useAuth } from "./useAuth";
import type { RoleName } from "@/types/ctms";

const ROUTE_ALLOWLIST: Record<RoleName, string[]> = {
  ADMIN: ["*"],
  INVESTIGATOR: [
    "/dashboard",
    "/trials",
    "/sites",
    "/participants",
    "/visits",
    "/medication-exposure",
    "/safety/adverse-events",
    "/safety/serious-events",
    "/safety/assessments",
    "/safety/causality",
    "/intelligence/risk-detection",
    "/intelligence/risk-factors",
    "/intelligence/history",
    "/intelligence/scenario-simulator",
    "/intelligence/collaborative-network",
  ],
  RESEARCH_COORDINATOR: [
    "/dashboard",
    "/trials",
    "/sites",
    "/participants",
    "/visits",
    "/products",
    "/formulations",
    "/treatment-arms",
    "/medication-exposure",
    "/safety/adverse-events",
    "/safety/serious-events",
    "/monitoring",
    "/data-quality",
    "/intelligence/risk-detection",
    "/intelligence/history",
    "/intelligence/scenario-simulator",
  ],
  CLINICAL_MONITOR: [
    "/dashboard",
    "/trials",
    "/sites",
    "/visits",
    "/monitoring",
    "/data-quality",
    "/compliance",
  ],
  PHARMACOVIGILANCE: [
    "/dashboard",
    "/trials",
    "/participants",
    "/products",
    "/medication-exposure",
    "/safety/adverse-events",
    "/safety/serious-events",
    "/safety/assessments",
    "/safety/causality",
    "/intelligence/risk-detection",
    "/intelligence/risk-factors",
    "/intelligence/history",
  ],
  ETHICS_COMMITTEE: [
    "/dashboard",
    "/trials",
    "/participants",
    "/safety/serious-events",
    "/safety/assessments",
    "/compliance",
  ],
  REGULATOR: [
    "/dashboard",
    "/trials",
    "/sites",
    "/safety/adverse-events",
    "/safety/serious-events",
    "/compliance",
    "/monitoring",
    "/data-quality",
    "/audit",
    "/intelligence/history",
  ],
  VIEWER: ["/dashboard", "/trials", "/sites"],
};

export function usePermissions() {
  const { user } = useAuth();

  return useMemo(() => {
    const roles = new Set<RoleName>(user?.roles || []);
    const primaryRole = (user?.roles?.[0] || "VIEWER") as RoleName;
    const isAdmin = roles.has("ADMIN");
    const isInvestigator = roles.has("INVESTIGATOR");
    const isCoordinator = roles.has("RESEARCH_COORDINATOR");
    const isMonitor = roles.has("CLINICAL_MONITOR");
    const isPharmacovigilance = roles.has("PHARMACOVIGILANCE");
    const isEthics = roles.has("ETHICS_COMMITTEE");
    const isRegulator = roles.has("REGULATOR");
    const isViewer = roles.has("VIEWER") && roles.size === 1;

    const canAccessRoute = (path: string): boolean => {
      if (isAdmin) return true;
      for (const r of roles) {
        const patterns = ROUTE_ALLOWLIST[r] || [];
        if (patterns.includes("*")) return true;
        if (patterns.some((p) => path === p || path.startsWith(`${p}/`))) {
          return true;
        }
      }
      return false;
    };

    return {
      roles: Array.from(roles),
      primaryRole,
      isAdmin,
      isInvestigator,
      isCoordinator,
      isMonitor,
      isPharmacovigilance,
      isEthics,
      isRegulator,
      isViewer,
      isReadOnlyRole: isMonitor || isEthics || isRegulator || isViewer,
      canAccessRoute,
      canManageTrials: isAdmin || isCoordinator,
      canDeleteTrials: isAdmin,
      canManageSites: isAdmin || isCoordinator,
      canDeleteSites: isAdmin,
      canManageParticipants: isAdmin || isInvestigator || isCoordinator,
      canManageVisits: isAdmin || isInvestigator || isCoordinator,
      canManageProducts: isAdmin || isCoordinator,
      canManageExposures: isAdmin || isInvestigator || isCoordinator,
      canManageSafetyEvents: isAdmin || isInvestigator || isCoordinator || isPharmacovigilance,
      canAssessCausality: isAdmin || isInvestigator || isPharmacovigilance,
      canRunRiskAssessment: isAdmin || isInvestigator || isCoordinator || isPharmacovigilance,
      canRunLegacySafetyCheck: isAdmin || isInvestigator || isPharmacovigilance,
      canRunScenarioSimulator: isAdmin || isInvestigator || isCoordinator,
      canRunCollaborativeNetwork: isAdmin || isInvestigator,
      canViewAuditTrail: isAdmin || isRegulator,
      canManageUsers: isAdmin,
    };
  }, [user]);
}
