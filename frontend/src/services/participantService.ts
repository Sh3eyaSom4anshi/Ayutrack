import { apiClient, buildQuery } from "./apiClient";
import type {
  AdverseEvent,
  ConcomitantMedication,
  EnrollmentStatus,
  NormalizedPrediction,
  PageResponse,
  Participant,
  TreatmentExposure,
  Visit,
} from "@/types/ctms";

export const participantService = {
  list(params: Record<string, unknown> = {}, signal?: AbortSignal) {
    return apiClient.get<PageResponse<Participant>>(`/api/participants${buildQuery(params)}`, {
      signal,
    });
  },
  get(id: number | string, signal?: AbortSignal) {
    return apiClient.get<Participant>(`/api/participants/${id}`, { signal });
  },
  create(payload: Record<string, unknown>) {
    return apiClient.post<Participant>("/api/participants", payload);
  },
  update(id: number | string, payload: Record<string, unknown>) {
    return apiClient.put<Participant>(`/api/participants/${id}`, payload);
  },
  updateStatus(id: number | string, enrollmentStatus: EnrollmentStatus) {
    return apiClient.patch<Participant>(`/api/participants/${id}/status`, { enrollmentStatus });
  },
  delete(id: number | string) {
    return apiClient.delete<void>(`/api/participants/${id}`);
  },
  listVisits(participantId: number | string, signal?: AbortSignal) {
    return apiClient.get<Visit[]>(`/api/participants/${participantId}/visits`, { signal });
  },
  listExposures(participantId: number | string, signal?: AbortSignal) {
    return apiClient.get<TreatmentExposure[]>(
      `/api/participants/${participantId}/treatment-exposures`,
      { signal },
    );
  },
  createExposure(payload: Record<string, unknown>) {
    return apiClient.post<TreatmentExposure>("/api/treatment-exposures", payload);
  },
  listConMeds(participantId: number | string, signal?: AbortSignal) {
    return apiClient.get<ConcomitantMedication[]>(
      `/api/participants/${participantId}/concomitant-medications`,
      { signal },
    );
  },
  addConMed(payload: Record<string, unknown>) {
    return apiClient.post<ConcomitantMedication>("/api/concomitant-medications", payload);
  },
  deleteConMed(id: number | string) {
    return apiClient.delete<void>(`/api/concomitant-medications/${id}`);
  },
  listAdverseEvents(participantId: number | string, signal?: AbortSignal) {
    return apiClient.get<AdverseEvent[]>(`/api/participants/${participantId}/adverse-events`, {
      signal,
    });
  },
  listPredictions(
    participantId: number | string,
    params: Record<string, unknown> = {},
    signal?: AbortSignal,
  ) {
    return apiClient.get<PageResponse<NormalizedPrediction>>(
      `/api/participants/${participantId}/predictions${buildQuery(params)}`,
      { signal },
    );
  },
};
