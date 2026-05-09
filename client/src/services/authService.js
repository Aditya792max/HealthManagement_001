import apiClient from './apiClient';

const authService = {
  async login(payload) {
    const response = await apiClient.post('/auth/login', payload);
    return response.data;
  },
  async register(payload) {
    const response = await apiClient.post('/auth/register', payload);
    return response.data;
  },
  async logout() {
    const response = await apiClient.post('/auth/logout');
    return response.data;
  },
  async getMe() {
    const response = await apiClient.get('/auth/me');
    return response.data;
  },
  async refreshToken() {
    const response = await apiClient.post('/auth/refresh-token');
    return response.data;
  },
  async forgotPassword(email) {
    const response = await apiClient.post('/auth/forgot', { email });
    return response.data;
  },
  async resetPassword(payload) {
    const response = await apiClient.post('/auth/reset-password', payload);
    return response.data;
  },
};

export default authService;
