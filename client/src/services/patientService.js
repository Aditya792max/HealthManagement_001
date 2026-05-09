import apiClient from './apiClient';

const patientService = {
  async list() {
    const response = await apiClient.get('/patients');
    return response.data;
  },
  async getById(id) {
    const response = await apiClient.get(`/patients/${id}`);
    return response.data;
  },
  async getHistory(id) {
    const response = await apiClient.get(`/patients/${id}/history`);
    return response.data;
  },
  async create(payload) {
    const response = await apiClient.post('/patients', payload);
    return response.data;
  },
  async update(id, payload) {
    const response = await apiClient.put(`/patients/${id}`, payload);
    return response.data;
  },
  async remove(id) {
    const response = await apiClient.delete(`/patients/${id}`);
    return response.data;
  },
};

export default patientService;
