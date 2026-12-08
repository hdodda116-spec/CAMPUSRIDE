const API_BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:3001/api';

async function request(path, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeout ?? 4000);
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      signal: options.signal || controller.signal,
    });
    const text = await response.text();
    let data = {};
    try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
    if (!response.ok) {
      const error = new Error(data.error || `Request failed (${response.status})`);
      error.status = response.status;
      throw error;
    }
    return data;
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  base: API_BASE,
  health: () => request('/health'),
  buses: () => request('/buses'),
  bus: (bus) => request(`/buses/${bus}`),
  routes: () => request('/routes'),
  students: () => request('/students'),
  student: (id) => request(`/students/${encodeURIComponent(id)}`),
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  queue: (studentId, bus) => request(`/queue?studentId=${encodeURIComponent(studentId)}&bus=${encodeURIComponent(bus)}`),
  joinQueue: (payload) => request('/queue/join', { method: 'POST', body: JSON.stringify(payload) }),
  leaveQueue: (payload) => request('/queue/leave', { method: 'POST', body: JSON.stringify(payload) }),
  board: (payload) => request('/queue/board', { method: 'POST', body: JSON.stringify(payload) }),
  leaveBus: (payload) => request('/bus/leave', { method: 'POST', body: JSON.stringify(payload) }),
  markTravel: (payload) => request('/travel/mark', { method: 'POST', body: JSON.stringify(payload) }),
  fees: (studentId) => request(`/fees?studentId=${encodeURIComponent(studentId)}`),
  modes: () => request('/special-modes'),
  notifications: () => request('/notifications'),
};
