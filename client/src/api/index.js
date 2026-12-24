import api from './client';

// shortcut: lists show the newest 100 items; add a "load more" button (nextCursor) when projects outgrow that
const PAGE_SIZE = 100;

export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  refresh: () => api.post('/auth/refresh-token'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) =>
    api.post('/auth/reset-password', { token, password }),
  verifyEmail: (token) => api.get(`/auth/verify-email?token=${token}`),
};

export const usersApi = {
  me: () => api.get('/users/me'),
  updateMe: (data) => api.patch('/users/me', data),
  changePassword: (data) => api.post('/users/me/change-password', data),
  uploadAvatar: (formData) =>
    api.post('/users/me/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getById: (id) => api.get(`/users/${id}`),
  search: (query, limit = 10) =>
    api.get('/users/search', { params: { q: query, limit } }),
};

export const projectsApi = {
  create: (data) => api.post('/projects', data),
  list: (params) => api.get('/projects', { params: { limit: PAGE_SIZE, ...params } }),
  search: (q, params) => api.get('/projects/search', { params: { q, ...params } }),
  getById: (id) => api.get(`/projects/${id}`),
  update: (id, data) => api.patch(`/projects/${id}`, data),
  archive: (id) => api.post(`/projects/${id}/archive`),
  inviteMember: (id, data) => api.post(`/projects/${id}/members`, data),
  updateMemberRole: (id, userId, role) =>
    api.patch(`/projects/${id}/members/${userId}`, { role }),
  removeMember: (id, userId) => api.delete(`/projects/${id}/members/${userId}`),
  getStats: () => api.get('/projects/stats'),
};

export const tasksApi = {
  list: (projectId, params) =>
    api.get(`/projects/${projectId}/tasks`, { params: { limit: PAGE_SIZE, ...params } }),
  create: (projectId, data) => api.post(`/projects/${projectId}/tasks`, data),
  getById: (projectId, taskId) =>
    api.get(`/projects/${projectId}/tasks/${taskId}`),
  update: (projectId, taskId, data) =>
    api.patch(`/projects/${projectId}/tasks/${taskId}`, data),
  delete: (projectId, taskId) =>
    api.delete(`/projects/${projectId}/tasks/${taskId}`),
  addComment: (projectId, taskId, body) =>
    api.post(`/projects/${projectId}/tasks/${taskId}/comments`, { body }),
  updateComment: (projectId, taskId, commentId, body) =>
    api.patch(`/projects/${projectId}/tasks/${taskId}/comments/${commentId}`, { body }),
  deleteComment: (projectId, taskId, commentId) =>
    api.delete(`/projects/${projectId}/tasks/${taskId}/comments/${commentId}`),
};

export const bugsApi = {
  list: (projectId, params) =>
    api.get(`/projects/${projectId}/bugs`, { params: { limit: PAGE_SIZE, ...params } }),
  report: (projectId, data) => api.post(`/projects/${projectId}/bugs`, data),
  getById: (projectId, bugId) =>
    api.get(`/projects/${projectId}/bugs/${bugId}`),
  update: (projectId, bugId, data) =>
    api.patch(`/projects/${projectId}/bugs/${bugId}`, data),
  delete: (projectId, bugId) =>
    api.delete(`/projects/${projectId}/bugs/${bugId}`),
  addComment: (projectId, bugId, body) =>
    api.post(`/projects/${projectId}/bugs/${bugId}/comments`, { body }),
};

export const snippetsApi = {
  list: (params) => api.get('/snippets', { params: { limit: PAGE_SIZE, ...params } }),
  search: (q, params) => api.get('/snippets/search', { params: { q, ...params } }),
  getFavorites: (params) => api.get('/snippets/favorites', { params }),
  getByShareToken: (token) => api.get(`/snippets/share/${token}`),
  getById: (id) => api.get(`/snippets/${id}`),
  create: (data) => api.post('/snippets', data),
  update: (id, data) => api.patch(`/snippets/${id}`, data),
  delete: (id) => api.delete(`/snippets/${id}`),
  toggleFavorite: (id) => api.post(`/snippets/${id}/favorite`),
};

export const docsApi = {
  list: (projectId, params) =>
    api.get(`/projects/${projectId}/docs`, { params: { limit: PAGE_SIZE, ...params } }),
  search: (projectId, q, params) =>
    api.get(`/projects/${projectId}/docs/search`, { params: { q, ...params } }),
  create: (projectId, data) => api.post(`/projects/${projectId}/docs`, data),
  getById: (projectId, docId) =>
    api.get(`/projects/${projectId}/docs/${docId}`),
  update: (projectId, docId, data) =>
    api.patch(`/projects/${projectId}/docs/${docId}`, data),
  delete: (projectId, docId) =>
    api.delete(`/projects/${projectId}/docs/${docId}`),
  addCollaborator: (projectId, docId, userId) =>
    api.post(`/projects/${projectId}/docs/${docId}/collaborators`, { userId }),
  removeCollaborator: (projectId, docId, userId) =>
    api.delete(`/projects/${projectId}/docs/${docId}/collaborators/${userId}`),
};
