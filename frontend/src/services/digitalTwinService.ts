import { apiClient } from "./apiClient";
import type { DigitalTwinPayload, WhatIfSimulationResult } from "@/types/ctms";

export const digitalTwinService = {
  getSyntheticTwin(trialCode: string, signal?: AbortSignal) {
    return apiClient.get<DigitalTwinPayload>(
      `/api/ai/digital-twin/synthetic/${encodeURIComponent(trialCode)}`,
      { signal },
    );
  },
  getLiveTwin(trialId: number | string, signal?: AbortSignal) {
    return apiClient.get<DigitalTwinPayload>(
      `/api/ai/digital-twin/trials/${encodeURIComponent(String(trialId))}`,
      { signal },
    );
  },
  simulateWhatIf(payload: {
    trialCode: string;
    recruitmentBoostPct: number;
    overdueReductionPct: number;
    addTier1Sites: number;
  }) {
    return apiClient.post<WhatIfSimulationResult>("/api/ai/digital-twin/simulate", {
      trialCode: payload.trialCode,
      recruitmentBoostPct: Number(payload.recruitmentBoostPct),
      overdueReductionPct: Number(payload.overdueReductionPct),
      addTier1Sites: Number(payload.addTier1Sites),
    });
  },
};
