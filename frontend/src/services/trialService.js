import { apiClient, buildQuery } from './apiClient';

export const trialService = {
  list(params = {}) {
    return apiClient.get(`/api/trials${buildQuery(params)}`);
  },

  get(id) {
    return apiClient.get(`/api/trials/${id}`);
  },

  create(payload) {
    return apiClient.post('/api/trials', payload);
  },

  update(id, payload) {
    return apiClient.put(`/api/trials/${id}`, payload);
  },

  updateStatus(id, status) {
    return apiClient.patch(`/api/trials/${id}/status`, { status });
  },

  deactivate(id) {
    return apiClient.delete(`/api/trials/${id}`);
  },

  listSites(trialId) {
    return apiClient.get(`/api/trials/${trialId}/sites`);
  },

  listParticipants(trialId, params = {}) {
    return apiClient.get(`/api/trials/${trialId}/participants${buildQuery(params)}`);
  },

  listTreatmentArms(trialId) {
    return apiClient.get(`/api/trials/${trialId}/treatment-arms`);
  },

  createTreatmentArm(trialId, payload) {
    return apiClient.post(`/api/trials/${trialId}/treatment-arms`, payload);
  },

  listProducts(params = {}) {
    return apiClient.get(`/api/products${buildQuery(params)}`);
  },

  createProduct(payload) {
    return apiClient.post('/api/products', payload);
  },

  addIngredient(productId, payload) {
    return apiClient.post(`/api/products/${productId}/ingredients`, payload);
  },
};
