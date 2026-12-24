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
  updateStatus(id: number | string, productStatus: ProductStatus) {
    return apiClient.patch<InvestigationalProduct>(`/api/products/${id}/status`, { productStatus });
  },
  addIngredient(productId: number | string, payload: Record<string, unknown>) {
    return apiClient.post<FormulationIngredient>(`/api/products/${productId}/ingredients`, payload);
  },
  listTreatmentArms(trialId: number | string, signal?: AbortSignal) {
    return apiClient.get<TreatmentArm[]>(`/api/trials/${trialId}/treatment-arms`, { signal });
  },
  createTreatmentArm(trialId: number | string, payload: Record<string, unknown>) {
    return apiClient.post<TreatmentArm>(`/api/trials/${trialId}/treatment-arms`, payload);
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
};
