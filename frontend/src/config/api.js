const rawBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8081/api';

export const API_BASE = rawBase.replace(/\/+$/, '');
export const API_ADMIN = `${API_BASE}/admin`;

