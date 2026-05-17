'use client';

import { useEffect, useState, useCallback } from 'react';
import Navbar from '../../../../components/ui/Navbar';
import Sidebar from '../../../../components/ui/Sidebar';
import Card from '../../../../components/ui/Card';
import Badge from '../../../../components/ui/Badge';
import ProtectedRoute from '../../../../components/ProtectedRoute';
import { apiFetch } from '../../../../utils/api';
import { useRealtimeSync } from '../../../../hooks/useRealtimeSync';
import { Bell, CheckCircle2, ShieldAlert, Search, Filter, Loader2, AlertTriangle } from 'lucide-react';

const TYPE_ICONS = {
  issue_resolved: <CheckCircle2 className="w-4 h-4 text-brand-emerald" />,
  issue_assigned: <Bell className="w-4 h-4 text-brand-navy" />,
  issue_progress: <Bell className="w-4 h-4 text-brand-gold" />,
  escalation: <ShieldAlert className="w-4 h-4 text-brand-red" />,
  default: <Bell className="w-4 h-4 text-brand-slate" />,
};

const PRIORITY_COLORS = {
  urgent: 'bg-brand-red/10 text-brand-red',
  medium: 'bg-brand-orange/10 text-brand-orange',
  low: 'bg-slate-100 text-brand-slate',
};

export default function NotificationsPage() {
  return (
    <ProtectedRoute allowedRoles={['citizen', 'municipality', 'higher_authority', 'admin']}>
      <NotificationsContent />
    </ProtectedRoute>
  );
}

function NotificationsContent() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQ, setSearchQ] = useState('');
  const [filterType, setFilterType] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const res = await apiFetch('/api/notifications');
      setNotifications(res.data || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useRealtimeSync(fetchData, ['notification:new']);

  const markRead = async (id) => {
    await apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
    setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n));
  };

  const markAllRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'PATCH' });
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  let filtered = notifications;
  if (searchQ) {
    const q = searchQ.toLowerCase();
    filtered = filtered.filter(n => (n.title || '').toLowerCase().includes(q) || (n.message || n.body || '').toLowerCase().includes(q));
  }
  if (filterType) filtered = filtered.filter(n => n.type === filterType);

  // Group by date
  const grouped = {};
  filtered.forEach(n => {
    const day = new Date(n.createdAt).toLocaleDateString();
    if (!grouped[day]) grouped[day] = [];
    grouped[day].push(n);
  });

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="min-h-screen bg-brand-white">
      <Navbar />
      <div className="flex">
        <Sidebar role="citizen" />
        <main className="flex-1 p-6 lg:p-10 max-w-4xl mx-auto">
          <header className="mb-8 animate-in flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Notifications</h1>
              <p className="text-brand-slate font-medium mt-1">{unreadCount} unread</p>
            </div>
            {unreadCount > 0 && (
              <button onClick={markAllRead}
                className="px-4 py-2 bg-brand-navy text-white rounded-xl text-xs font-bold hover:bg-brand-slate transition-all">
                Mark All Read
              </button>
            )}
          </header>

          {/* Controls */}
          <div className="flex gap-3 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-slate/40" />
              <input value={searchQ} onChange={(e) => setSearchQ(e.target.value)} placeholder="Search notifications..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-100 rounded-xl text-sm font-medium text-brand-navy outline-none focus:ring-2 focus:ring-brand-gold/20" />
            </div>
            <select value={filterType} onChange={(e) => setFilterType(e.target.value)}
              className="px-4 py-2.5 bg-white border border-slate-100 rounded-xl text-sm font-bold text-brand-navy outline-none">
              <option value="">All Types</option>
              <option value="issue_resolved">Resolved</option>
              <option value="issue_progress">Progress</option>
              <option value="issue_assigned">Assigned</option>
              <option value="escalation">Escalation</option>
            </select>
          </div>

          {/* List */}
          {loading ? (
            <div className="py-20 text-center"><Loader2 className="w-8 h-8 animate-spin text-brand-gold mx-auto" /></div>
          ) : filtered.length === 0 ? (
            <Card hover={false} className="py-20 text-center border-slate-100">
              <Bell className="w-12 h-12 text-slate-200 mx-auto mb-4" />
              <p className="font-bold text-brand-navy">No notifications</p>
              <p className="text-xs text-brand-slate mt-1">You're all caught up!</p>
            </Card>
          ) : (
            Object.entries(grouped).map(([day, items]) => (
              <div key={day} className="mb-6">
                <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-3">{day}</p>
                <div className="space-y-2">
                  {items.map(n => (
                    <button key={n._id} type="button" onClick={() => !n.read && markRead(n._id)}
                      className={`w-full text-left p-4 rounded-xl border transition-all hover:shadow-soft ${n.read ? 'bg-white border-slate-100' : 'bg-brand-gold/[0.04] border-brand-gold/20'}`}>
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 shrink-0">{TYPE_ICONS[n.type] || TYPE_ICONS.default}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <p className="text-sm font-bold text-brand-navy truncate">{n.title}</p>
                            {!n.read && <div className="w-2 h-2 rounded-full bg-brand-gold shrink-0" />}
                          </div>
                          {(n.message || n.body) && <p className="text-xs text-brand-slate line-clamp-2">{n.message || n.body}</p>}
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-[10px] font-bold text-brand-slate/50">{new Date(n.createdAt).toLocaleTimeString()}</span>
                            {n.priority && <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${PRIORITY_COLORS[n.priority] || PRIORITY_COLORS.low}`}>{n.priority}</span>}
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </main>
      </div>
    </div>
  );
}
