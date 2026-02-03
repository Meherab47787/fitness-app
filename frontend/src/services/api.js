import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && error.response?.data?.code === 'TOKEN_EXPIRED' && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (!refreshToken) {
          throw new Error('No refresh token');
        }

        const response = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
        const { accessToken, refreshToken: newRefreshToken } = response.data;

        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', newRefreshToken);

        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.post('/auth/reset-password', { token, password }),
  verifyEmail: (token) => api.post('/auth/verify-email', { token }),
  resendVerification: (email) => api.post('/auth/resend-verification', { email }),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/change-password', data),
};

// Clients API
export const clientsApi = {
  getAll: (params) => api.get('/clients', { params }),
  getOne: (id) => api.get(`/clients/${id}`),
  create: (data) => api.post('/clients', data),
  update: (id, data) => api.put(`/clients/${id}`, data),
  delete: (id) => api.delete(`/clients/${id}`),
  getCalendar: (id, params) => api.get(`/clients/${id}/calendar`, { params }),
};

// Exercises API
export const exercisesApi = {
  getAll: (params) => api.get('/exercises', { params }),
  getOne: (id) => api.get(`/exercises/${id}`),
  create: (data) => api.post('/exercises', data),
  update: (id, data) => api.put(`/exercises/${id}`, data),
  delete: (id) => api.delete(`/exercises/${id}`),
  getMuscleGroups: () => api.get('/exercises/muscle-groups'),
  addComment: (id, content) => api.post(`/exercises/${id}/comments`, { content }),
  deleteComment: (exerciseId, commentId) => api.delete(`/exercises/${exerciseId}/comments/${commentId}`),
};

// Training Plans API
export const trainingPlansApi = {
  getAll: (params) => api.get('/training-plans', { params }),
  getOne: (id) => api.get(`/training-plans/${id}`),
  create: (data) => api.post('/training-plans', data),
  update: (id, data) => api.put(`/training-plans/${id}`, data),
  delete: (id) => api.delete(`/training-plans/${id}`),
  addExercise: (planId, data) => api.post(`/training-plans/${planId}/exercises`, data),
  removeExercise: (planId, exerciseId) => api.delete(`/training-plans/${planId}/exercises/${exerciseId}`),
  assignToClient: (planId, clientId) => api.post(`/training-plans/${planId}/assign`, { clientId }),
};

// Scheduled Trainings API
export const scheduledTrainingsApi = {
  getAll: (params) => api.get('/scheduled-trainings', { params }),
  getOne: (id) => api.get(`/scheduled-trainings/${id}`),
  create: (data) => api.post('/scheduled-trainings', data),
  update: (id, data) => api.put(`/scheduled-trainings/${id}`, data),
  delete: (id) => api.delete(`/scheduled-trainings/${id}`),
  complete: (id, notes) => api.post(`/scheduled-trainings/${id}/complete`, { notes }),
};

// AI API
export const aiApi = {
  generatePlan: (data) => api.post('/ai/generate-plan', data),
  recommendExercises: (data) => api.post('/ai/recommend-exercises', data),
  chat: (message, conversationHistory) => api.post('/ai/chat', { message, conversationHistory }),
};

// Chat API
export const chatApi = {
  getConversations: () => api.get('/chat/conversations'),
  getAvailableUsers: () => api.get('/chat/available-users'),
  getMessages: (userId, params) => api.get(`/chat/messages/${userId}`, { params }),
  sendMessage: (receiverId, content) => api.post('/chat/messages', { receiverId, content }),
  markAsRead: (userId) => api.put(`/chat/messages/${userId}/read`),
  getUnreadCount: () => api.get('/chat/unread-count'),
};

// Notifications API
export const notificationsApi = {
  getAll: (params) => api.get('/notifications', { params }),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  delete: (id) => api.delete(`/notifications/${id}`),
  getUnreadCount: () => api.get('/notifications/unread-count'),
};

// Dashboard API
export const dashboardApi = {
  getStats: () => api.get('/dashboard/stats'),
  getAdminStats: () => api.get('/dashboard/admin-stats'),
};

// Uploads API
export const uploadsApi = {
  uploadImage: (file) => {
    const formData = new FormData();
    formData.append('image', file);
    return api.post('/uploads/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  deleteImage: (filename) => api.delete(`/uploads/image/${filename}`),
};

// Stripe API
export const stripeApi = {
  getPlans: () => api.get('/stripe/plans'),
  getSubscription: () => api.get('/stripe/subscription'),
  createCheckoutSession: (priceId) => api.post('/stripe/create-checkout-session', { priceId }),
  createPortalSession: () => api.post('/stripe/create-portal-session'),
};

export default api;
