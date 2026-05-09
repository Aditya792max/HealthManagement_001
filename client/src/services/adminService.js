import apiClient from './apiClient';

const adminService = {
  async updateUserRole(id, role) {
    const response = await apiClient.put(`/admin/users/${id}/role`, { role });
    return response.data;
  },
  async deleteUser(id) {
    const response = await apiClient.delete(`/admin/users/${id}`);
    return response.data;
  },
  async getLogs(params = {}) {
    const response = await apiClient.get('/admin/logs', { params });
    return response.data;
  },
};

export default adminService;
