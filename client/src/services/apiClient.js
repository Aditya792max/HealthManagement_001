import axios from 'axios';

const AUTH_TOKEN_KEY = 'hm_access_token';
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const unauthorized = error?.response?.status === 401;

    if (!unauthorized || originalRequest?._retry) {
      if (unauthorized) {
        localStorage.removeItem(AUTH_TOKEN_KEY);
        localStorage.removeItem('hm_user');
      }
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    try {
      const refreshResponse = await axios.post(
        `${API_BASE_URL}/auth/refresh-token`,
        {},
        { withCredentials: true },
      );
      const newToken = refreshResponse.data?.accessToken;
      if (newToken) {
        localStorage.setItem(AUTH_TOKEN_KEY, newToken);
      }
      originalRequest.headers.Authorization = `Bearer ${newToken}`;
      return apiClient(originalRequest);
    } catch (refreshError) {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.removeItem('hm_user');
      return Promise.reject(refreshError);
    }
  },
);

export default apiClient;
