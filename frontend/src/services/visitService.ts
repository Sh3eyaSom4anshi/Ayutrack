import { apiClient, buildQuery } from "./apiClient";
import type { PageResponse, Visit } from "@/types/ctms";

export const visitService = {
  list(params: Record<string, unknown> = {}, signal?: AbortSignal) {
    return apiClient.get<PageResponse<Visit>>(`/api/visits${buildQuery(params)}`, { signal });
  },
  get(id: number | string, signal?: AbortSignal) {
    return apiClient.get<Visit>(`/api/visits/${id}`, { signal });
  },
  create(payload: Record<string, unknown>) {
    return apiClient.post<Visit>("/api/visits", payload);
  },
  update(id: number | string, payload: Record<string, unknown>) {
    return apiClient.put<Visit>(`/api/visits/${id}`, payload);
  },
  delete(id: number | string) {
    return apiClient.delete<void>(`/api/visits/${id}`);
  },
  listForParticipant(participantId: number | string, signal?: AbortSignal) {
    return apiClient.get<Visit[]>(`/api/participants/${participantId}/visits`, { signal });
  },
};
