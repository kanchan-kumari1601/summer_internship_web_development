// Change API_BASE to your deployed backend URL after deployment.
const API_BASE = window.API_BASE || 'http://localhost:5000/api';

const TokenStore = {
  getAccess() { return localStorage.getItem('accessToken'); },
  getRefresh() { return localStorage.getItem('refreshToken'); },
  set(accessToken, refreshToken) {
    localStorage.setItem('accessToken', accessToken);
    if (refreshToken) localStorage.setItem('refreshToken', refreshToken);
  },
  clear() {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  },
};

async function apiRequest(path, { method = 'GET', body, auth = false, retry = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) headers['Authorization'] = `Bearer ${TokenStore.getAccess()}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && auth && retry) {
    const refreshed = await tryRefresh();
    if (refreshed) return apiRequest(path, { method, body, auth, retry: false });
  }

  if (res.status === 204) return null;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error || 'Request failed');
    error.details = data.details;
    error.status = res.status;
    throw error;
  }
  return data;
}

async function tryRefresh() {
  const refreshToken = TokenStore.getRefresh();
  if (!refreshToken) return false;
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) throw new Error('refresh failed');
    const data = await res.json();
    TokenStore.set(data.accessToken, data.refreshToken);
    return true;
  } catch {
    TokenStore.clear();
    return false;
  }
}

const AuthAPI = {
  register: (name, email, password) =>
    apiRequest('/auth/register', { method: 'POST', body: { name, email, password } }),
  login: (email, password) =>
    apiRequest('/auth/login', { method: 'POST', body: { email, password } }),
  me: () => apiRequest('/auth/me', { auth: true }),
  logout: async () => {
    const refreshToken = TokenStore.getRefresh();
    await apiRequest('/auth/logout', { method: 'POST', body: { refreshToken } }).catch(() => {});
    TokenStore.clear();
  },
};

const ProductAPI = {
  list: (params = {}) => {
    const qs = new URLSearchParams(Object.fromEntries(Object.entries(params).filter(([, v]) => v)));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/products${suffix}`);
  },
  listAdmin: () => apiRequest('/products/admin/all', { auth: true }),
  create: (product) => apiRequest('/products', { method: 'POST', auth: true, body: product }),
  update: (id, fields) => apiRequest(`/products/${id}`, { method: 'PATCH', auth: true, body: fields }),
  remove: (id) => apiRequest(`/products/${id}`, { method: 'DELETE', auth: true }),
};

const CartAPI = {
  get: () => apiRequest('/cart', { auth: true }),
  addItem: (productId, quantity = 1) =>
    apiRequest('/cart/items', { method: 'POST', auth: true, body: { productId, quantity } }),
  updateItem: (productId, quantity) =>
    apiRequest(`/cart/items/${productId}`, { method: 'PATCH', auth: true, body: { quantity } }),
  removeItem: (productId) => apiRequest(`/cart/items/${productId}`, { method: 'DELETE', auth: true }),
};

const OrderAPI = {
  checkout: () => apiRequest('/orders/checkout', { method: 'POST', auth: true }),
  mine: () => apiRequest('/orders', { auth: true }),
  listAdmin: () => apiRequest('/orders/admin/all', { auth: true }),
  updateStatus: (id, status) =>
    apiRequest(`/orders/${id}/status`, { method: 'PATCH', auth: true, body: { status } }),
};
