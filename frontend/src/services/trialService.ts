import { apiClient, buildQuery } from "./apiClient";
import type {
  PageResponse,
  Participant,
  TreatmentArm,
  Trial,
  TrialSite,
  TrialStatus,
} from "@/types/ctms";

export const trialService = {
  list(params: Record<string, unknown> = {}, signal?: AbortSignal) {
    return apiClient.get<PageResponse<Trial>>(`/api/trials${buildQuery(params)}`, { signal });
  },
  get(id: number | string, signal?: AbortSignal) {
    return apiClient.get<Trial>(`/api/trials/${id}`, { signal });
  },
  create(payload: Record<string, unknown>) {
    return apiClient.post<Trial>("/api/trials", payload);
  },
  update(id: number | string, payload: Record<string, unknown>) {
    return apiClient.put<Trial>(`/api/trials/${id}`, payload);
  },
  updateStatus(id: number | string, status: TrialStatus) {
    return apiClient.patch<Trial>(`/api/trials/${id}/status`, { status });
  },
  deactivate(id: number | string) {
    return apiClient.delete<void>(`/api/trials/${id}`);
  },
  listSites(trialId: number | string, signal?: AbortSignal) {
    return apiClient.get<TrialSite[]>(`/api/trials/${trialId}/sites`, { signal });
  },
  listParticipants(trialId: number | string, params: Record<string, unknown> = {}, signal?: AbortSignal) {
    return apiClient.get<PageResponse<Participant>>(
      `/api/trials/${trialId}/participants${buildQuery(params)}`,
      { signal },
    );
  },
  listTreatmentArms(trialId: number | string, signal?: AbortSignal) {
    return apiClient.get<TreatmentArm[]>(`/api/trials/${trialId}/treatment-arms`, { signal });
  },
  createTreatmentArm(trialId: number | string, payload: Record<string, unknown>) {
    return apiClient.post<TreatmentArm>(`/api/trials/${trialId}/treatment-arms`, payload);
  },
  updateTreatmentArm(trialId: number | string, armId: number | string, payload: Record<string, unknown>) {
    return apiClient.put<TreatmentArm>(`/api/trials/${trialId}/treatment-arms/${armId}`, payload);
  },
  deleteTreatmentArm(trialId: number | string, armId: number | string) {
    return apiClient.delete<void>(`/api/trials/${trialId}/treatment-arms/${armId}`);
  },
};
