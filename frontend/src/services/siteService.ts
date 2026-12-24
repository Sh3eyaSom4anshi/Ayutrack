import { apiClient, buildQuery } from "./apiClient";
import type { PageResponse, ResearchSite, TrialSite } from "@/types/ctms";

export const siteService = {
  list(params: Record<string, unknown> = {}, signal?: AbortSignal) {
    return apiClient.get<PageResponse<ResearchSite>>(`/api/sites${buildQuery(params)}`, { signal });
  },
  get(id: number | string, signal?: AbortSignal) {
    return apiClient.get<ResearchSite>(`/api/sites/${id}`, { signal });
  },
  create(payload: Record<string, unknown>) {
    return apiClient.post<ResearchSite>("/api/sites", payload);
  },
  update(id: number | string, payload: Record<string, unknown>) {
    return apiClient.put<ResearchSite>(`/api/sites/${id}`, payload);
  },
  delete(id: number | string) {
    return apiClient.delete<void>(`/api/sites/${id}`);
  },
  assignToTrial(trialId: number | string, siteId: number | string, payload: Record<string, unknown> = {}) {
    return apiClient.post<TrialSite>(`/api/trials/${trialId}/sites/${siteId}`, payload);
  },
  listForTrial(trialId: number | string, signal?: AbortSignal) {
    return apiClient.get<TrialSite[]>(`/api/trials/${trialId}/sites`, { signal });
  },
};
