// Talks to the four backend services. The login token is saved in the browser
// and sent with every request as "Authorization: Bearer <token>".

const TOKEN_KEY = 'chargeway.token';
const USER_KEY = 'chargeway.user';

export const session = {
  token: () => localStorage.getItem(TOKEN_KEY),
  user: () => {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY));
    } catch {
      return null;
    }
  },
  save(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  updateUser(user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = session.token();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError('Cannot reach the server. Is the backend running?', 0);
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && token) {
      session.clear();
      window.dispatchEvent(new Event('chargeway:logout'));
    }
    const fallback =
      response.status >= 500
        ? 'The service is not available right now. Please try again.'
        : response.status === 403
          ? 'The server blocked this request (403). Check the proxy/CORS settings.'
          : `Request failed (${response.status})`;
    throw new ApiError(data?.message || fallback, response.status);
  }
  return data;
}

export const SERVICES = [
  { key: 'user', name: 'User service', port: 8081, path: '/api/auth/health' },
  { key: 'station', name: 'Station service', port: 8082, path: '/api/stations/health' },
  { key: 'booking', name: 'Booking service', port: 8083, path: '/api/bookings/health' },
  { key: 'charging', name: 'Charging service', port: 8084, path: '/api/sessions/health' },
];

export async function checkHealth() {
  const results = await Promise.all(
    SERVICES.map(async (s) => {
      try {
        const r = await fetch(s.path);
        const data = await r.json().catch(() => ({}));
        return [s.key, r.ok ? 'up' : data.database === 'DOWN' ? 'db-down' : 'down'];
      } catch {
        return [s.key, 'down'];
      }
    })
  );
  return Object.fromEntries(results);
}
