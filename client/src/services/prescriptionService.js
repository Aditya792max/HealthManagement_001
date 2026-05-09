import apiClient from './apiClient';

const prescriptionService = {
  async getById(id) {
    const response = await apiClient.get(`/prescriptions/${id}`);
    return response.data;
  },
  async listByPatient(patientId) {
    const response = await apiClient.get(`/prescriptions/patient/${patientId}`);
    return response.data;
  },
  async create(payload) {
    const response = await apiClient.post('/prescriptions', payload);
    return response.data;
  },
  async update(id, payload) {
    const response = await apiClient.put(`/prescriptions/${id}`, payload);
    return response.data;
  },
};

export default prescriptionService;
