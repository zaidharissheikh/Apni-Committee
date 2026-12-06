const configured = (process.env.EXPO_PUBLIC_API_URL || '').replace(/\/$/, '');
const apiRoot = configured ? (configured.endsWith('/api') ? configured : `${configured}/api`) : '';

export function apiIsConfigured() {
  return Boolean(apiRoot);
}

export function createApi({ getToken, onSessionExpired }) {
  return async function api(path, body, method) {
    if (!apiRoot) throw Error('Set EXPO_PUBLIC_API_URL before connecting the mobile app.');
    const token = await getToken();
    const response = await fetch(`${apiRoot}/${path}`, {
      ...(body !== undefined ? { method: method || 'POST', body: JSON.stringify(body) } : {}),
      headers: {
        Accept: 'application/json',
        'X-Apni-Client': 'mobile',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401 && !path.startsWith('auth/')) await onSessionExpired();
      throw Error(data.error || 'Request failed. Please try again.');
    }
    return data;
  };
}
