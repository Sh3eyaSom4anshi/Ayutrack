import { apiClient, buildQuery } from "./apiClient";
import type {
  AdverseEvent,
  CausalityAssessment,
  PageResponse,
} from "@/types/ctms";

export const safetyService = {
  listAdverseEvents(params: Record<string, unknown> = {}, signal?: AbortSignal) {
    return apiClient.get<PageResponse<AdverseEvent>>(
      `/api/adverse-events${buildQuery(params)}`,
      { signal },
    );
  },
  getAdverseEvent(id: number | string, signal?: AbortSignal) {
    return apiClient.get<AdverseEvent>(`/api/adverse-events/${id}`, { signal });
  },
  createAdverseEvent(payload: Record<string, unknown>) {
    return apiClient.post<AdverseEvent>("/api/adverse-events", payload);
  },
  updateAdverseEvent(id: number | string, payload: Record<string, unknown>) {
    return apiClient.put<AdverseEvent>(`/api/adverse-events/${id}`, payload);
  },
  deleteAdverseEvent(id: number | string) {
    return apiClient.delete<void>(`/api/adverse-events/${id}`);
  },
  listCausalityAssessments(params: Record<string, unknown> = {}, signal?: AbortSignal) {
    return apiClient.get<PageResponse<CausalityAssessment>>(
      `/api/causality-assessments${buildQuery(params)}`,
      { signal },
    );
  },
  listCausalityForEvent(adverseEventId: number | string, signal?: AbortSignal) {
    return apiClient.get<CausalityAssessment[]>(
      `/api/adverse-events/${adverseEventId}/causality-assessments`,
      { signal },
    );
  },
  createCausalityAssessment(payload: Record<string, unknown>) {
    return apiClient.post<CausalityAssessment>("/api/causality-assessments", payload);
  },
};
