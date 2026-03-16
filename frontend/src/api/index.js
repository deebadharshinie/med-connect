import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api/v1';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const authData = JSON.parse(localStorage.getItem('medconnect-auth') || '{}');
    const token = authData?.state?.accessToken;
    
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
    
    if (error.response?.status === 401 && 
        error.response?.data?.code === 'TOKEN_EXPIRED' &&
        !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        const authData = JSON.parse(localStorage.getItem('medconnect-auth') || '{}');
        const refreshToken = authData?.state?.refreshToken;
        
        if (refreshToken) {
          const response = await axios.post(`${API_URL}/auth/refresh-token`, { refreshToken });
          const { accessToken, refreshToken: newRefreshToken } = response.data;
          
          // Update stored tokens
          const newAuthData = {
            ...authData,
            state: {
              ...authData.state,
              accessToken,
              refreshToken: newRefreshToken
            }
          };
          localStorage.setItem('medconnect-auth', JSON.stringify(newAuthData));
          
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        localStorage.removeItem('medconnect-auth');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }
    
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  resetPassword: (data) => api.post('/auth/reset-password', data)
};

// Users API
export const usersAPI = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.put('/users/profile', data),
  getEmergencyContacts: () => api.get('/users/emergency-contacts'),
  addEmergencyContact: (data) => api.post('/users/emergency-contacts', data),
  deleteEmergencyContact: (id) => api.delete(`/users/emergency-contacts/${id}`),
  getFamily: () => api.get('/users/family'),
  getMedicalHistory: () => api.get('/users/medical-history')
};

// Providers API
export const providersAPI = {
  getAll: (params) => api.get('/providers', { params }),
  getById: (id) => api.get(`/providers/${id}`),
  register: (data) => api.post('/providers/register', data),
  getAvailability: (id, date) => api.get(`/providers/${id}/availability`, { params: { date } }),
  getReviews: (id, params) => api.get(`/providers/${id}/reviews`, { params }),
  addReview: (id, data) => api.post(`/providers/${id}/reviews`, data)
};

// Appointments API
export const appointmentsAPI = {
  getAll: (params) => api.get('/appointments', { params }),
  getById: (id) => api.get(`/appointments/${id}`),
  create: (data) => api.post('/appointments', data),
  update: (id, data) => api.put(`/appointments/${id}`, data),
  cancel: (id, reason) => api.post(`/appointments/${id}/cancel`, { reason }),
  reschedule: (id, newScheduledAt) => api.post(`/appointments/${id}/reschedule`, { newScheduledAt }),
  checkIn: (id) => api.post(`/appointments/${id}/check-in`)
};

// Consultations API
export const consultationsAPI = {
  getAll: (params) => api.get('/consultations', { params }),
  getById: (id) => api.get(`/consultations/${id}`),
  start: (appointmentId) => api.post('/consultations/start', { appointmentId }),
  end: (id, data) => api.post(`/consultations/${id}/end`, data),
  addNotes: (id, notes) => api.post(`/consultations/${id}/notes`, { notes }),
  getQueue: () => api.get('/consultations/queue'),
  getRoomToken: (id) => api.get(`/consultations/room/${id}/token`)
};

// Resources API
export const resourcesAPI = {
  getFacilities: (params) => api.get('/resources/facilities', { params }),
  getFacilityById: (id) => api.get(`/resources/facilities/${id}`),
  getNearby: (params) => api.get('/resources/nearby', { params }),
  getBloodBanks: (params) => api.get('/resources/blood-banks', { params }),
  getEmergencyServices: (params) => api.get('/resources/emergency-services', { params }),
  checkMedicines: (params) => api.get('/resources/medicines', { params }),
  getHealthTips: () => api.get('/resources/health-tips'),
  bookTransport: (data) => api.post('/resources/transport/book', data)
};

// Records API
export const recordsAPI = {
  getAll: (params) => api.get('/records', { params }),
  getById: (id) => api.get(`/records/${id}`),
  create: (data) => api.post('/records', data),
  delete: (id) => api.delete(`/records/${id}`),
  export: (format) => api.get('/records/export', { params: { format } }),
  import: (records) => api.post('/records/import', { records }),
  getLabResults: () => api.get('/records/lab-results'),
  getVaccinations: () => api.get('/records/vaccinations')
};

// Payments API
export const paymentsAPI = {
  createIntent: (data) => api.post('/payments/create-intent', data),
  confirm: (paymentIntentId) => api.post('/payments/confirm', { paymentIntentId }),
  getHistory: () => api.get('/payments/history'),
  getMethods: () => api.get('/payments/methods'),
  claimInsurance: (data) => api.post('/payments/insurance/claim', data)
};

export default api;
