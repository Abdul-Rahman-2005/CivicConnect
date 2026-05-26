/**
 * Shared client config for API URL and auth cookies (local + Vercel production).
 */
export function getApiBaseUrl() {
  let url = (
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    'http://localhost:5000'
  ).replace(/\/$/, '');

  if (typeof window !== 'undefined' && window.location.hostname !== 'localhost') {
    // Dynamic local network helper: replaces localhost in config with current mobile URL hostname!
    url = url.replace('localhost', window.location.hostname);
    url = url.replace('127.0.0.1', window.location.hostname);
  }
  return url;
}

/** Always connect Socket.io to the API host (avoids broken Next.js rewrite on /socket.io?query) */
export function getSocketUrl() {
  return getApiBaseUrl();
}

export function setAuthCookie(token) {
  if (typeof document === 'undefined') return;
  const encoded = encodeURIComponent(token);
  const maxAge = 30 * 24 * 60 * 60;
  const secure =
    typeof window !== 'undefined' && window.location.protocol === 'https:'
      ? '; Secure'
      : '';
  document.cookie = `token=${encoded}; path=/; max-age=${maxAge}; SameSite=Lax${secure}`;
}

export function clearAuthCookie() {
  if (typeof document === 'undefined') return;
  const secure =
    typeof window !== 'undefined' && window.location.protocol === 'https:'
      ? '; Secure'
      : '';
  document.cookie = `token=; path=/; max-age=0; SameSite=Lax${secure}`;
}
