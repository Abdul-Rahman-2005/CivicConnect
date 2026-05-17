'use client';

import React, { createContext, useState, useEffect, useContext } from 'react';
import { useRouter } from 'next/navigation';
import { getApiBaseUrl, setAuthCookie, clearAuthCookie } from '../utils/config';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionVerified, setSessionVerified] = useState(false);
  const router = useRouter();

  function logout() {
    setUser(null);
    setSessionVerified(false);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    clearAuthCookie();
    router.push('/login');
  }

  const API_BASE = getApiBaseUrl();

  async function verifySession() {
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    if (token && storedUser) {
      try {
        // Quick expiry check before hitting backend
        const expMs = getJwtExpMs(token);
        if (expMs && expMs <= Date.now()) {
          logout();
          return;
        }

        // Simple 'Me' check to verify token with backend
        const res = await fetch(`${API_BASE}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.ok) {
          const data = await res.json();
          setUser(data.data);
          setSessionVerified(true);
          localStorage.setItem('user', JSON.stringify(data.data));
          // Ensure cookie exists for server-side route protection
          setAuthCookie(token);
        } else if (res.status === 401 || res.status === 403) {
          setSessionVerified(false);
          // Only logout on explicit auth failures, not on server errors
          const latestToken = localStorage.getItem('token');
          if (latestToken === token) {
            logout();
          }
        } else {
          // Server error (500, etc.) — use stored user data, don't logout
          const parsed = JSON.parse(storedUser);
          setUser(parsed);
          setSessionVerified(false);
        }
      } catch (err) {
        // Network error (backend down) — use stored user data, don't logout
        console.warn('[Auth] Backend unreachable, using cached session:', err.message);
        try {
          const parsed = JSON.parse(storedUser);
          setUser(parsed);
          setSessionVerified(false);
        } catch {
          // Corrupted stored user
          logout();
        }
      }
    } else {
      setSessionVerified(false);
    }
    setLoading(false);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    verifySession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Auto-logout on token expiry (best-effort client-side)
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) return;

    const expMs = getJwtExpMs(token);
    if (!expMs) return;

    const delay = expMs - Date.now();
    if (delay <= 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      logout();
      return;
    }

    // setTimeout uses a signed 32-bit int. Large delays can overflow and fire immediately.
    const MAX_TIMEOUT_MS = 2147483647;
    const timeoutMs = Math.min(delay, MAX_TIMEOUT_MS);

    const id = setTimeout(() => {
      const latestToken = localStorage.getItem('token');
      const latestExpMs = latestToken ? getJwtExpMs(latestToken) : null;
      if (!latestExpMs || latestExpMs <= Date.now()) {
        logout();
      }
    }, timeoutMs);
    return () => clearTimeout(id);
  }, [user?.id]);

  const login = async (userData, redirectPath) => {
    setUser(userData.user);
    setSessionVerified(true);
    localStorage.setItem('user', JSON.stringify(userData.user));
    localStorage.setItem('token', userData.token);
    
    setAuthCookie(userData.token);
    
    // Redirect based on role
    const roleRoutes = {
      citizen: '/citizen/dashboard',
      municipality: '/municipality/dashboard',
      higher_authority: '/higher-authority/dashboard',
      admin: '/admin/dashboard'
    };
    
    const target =
      redirectPath && typeof redirectPath === 'string' && redirectPath.startsWith('/')
        ? redirectPath
        : roleRoutes[userData.user.role] || '/';
    // Give the browser a brief tick to persist cookie/localStorage before navigation.
    await new Promise((resolve) => setTimeout(resolve, 50));

    // Force a full navigation so the proxy receives the cookie.
    if (typeof window !== 'undefined') {
      window.location.assign(target);
      return;
    }
    router.push(target);
  };

  return (
    <AuthContext.Provider value={{ user, loading, sessionVerified, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

function getJwtExpMs(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const payloadJson = base64UrlDecode(parts[1]);
    const payload = JSON.parse(payloadJson);
    if (!payload?.exp) return null;
    return payload.exp * 1000;
  } catch {
    return null;
  }
}

function base64UrlDecode(input) {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  return decodeURIComponent(
    atob(padded)
      .split('')
      .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
      .join('')
  );
}
