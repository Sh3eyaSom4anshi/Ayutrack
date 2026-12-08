import { apiClient, buildQuery } from './apiClient';

export const analyticsService = {
  listPredictions(params = {}) {
    return apiClient.get(`/api/predictions${buildQuery(params)}`);
  },

  getPrediction(id) {
    return apiClient.get(`/api/predictions/${id}`);
  },

  listForTrial(trialId, params = {}) {
    return apiClient.get(`/api/trials/${trialId}/predictions${buildQuery(params)}`);
  },

  predictSaeRisk(payload) {
    return apiClient.post('/api/predictions/sae-risk', payload);
  },

  predictSaeRiskV1(payload) {
    return apiClient.post('/api/predictions/sae-risk/v1', payload);
  },

  predictTrialDelay(payload) {
    return apiClient.post('/api/predictions/trial-delay', payload);
  },

  predictRecruitmentShortfall(payload) {
    return apiClient.post('/api/predictions/recruitment-shortfall', payload);
  },

  explainShap(payload) {
    return apiClient.post('/api/predictions/shap/explain', payload);
  },

  getModelsCatalog() {
    return apiClient.get('/api/ai/models');
  },

  getLiveDigitalTwin(trialId) {
    return apiClient.get(`/api/ai/digital-twin/trials/${trialId}`);
  },

  getSyntheticDigitalTwin(trialCode) {
    return apiClient.get(`/api/ai/digital-twin/synthetic/${encodeURIComponent(trialCode)}`);
  },

  simulateWhatIf(payload) {
    return apiClient.post('/api/ai/digital-twin/simulate', payload);
  },

  runFederatedSimulation(payload = {}) {
    return apiClient.post('/api/ai/federated-learning/simulate', payload);
  },

  getFederatedResults() {
    return apiClient.get('/api/ai/federated-learning/results');
  },

  async getBackendHealth() {
    return apiClient.get('/actuator/health', { skipAuth: true });
  },
};
