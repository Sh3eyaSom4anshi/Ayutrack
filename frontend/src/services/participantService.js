import { apiClient, buildQuery } from './apiClient';

export const participantService = {
  list(params = {}) {
    return apiClient.get(`/api/participants${buildQuery(params)}`);
  },

  get(id) {
    return apiClient.get(`/api/participants/${id}`);
  },

  create(payload) {
    return apiClient.post('/api/participants', payload);
  },

  update(id, payload) {
    return apiClient.put(`/api/participants/${id}`, payload);
  },

  updateStatus(id, enrollmentStatus) {
    return apiClient.patch(`/api/participants/${id}/status`, { enrollmentStatus });
  },

  listVisits(participantId) {
    return apiClient.get(`/api/participants/${participantId}/visits`);
  },

  listExposures(participantId) {
    return apiClient.get(`/api/participants/${participantId}/treatment-exposures`);
  },

  createExposure(payload) {
    return apiClient.post('/api/treatment-exposures', payload);
  },

  listConMeds(participantId) {
    return apiClient.get(`/api/participants/${participantId}/concomitant-medications`);
  },

  addConMed(payload) {
    return apiClient.post('/api/concomitant-medications', payload);
  },

  listAdverseEvents(participantId) {
    return apiClient.get(`/api/participants/${participantId}/adverse-events`);
  },

  listPredictions(participantId, params = {}) {
    return apiClient.get(`/api/participants/${participantId}/predictions${buildQuery(params)}`);
  },
};
