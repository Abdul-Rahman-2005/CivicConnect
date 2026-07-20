'use client';

import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { getSocketUrl } from '@/utils/config';

const SocketContext = createContext({
  socket: null,
  connected: false,
  on: () => {},
  off: () => {},
});

const PUBLIC_PATHS = new Set(['/', '/login', '/signup', '/forgot-password', '/reset-password']);

function getAuthToken() {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem('token');
  if (!raw) return null;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function SocketProvider({ children }) {
  const { user, loading, sessionVerified } = useAuth();
  const pathname = usePathname();
  const [connected, setConnected] = useState(false);
  const [socket, setSocket] = useState(null);
  const socketRef = useRef(null);

  useEffect(() => {
    if (loading) return;

    const token = getAuthToken();
    const onPublicPage = PUBLIC_PATHS.has(pathname);
    const shouldConnect = sessionVerified && user && token && !onPublicPage;

    if (!shouldConnect) {
      if (socketRef.current) {
        socketRef.current.removeAllListeners();
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setSocket(null);
      setConnected(false);
      return;
    }

    const socket = io(getSocketUrl(), {
      auth: { token },
      path: '/socket.io',
      transports: ['polling', 'websocket'],
      upgrade: true,
      reconnection: true,
      reconnectionDelay: 2000,
      reconnectionAttempts: 10,
      timeout: 20000,
    });

    socketRef.current = socket;
    setSocket(socket);

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    let lastErrorLog = 0;
    const onConnectError = (err) => {
      const msg = err?.message || 'unknown';
      const now = Date.now();
      if (now - lastErrorLog < 8000) return;
      lastErrorLog = now;

      if (
        msg.includes('Authentication') ||
        msg.includes('token') ||
        msg.includes('approved') ||
        msg.includes('inactive') ||
        msg.includes('not found')
      ) {
        console.warn('[Socket] Auth failed:', msg);
      } else if (msg !== 'websocket error' && msg !== 'xhr poll error') {
        console.warn('[Socket] Connection error:', msg);
      }
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);

    if (socket.connected) setConnected(true);

    const hb = setInterval(() => {
      if (socket.connected) socket.emit('heartbeat');
    }, 30000);

    return () => {
      clearInterval(hb);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.disconnect();
      if (socketRef.current === socket) {
        socketRef.current = null;
        setSocket(null);
      }
      setConnected(false);
    };
  }, [user, loading, sessionVerified, pathname]);

  const on = useCallback((event, handler) => {
    socketRef.current?.on(event, handler);
  }, []);

  const off = useCallback((event, handler) => {
    socketRef.current?.off(event, handler);
  }, []);

  return (
    <SocketContext.Provider
      value={{
        socket,
        connected,
        on,
        off,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
