const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';

function getToken() {
  return localStorage.getItem('token');
}

async function request(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (res.status === 401) {
    localStorage.removeItem('token');
    window.location.href = '/login';
    return;
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }

  return res.json();
}

export const api = {
  get: (path) => request(`/api${path}`),
  post: (path, body) => request(`/api${path}`, { method: 'POST', body: JSON.stringify(body) }),
  put: (path, body) => request(`/api${path}`, { method: 'PUT', body: JSON.stringify(body) }),
  delete: (path) => request(`/api${path}`, { method: 'DELETE' }),
};
