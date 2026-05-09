import apiClient from './apiClient';

const toFormData = (payload = {}) => {
  const formData = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined || value === null) {
      return;
    }
    if (key === 'attachments' && Array.isArray(value)) {
      value.forEach((file) => formData.append('attachments', file));
      return;
    }
    if (typeof value === 'object') {
      formData.append(key, JSON.stringify(value));
      return;
    }
    formData.append(key, value);
  });
  return formData;
};

const recordService = {
  async listByPatient(patientId) {
    const response = await apiClient.get(`/records/patient/${patientId}`);
    return response.data;
  },
  async createForPatient(patientId, payload) {
    const response = await apiClient.post(`/records/patients/${patientId}`, toFormData(payload), {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },
  async update(id, payload) {
    const response = await apiClient.put(`/records/${id}`, toFormData(payload), {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },
  async download(id) {
    const response = await apiClient.get(`/records/${id}/download`);
    return response.data;
  },
  async deleteUpload(id, filename) {
    const response = await apiClient.delete(`/records/${id}/upload`, {
      params: filename ? { filename } : {},
    });
    return response.data;
  },
};

export default recordService;
