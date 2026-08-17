import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  profile: () => api.get('/users/me'),
  updateProfile: (payload) => api.patch('/users/me', payload),
  uploadAvatar: (formData) => api.post('/users/me/avatar', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
}

export const journalApi = {
  list: (params) => api.get('/journals', { params }),
  get: (id) => api.get(`/journals/${id}`),
  create: (payload) => api.post('/journals', payload),
  update: (id, payload) => api.patch(`/journals/${id}`, payload),
  remove: (id) => api.delete(`/journals/${id}`),
  uploadImages: (id, formData, onUploadProgress) => api.post(`/journals/${id}/images`, formData, { headers: { 'Content-Type': 'multipart/form-data' }, onUploadProgress }),
  removeImage: (journalId, imageId) => api.delete(`/journals/${journalId}/images/${imageId}`),
  updateImage: (journalId, imageId, payload) => api.patch(`/journals/${journalId}/images/${imageId}`, payload),
}

export const userApi = {
  publicProfile: (username, params) => api.get(`/users/${username}`, { params }),
  bookmarks: (params) => api.get('/users/me/bookmarks', { params }),
}

export const socialApi = {
  like: (journalId) => api.post(`/journals/${journalId}/likes`),
  unlike: (journalId) => api.delete(`/journals/${journalId}/likes`),
  comments: (journalId, params) => api.get(`/journals/${journalId}/comments`, { params }),
  addComment: (journalId, payload) => api.post(`/journals/${journalId}/comments`, payload),
  editComment: (commentId, payload) => api.patch(`/comments/${commentId}`, payload),
  deleteComment: (commentId) => api.delete(`/comments/${commentId}`),
  save: (journalId) => api.post(`/journals/${journalId}/bookmark`),
  unsave: (journalId) => api.delete(`/journals/${journalId}/bookmark`),
}

export function getApiError(error) {
  if (error.response?.data?.error?.message) {
    return error.response.data.error.message
  }
  if (!error.response && error.message) {
    return `Network Error (${error.message}). Check VITE_API_BASE_URL and CORS settings.`
  }
  return 'Something went wrong. Please try again.'
}

export default api
