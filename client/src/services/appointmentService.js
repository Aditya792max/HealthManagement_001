import apiClient from './apiClient';

const appointmentService = {
  async list(params = {}) {
    const response = await apiClient.get('/appointments', { params });
    return response.data;
  },
  async getById(id) {
    const response = await apiClient.get(`/appointments/${id}`);
    return response.data;
  },
  async book(payload) {
    const response = await apiClient.post('/appointments/book', payload);
    return response.data;
  },
  async reschedule(id, payload) {
    const response = await apiClient.put(`/appointments/${id}/reschedule`, payload);
    return response.data;
  },
  async cancel(id, payload = {}) {
    const response = await apiClient.delete(`/appointments/${id}/cancel`, { data: payload });
    return response.data;
  },
};

export default appointmentService;
