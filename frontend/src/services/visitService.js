import { apiClient, buildQuery } from './apiClient';

export const visitService = {
  list(params = {}) {
    return apiClient.get(`/api/visits${buildQuery(params)}`);
  },

  get(id) {
    return apiClient.get(`/api/visits/${id}`);
  },

  create(payload) {
    return apiClient.post('/api/visits', payload);
  },

  update(id, payload) {
    return apiClient.put(`/api/visits/${id}`, payload);
  },

  listForParticipant(participantId) {
    return apiClient.get(`/api/participants/${participantId}/visits`);
  },
};
