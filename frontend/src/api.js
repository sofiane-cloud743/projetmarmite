const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
const TOKEN_KEY = 'marmite_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) =>
  token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY);

// ?a=1&b=2 sans les valeurs vides / false
export function qs(params) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '' && value !== false) search.set(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : '';
}

export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    // Token expiré : on prévient l'application pour revenir à l'écran de connexion
    if (response.status === 401 && !path.startsWith('/api/auth/login')) {
      setToken(null);
      window.dispatchEvent(new Event('auth-expired'));
    }
    const error = new Error(data?.error ?? 'Erreur réseau');
    error.status = response.status;
    throw error;
  }
  return data;
}
