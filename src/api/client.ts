import axios from 'axios';
import { getApiUrl } from '../utils/apiUrl';

const api = axios.create({
  baseURL: getApiUrl(),
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token and session token to every request automatically
api.interceptors.request.use(config => {
  const token = localStorage.getItem('authToken');
  const sessionToken = localStorage.getItem('sessionToken');
  
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  
  if (sessionToken && config.headers) {
    config.headers['X-Session-Token'] = sessionToken;
  }
  
  return config;
});

// Handle 401 globally — redirect to login
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      // Clear all auth data
      localStorage.removeItem('authToken');
      localStorage.removeItem('sessionToken');
      localStorage.removeItem('teacherId');
      localStorage.removeItem('teacherName');
      localStorage.removeItem('user');
      
      // Check if it's a session-related error
      const errorMessage = error.response?.data?.error || '';
      if (errorMessage.includes('another device') || errorMessage.includes('expired')) {
        // Session was terminated - show message
        localStorage.setItem('sessionMessage', errorMessage);
      }
      
      window.location.href = '/login';
    }
    // Suppress 422 errors from fingerprint/predict endpoint (system not calibrated)
    if (error.response?.status === 422 && error.config?.url?.includes('/fingerprint/predict')) {
      return Promise.reject(error); // Reject silently without console error
    }
    return Promise.reject(error);
  }
);

export default api;