import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({ baseURL: BASE_URL });

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  signup: data => api.post('/auth/signup', data),
  login: data => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
};

export const projectsAPI = {
  list: () => api.get('/projects'),
  get: id => api.get(`/projects/${id}`),
  create: data => api.post('/projects', data),
  update: (id, data) => api.put(`/projects/${id}`, data),
  delete: id => api.delete(`/projects/${id}`),
  addMember: (id, data) => api.post(`/projects/${id}/members`, data),
  removeMember: (projId, userId) => api.delete(`/projects/${projId}/members/${userId}`),
};

export const tasksAPI = {
  list: (projectId) => api.get('/tasks', { params: projectId ? { projectId } : {} }),
  get: id => api.get(`/tasks/${id}`),
  create: data => api.post('/tasks', data),
  update: (id, data) => api.put(`/tasks/${id}`, data),
  delete: id => api.delete(`/tasks/${id}`),
};

export const usersAPI = {
  list: () => api.get('/users'),
  search: q => api.get('/users/search', { params: { q } }),
  dashboard: () => api.get('/users/dashboard'),
};

export default api;
