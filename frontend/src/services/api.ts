import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// Attach token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        try {
          const res = await axios.post(`${API_URL}/api/auth/refresh`, { refreshToken });
          const { accessToken } = res.data.data;
          localStorage.setItem('accessToken', accessToken);
          original.headers.Authorization = `Bearer ${accessToken}`;
          return api(original);
        } catch {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          window.location.href = '/login';
        }
      } else {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  register: (data: any) => api.post('/api/auth/register', data),
  sendOtp: (email: string) => api.post('/api/auth/send-otp', { email }),
  verifyOtp: (email: string, otp: string) => api.post('/api/auth/verify-otp', { email, otp }),
  logout: (refreshToken?: string) => api.post('/api/auth/logout', { refreshToken }),
  me: () => api.get('/api/auth/me'),
};

// ─── Attendance ───────────────────────────────────────────────────────────────
export const attendanceApi = {
  checkIn: (data: any) => api.post('/api/attendance/check-in', data),
  checkOut: (data: any) => api.post('/api/attendance/check-out', data),
  today: () => api.get('/api/attendance/today'),
  history: (params?: { page?: number; month?: string }) =>
    api.get('/api/attendance/history', { params }),
  stats: () => api.get('/api/attendance/stats'),
};

// ─── Admin ────────────────────────────────────────────────────────────────────
export const adminApi = {
  todayAll: () => api.get('/api/admin/attendance/today'),
  employees: (params?: any) => api.get('/api/admin/employees', { params }),
  suspicious: (params?: any) => api.get('/api/admin/suspicious', { params }),
  reviewSuspicious: (id: string, notes: string) =>
    api.put(`/api/admin/suspicious/${id}/review`, { notes }),
  analytics: (period?: number) =>
    api.get('/api/admin/analytics', { params: { period } }),
  reports: (params?: any) => api.get('/api/admin/reports', { params }),
  auditLogs: (params?: any) => api.get('/api/admin/audit-logs', { params }),
};

// ─── Settings ─────────────────────────────────────────────────────────────────
export const settingsApi = {
  getOffice: () => api.get('/api/settings/office'),
  updateOffice: (data: any) => api.put('/api/settings/office', data),
};

// ─── AI ───────────────────────────────────────────────────────────────────────
export const aiApi = {
  insights: (type?: string) => api.get('/api/ai/insights', { params: { type } }),
  generateReport: (type?: string) => api.post('/api/ai/reports/generate', { type }),
};

// ─── Demo ─────────────────────────────────────────────────────────────────────
export const demoApi = {
  scenario: (scenario: 'valid_checkin' | 'rejected_checkin' | 'suspicious_checkin') =>
    api.post('/api/demo/scenario', { scenario }),
};
