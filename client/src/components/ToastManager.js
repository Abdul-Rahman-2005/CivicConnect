'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSocket } from '../context/SocketContext';
import { Bell, CheckCircle2, AlertTriangle, ShieldAlert, X } from 'lucide-react';

const ICONS = {
  issue_resolved: <CheckCircle2 className="w-5 h-5 text-brand-emerald" />,
  issue_progress: <Bell className="w-5 h-5 text-brand-navy" />,
  escalation: <ShieldAlert className="w-5 h-5 text-brand-red" />,
  default: <Bell className="w-5 h-5 text-brand-gold" />,
};

const COLORS = {
  issue_resolved: 'border-l-brand-emerald',
  issue_progress: 'border-l-brand-navy',
  escalation: 'border-l-brand-red',
  default: 'border-l-brand-gold',
};

export default function ToastManager() {
  const { on, off } = useSocket();
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((notification) => {
    const id = notification._id || Date.now();
    setToasts((prev) => {
      if (prev.length >= 5) prev = prev.slice(1);
      return [...prev, { ...notification, _toastId: id }];
    });
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t._toastId !== id));
    }, 6000);
  }, []);

  const dismiss = useCallback((toastId) => {
    setToasts((prev) => prev.filter((t) => t._toastId !== toastId));
  }, []);

  useEffect(() => {
    const handler = (n) => addToast(n);
    on('notification:new', handler);
    return () => off('notification:new', handler);
  }, [on, off, addToast]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-3 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast._toastId}
          className={`pointer-events-auto bg-white rounded-xl shadow-elevated border border-slate-100 border-l-4 ${COLORS[toast.type] || COLORS.default} p-4 flex items-start gap-3 toast-in`}
        >
          <div className="shrink-0 mt-0.5">
            {ICONS[toast.type] || ICONS.default}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-brand-navy truncate">{toast.title}</p>
            {toast.message && (
              <p className="text-xs text-brand-slate mt-0.5 line-clamp-2">{toast.message}</p>
            )}
          </div>
          <button
            onClick={() => dismiss(toast._toastId)}
            className="shrink-0 p-1 text-brand-slate/40 hover:text-brand-slate transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
