'use client';

import { useEffect, useCallback, useRef } from 'react';
import { useSocket } from '../context/SocketContext';

/**
 * Hook that triggers a refresh callback when realtime events arrive.
 * Includes throttling to prevent excessive re-fetches.
 *
 * @param {Function} refreshFn - async function to re-fetch data
 * @param {string[]} events - socket event names to listen for
 * @param {number} throttleMs - minimum ms between refreshes (default 2000)
 */
export function useRealtimeSync(refreshFn, events = [], throttleMs = 2000) {
  const { on, off } = useSocket();
  const lastRef = useRef(0);

  const throttledRefresh = useCallback(() => {
    const now = Date.now();
    if (now - lastRef.current < throttleMs) return;
    lastRef.current = now;
    refreshFn();
  }, [refreshFn, throttleMs]);

  useEffect(() => {
    if (!events.length) return;

    events.forEach((evt) => on(evt, throttledRefresh));
    return () => events.forEach((evt) => off(evt, throttledRefresh));
  }, [events, on, off, throttledRefresh]);
}
