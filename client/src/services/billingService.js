import apiClient from './apiClient';

const billingService = {
  async getById(id) {
    const response = await apiClient.get(`/billing/${id}`);
    return response.data;
  },
  async create(payload) {
    const response = await apiClient.post('/billing', payload);
    return response.data;
  },
  async pay(id, payload) {
    const response = await apiClient.put(`/billing/${id}/pay`, payload);
    return response.data;
  },
  async reports() {
    const response = await apiClient.get('/billing/reports');
    return response.data;
  },
};

export default billingService;
