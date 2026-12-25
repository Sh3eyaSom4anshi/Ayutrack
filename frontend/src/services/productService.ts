import { apiClient, buildQuery } from "./apiClient";
import type {
  FormulationIngredient,
  InvestigationalProduct,
  PageResponse,
  ProductStatus,
  TreatmentArm,
  TreatmentExposure,
} from "@/types/ctms";

export const productService = {
  list(params: Record<string, unknown> = {}, signal?: AbortSignal) {
    return apiClient.get<PageResponse<InvestigationalProduct>>(
      `/api/products${buildQuery(params)}`,
      { signal },
    );
  },
  get(id: number | string, signal?: AbortSignal) {
    return apiClient.get<InvestigationalProduct>(`/api/products/${id}`, { signal });
  },
  create(payload: Record<string, unknown>) {
    return apiClient.post<InvestigationalProduct>("/api/products", payload);
  },
  update(id: number | string, payload: Record<string, unknown>) {
    return apiClient.put<InvestigationalProduct>(`/api/products/${id}`, payload);
  },
  delete(id: number | string) {
    return apiClient.delete<void>(`/api/products/${id}`);
  },
  updateStatus(id: number | string, productStatus: ProductStatus) {
    return apiClient.patch<InvestigationalProduct>(`/api/products/${id}/status`, { productStatus });
  },
  addIngredient(productId: number | string, payload: Record<string, unknown>) {
    return apiClient.post<FormulationIngredient>(`/api/products/${productId}/ingredients`, payload);
  },
  updateIngredient(productId: number | string, ingredientId: number | string, payload: Record<string, unknown>) {
    return apiClient.put<FormulationIngredient>(`/api/products/${productId}/ingredients/${ingredientId}`, payload);
  },
  deleteIngredient(productId: number | string, ingredientId: number | string) {
    return apiClient.delete<void>(`/api/products/${productId}/ingredients/${ingredientId}`);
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
  listExposures(params: Record<string, unknown> = {}, signal?: AbortSignal) {
    return apiClient.get<PageResponse<TreatmentExposure>>(
      `/api/treatment-exposures${buildQuery(params)}`,
      { signal },
    );
  },
  createExposure(payload: Record<string, unknown>) {
    return apiClient.post<TreatmentExposure>("/api/treatment-exposures", payload);
  },
  updateExposure(id: number | string, payload: Record<string, unknown>) {
    return apiClient.put<TreatmentExposure>(`/api/treatment-exposures/${id}`, payload);
  },
  deleteExposure(id: number | string) {
    return apiClient.delete<void>(`/api/treatment-exposures/${id}`);
  },
};
