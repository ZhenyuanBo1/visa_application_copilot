import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || ''

const api = axios.create({ baseURL: BASE_URL, timeout: 60000 })

// Attach JWT token from localStorage
api.interceptors.request.use((config) => {
  try {
    const stored = localStorage.getItem('visa-auth')
    if (stored) {
      const { state } = JSON.parse(stored)
      if (state?.token) {
        config.headers.Authorization = `Bearer ${state.token}`
      }
    }
  } catch (_) {}
  return config
})

// Global 401 handling
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('visa-auth')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export const authApi = {
  register: (data) => api.post('/api/auth/register', data),
  login: (data) => api.post('/api/auth/login', data),
  me: () => api.get('/api/auth/me'),
}

export const generateApi = {
  letter: (data) => api.post('/api/generate/letter', data),
}

export const paymentApi = {
  createCheckout: (plan) =>
    api.post('/api/payment/create-checkout-session', { plan }),
  createPortal: () => api.post('/api/payment/create-portal-session'),
  status: () => api.get('/api/payment/status'),
}

export const documentsApi = {
  list: () => api.get('/api/documents/'),
  get: (id) => api.get(`/api/documents/${id}`),
}

export default api
