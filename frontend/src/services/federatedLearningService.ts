import { apiClient } from "./apiClient";
import type { FederatedSimulationResult } from "@/types/ctms";

export const federatedLearningService = {
  getResults(signal?: AbortSignal) {
    return apiClient.get<FederatedSimulationResult>("/api/ai/federated-learning/results", {
      signal,
    });
  },
  runSimulation(payload: { clientSiteIds: string[]; numRounds: number }) {
    return apiClient.post<FederatedSimulationResult>("/api/ai/federated-learning/simulate", {
      clientSiteIds: payload.clientSiteIds,
      numRounds: payload.numRounds,
    });
  },
};
