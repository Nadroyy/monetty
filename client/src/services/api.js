import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 90000,
  headers: {
    'Content-Type': 'application/json'
  }
});

export const getApiErrorMessage = (error, fallbackMessage) => {
  if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT') {
    return 'El servidor no respondió después de 90 segundos. Puede estar iniciando o tener un problema de conexión. Intenta de nuevo más tarde.';
  }

  if (error?.response?.status >= 500) {
    return 'El servidor no está disponible en este momento. Intenta de nuevo más tarde.';
  }

  if (!error?.response) {
    return 'No se pudo conectar al servidor. Verifica tu conexión e intenta de nuevo.';
  }

  return error.response.data?.message || fallbackMessage;
};

// Interceptor para agregar token a cada request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('monetty_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor para manejar errores de autenticación
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Solo redirigir al login si es un 401 Y no es una petición de transacciones vacía
    if (error.response?.status === 401) {
      const isAuthEndpoint = error.config?.url?.includes('/auth/');
      // Si falla en login/register, no hacer redirect (mostrar error en form)
      if (!isAuthEndpoint) {
        localStorage.removeItem('monetty_token');
        localStorage.removeItem('monetty_user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
