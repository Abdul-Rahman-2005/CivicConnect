'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, Loader2 } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { useSocket } from '../context/SocketContext';
import { cn } from '../utils/cn';

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const ref = useRef(null);
  const { on, off } = useSocket();

  const load = useCallback(async () => {
    try {
      const [listRes, countRes] = await Promise.all([
        apiFetch('/api/notifications'),
        apiFetch('/api/notifications/unread-count'),
      ]);
      setItems(listRes.data || []);
      setUnread(countRes.data?.count ?? 0);
    } catch {
      /* ignore when logged out */
    }
  }, []);

  // Initial load
  useEffect(() => { load(); }, [load]);

  // Realtime: listen for new notifications via socket
  useEffect(() => {
    const onNew = (n) => {
      setItems((prev) => [n, ...prev].slice(0, 20));
      setUnread((c) => c + 1);
    };
    const onReadSync = (id) => {
      setItems((prev) => prev.map((n) => n._id === id ? { ...n, read: true } : n));
      setUnread((c) => Math.max(0, c - 1));
    };
    const onReadAllSync = () => {
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnread(0);
    };

    on('notification:new', onNew);
    on('notification:read_sync', onReadSync);
    on('notification:read_all_sync', onReadAllSync);
    return () => {
      off('notification:new', onNew);
      off('notification:read_sync', onReadSync);
      off('notification:read_all_sync', onReadAllSync);
    };
  }, [on, off]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const markRead = async (id) => {
    await apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
    setItems((prev) => prev.map((n) => n._id === id ? { ...n, read: true } : n));
    setUnread((c) => Math.max(0, c - 1));
  };

  const markAllRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'PATCH' });
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnread(0);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          if (!open) {
            setLoading(true);
            load().finally(() => setLoading(false));
          }
        }}
        className="p-2 text-brand-slate hover:text-brand-navy transition-colors relative"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unread > 0 && (
          <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 bg-brand-red text-white text-[9px] font-black rounded-full border-2 border-white flex items-center justify-center">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 max-h-96 overflow-hidden bg-white rounded-xl border border-slate-100 shadow-elevated z-[200]">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-50">
            <p className="text-xs font-black text-brand-navy uppercase tracking-widest">Notifications</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-[10px] font-bold text-brand-gold hover:text-brand-navy"
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-72 overflow-y-auto">
            {loading && items.length === 0 ? (
              <div className="p-8 flex justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-brand-gold" />
              </div>
            ) : items.length === 0 ? (
              <p className="p-6 text-sm font-medium text-brand-slate text-center">No notifications yet.</p>
            ) : (
              items.map((n) => (
                <button
                  key={n._id}
                  type="button"
                  onClick={() => !n.read && markRead(n._id)}
                  className={cn(
                    'w-full text-left px-4 py-3 border-b border-slate-50 hover:bg-slate-50 transition-colors',
                    !n.read && 'bg-brand-gold/5'
                  )}
                >
                  <p className="text-sm font-bold text-brand-navy">{n.title}</p>
                  {(n.body || n.message) ? (
                    <p className="text-xs text-brand-slate mt-0.5 line-clamp-2">{n.body || n.message}</p>
                  ) : null}
                  <p className="text-[10px] font-bold text-brand-slate/50 mt-1 uppercase">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
