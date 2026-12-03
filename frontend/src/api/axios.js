import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

// Attach JWT from localStorage to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('tbyb_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Surface a clean error message and auto-logout on 401
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem('tbyb_token')) {
      // token expired/invalid -> clear and let app redirect to login
      localStorage.removeItem('tbyb_token');
      localStorage.removeItem('tbyb_user');
    }
    err.message = err.response?.data?.message || err.message || 'Request failed';
    return Promise.reject(err);
  }
);

export default api;
