import apiClient from './apiClient';

const doctorService = {
  async list() {
    const response = await apiClient.get('/doctors');
    return response.data;
  },
  async getById(id) {
    const response = await apiClient.get(`/doctors/${id}`);
    return response.data;
  },
  async getSchedule(id) {
    const response = await apiClient.get(`/doctors/${id}/schedule`);
    return response.data;
  },
  async create(payload) {
    const response = await apiClient.post('/doctors', payload);
    return response.data;
  },
  async update(id, payload) {
    const response = await apiClient.put(`/doctors/${id}`, payload);
    return response.data;
  },
};

export default doctorService;
