import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

/**
 * API Service Layer
 * All backend API calls are centralized here
 */

// Create axios instance with default config
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

/**
 * Authentication APIs
 */
export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (name, email, password, role, department) =>
    api.post('/auth/register', { name, email, password, role, department }),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (name, department) => api.put('/auth/profile', { name, department }),
};

/**
 * Duty Management APIs
 */
export const dutyAPI = {
  createDuty: (staffId, dutyDate, startTime, endTime, radius) =>
    api.post('/duties', {
      staffId,
      dutyDate,
      startTime,
      endTime,
      radius,
    }),
  createSelfDuty: (dutyDate, startTime, endTime, radius, hodEmail, tutorEmail) => {
    const token = localStorage.getItem('authToken');
    const payload = { dutyDate, startTime, endTime, radius, hodEmail, tutorEmail };
    const config = {};
    // In development allow a local dev token to proceed when no auth present
    if (!token && process.env.NODE_ENV !== 'production') {
      config.headers = { Authorization: 'Bearer local-token' };
    }
    return api.post('/duties/self', payload, config);
  },
  getAllDuties: (limit, offset) => api.get('/duties/all', { params: { limit, offset } }),
  getStaffDuties: (staffId) => api.get(`/duties/staff/${staffId || ''}`),
  getDutyById: (dutyId) => api.get(`/duties/${dutyId}`),
  getDutyByToken: (token) => api.get(`/duties/track/${token}`),
  startDutyTracking: (dutyId) => api.post(`/duties/${dutyId}/start`),
  completeDuty: (dutyId) => api.post(`/duties/${dutyId}/complete`),
  updateDuty: (dutyId, data) => api.put(`/duties/${dutyId}`, data),
  deleteDuty: (dutyId) => api.delete(`/duties/${dutyId}`),
  getDutyStatistics: (startDate, endDate) =>
    api.get('/duties/statistics', { params: { startDate, endDate } }),
};

/**
 * Location Tracking APIs
 */
export const locationAPI = {
  logLocation: (dutyId, latitude, longitude, accuracy) =>
    api.post(`/locations/log/${dutyId}`, { latitude, longitude, accuracy }),
  getLocationLogs: (dutyId, limit, offset) =>
    api.get(`/locations/${dutyId}`, { params: { limit, offset } }),
  getLatestLocation: (dutyId) => api.get(`/locations/${dutyId}/latest`),
  getLatestLocationByToken: (token) => api.get(`/locations/public/${token}/latest`),
  getLocationStatistics: (dutyId) => api.get(`/locations/${dutyId}/statistics`),
  getLocationsByTimeRange: (dutyId, startTime, endTime) =>
    api.get(`/locations/${dutyId}/range`, { params: { startTime, endTime } }),
  getLocationLogsByToken: (token, limit, offset) => api.get(`/locations/public/${token}/logs`, { params: { limit, offset } }),
  getLiveLocationData: (date) => api.get('/locations/live/all', { params: { date } }),
  sendLocationLink: (dutyId, latitude, longitude, hodEmail, tutorEmail, message) =>
    api.post(`/locations/send-link/${dutyId || ''}`, { latitude, longitude, hodEmail, tutorEmail, message }),
};

/**
 * Dashboard/Admin APIs
 */
export const dashboardAPI = {
  getAllStaff: () => api.get('/dashboard/staff'),
  getStaffByRole: (role) => api.get(`/dashboard/staff/role/${role}`),
  getStaffDetails: (staffId) => api.get(`/dashboard/staff/${staffId}`),
  deleteStaff: (staffId) => api.delete(`/dashboard/staff/${staffId}`),
};

/**
 * Simple public tracking APIs (no auth)
 */
export const trackingAPI = {
  createTrackingLink: (payload) => api.post('/tracking/create', payload),
  postTrackingLocation: (token, latitude, longitude, accuracy) =>
    api.post('/tracking/location', { token, latitude, longitude, accuracy }),
  getTrackingDetails: (token) => api.get(`/tracking/view/${token}`),
};

export default api;
