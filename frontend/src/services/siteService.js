import { apiClient, buildQuery } from './apiClient';

export const siteService = {
  list(params = {}) {
    return apiClient.get(`/api/sites${buildQuery(params)}`);
  },

  get(id) {
    return apiClient.get(`/api/sites/${id}`);
  },

  create(payload) {
    return apiClient.post('/api/sites', payload);
  },

  update(id, payload) {
    return apiClient.put(`/api/sites/${id}`, payload);
  },

  delete(id) {
    return apiClient.delete(`/api/sites/${id}`);
  },

  assignToTrial(trialId, siteId, payload = {}) {
    return apiClient.post(`/api/trials/${trialId}/sites/${siteId}`, payload);
  },

  listForTrial(trialId) {
    return apiClient.get(`/api/trials/${trialId}/sites`);
  },
};
