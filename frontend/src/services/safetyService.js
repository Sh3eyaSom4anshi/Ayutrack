import { apiClient, buildQuery } from './apiClient';

export const safetyService = {
  listAdverseEvents(params = {}) {
    return apiClient.get(`/api/adverse-events${buildQuery(params)}`);
  },

  getAdverseEvent(id) {
    return apiClient.get(`/api/adverse-events/${id}`);
  },

  createAdverseEvent(payload) {
    return apiClient.post('/api/adverse-events', payload);
  },

  updateAdverseEvent(id, payload) {
    return apiClient.put(`/api/adverse-events/${id}`, payload);
  },

  listCausalityAssessments(params = {}) {
    return apiClient.get(`/api/causality-assessments${buildQuery(params)}`);
  },

  listCausalityForEvent(adverseEventId) {
    return apiClient.get(`/api/adverse-events/${adverseEventId}/causality-assessments`);
  },

  createCausalityAssessment(payload) {
    return apiClient.post('/api/causality-assessments', payload);
  },

  listProducts(params = {}) {
    return apiClient.get(`/api/products${buildQuery(params)}`);
  },

  listExposures(params = {}) {
    return apiClient.get(`/api/treatment-exposures${buildQuery(params)}`);
  },
};
