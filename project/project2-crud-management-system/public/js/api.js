// Thin fetch wrapper: attaches the stored JWT to every request and
// normalizes the { success, data|errors } response shape used by the API.

const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('ledger_token');
}

function setSession(token, user) {
  localStorage.setItem('ledger_token', token);
  localStorage.setItem('ledger_user', JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem('ledger_token');
  localStorage.removeItem('ledger_user');
}

function getStoredUser() {
  const raw = localStorage.getItem('ledger_user');
  return raw ? JSON.parse(raw) : null;
}

async function apiRequest(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  let payload;
  try {
    payload = await res.json();
  } catch {
    payload = { success: false, error: 'Unexpected server response' };
  }

  if (res.status === 401 && path !== '/auth/login' && path !== '/auth/register') {
    clearSession();
    window.location.href = '/index.html';
  }

  if (!payload.success) {
    const message = payload.errors ? payload.errors.join(', ') : payload.error || 'Request failed';
    throw new Error(message);
  }

  return payload.data;
}

const api = {
  register: (name, email, password) => apiRequest('/auth/register', { method: 'POST', body: { name, email, password } }),
  login: (email, password) => apiRequest('/auth/login', { method: 'POST', body: { email, password } }),
  me: () => apiRequest('/auth/me'),

  listTasks: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v));
    return apiRequest(`/tasks${qs.toString() ? '?' + qs.toString() : ''}`);
  },
  createTask: (task) => apiRequest('/tasks', { method: 'POST', body: task }),
  updateTask: (id, task) => apiRequest(`/tasks/${id}`, { method: 'PUT', body: task }),
  deleteTask: (id) => apiRequest(`/tasks/${id}`, { method: 'DELETE' })
};
