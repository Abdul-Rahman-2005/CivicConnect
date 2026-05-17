'use client';

import { useEffect, useState, useCallback } from 'react';
import Navbar from '../../../components/ui/Navbar';
import Sidebar from '../../../components/ui/Sidebar';
import Card from '../../../components/ui/Card';
import Badge from '../../../components/ui/Badge';
import ProtectedRoute from '../../../components/ProtectedRoute';
import { apiFetch } from '../../../utils/api';
import { useSocket } from '../../../context/SocketContext';
import { useRealtimeSync } from '../../../hooks/useRealtimeSync';
import {
  ShieldCheck, ShieldAlert, Users, Building2,
  AlertTriangle, Activity, Loader2, Wifi, WifiOff,
} from 'lucide-react';

export default function AdminDashboard() {
  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <AdminGlobalCommand />
    </ProtectedRoute>
  );
}

function AdminGlobalCommand() {
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [presence, setPresence] = useState({ total: 0, citizens: 0, municipalities: 0, authorities: 0, admins: 0 });
  const { on, off, socket, connected } = useSocket();

  const fetchData = useCallback(async () => {
    try {
      const [s, a] = await Promise.all([
        apiFetch('/api/admin/stats'),
        apiFetch('/api/admin/recent-activity'),
      ]);
      setStats(s.data);
      setActivity(a.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Realtime data sync
  useRealtimeSync(fetchData, ['issue:new', 'issue:update', 'issue:escalated']);

  // Presence tracking
  useEffect(() => {
    const handlePresence = (data) => setPresence(data);
    on('presence:update', handlePresence);
    on('presence:stats', handlePresence);
    if (socket?.connected) socket.emit('presence:request');
    return () => {
      off('presence:update', handlePresence);
      off('presence:stats', handlePresence);
    };
  }, [on, off, socket, connected]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-white">
        <Loader2 className="w-10 h-10 animate-spin text-brand-gold" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-white">
      <Navbar />
      <div className="flex">
        <Sidebar role="admin" />
        <main className="flex-1 p-6 lg:p-10 max-w-7xl mx-auto">
          <header className="mb-10 animate-in flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Global Command</h1>
              <p className="text-brand-slate font-medium mt-1">Platform analytics and system health overview.</p>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-100 bg-white">
              {connected ? (
                <Wifi className="w-4 h-4 text-brand-emerald" />
              ) : (
                <WifiOff className="w-4 h-4 text-brand-red" />
              )}
              <span className="text-xs font-bold text-brand-slate">
                {connected ? 'Live' : 'Offline'}
              </span>
            </div>
          </header>

          {/* Live Presence */}
          <section className="mb-8">
            <h2 className="text-xs font-black text-brand-slate uppercase tracking-widest mb-3">Live Sessions</h2>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <PresenceCard label="Online" value={presence.total} color="emerald" />
              <PresenceCard label="Citizens" value={presence.citizens} color="navy" />
              <PresenceCard label="Municipalities" value={presence.municipalities} color="orange" />
              <PresenceCard label="Authorities" value={presence.authorities} color="navy" />
              <PresenceCard label="Admins" value={presence.admins} color="emerald" />
            </div>
          </section>

          {/* Platform Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
            <StatCard label="Total Users" value={stats?.totalUsers ?? 0} icon={<Users />} color="navy" />
            <StatCard label="Pending Approvals" value={stats?.pendingApprovals ?? 0} icon={<ShieldAlert />} color="orange" />
            <StatCard label="Active Authorities" value={stats?.activeAuthorities ?? 0} icon={<ShieldCheck />} color="emerald" />
            <StatCard label="Municipalities" value={stats?.activeMunicipalities ?? 0} icon={<Building2 />} color="navy" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
            <StatCard label="Total Issues" value={stats?.totalIssues ?? 0} icon={<Activity />} color="navy" />
            <StatCard label="Open Issues" value={stats?.openIssues ?? 0} icon={<AlertTriangle />} color="orange" />
            <StatCard label="Escalated" value={stats?.escalatedIssues ?? 0} icon={<ShieldAlert />} color="orange" />
            <StatCard label="System Health" value={stats?.securityStatus ?? 'Normal'} icon={<ShieldCheck />} color="emerald" />
          </div>

          <section>
            <h2 className="text-xl font-bold text-brand-navy mb-6">Recent Activity</h2>
            <Card className="p-0 overflow-hidden border-slate-100">
              <div className="divide-y divide-slate-50">
                {activity.length === 0 ? (
                  <p className="px-6 py-12 text-center text-brand-slate font-medium">No recent activity.</p>
                ) : (
                  activity.map((n) => (
                    <div key={n._id} className="px-6 py-4 flex items-start justify-between gap-4">
                      <div>
                        <p className="font-bold text-brand-navy text-sm">{n.title}</p>
                        {n.body && <p className="text-xs text-brand-slate mt-0.5">{n.body}</p>}
                      </div>
                      <Badge variant={n.read ? 'resolved' : 'pending'}>{n.type}</Badge>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </section>
        </main>
      </div>
    </div>
  );
}

function PresenceCard({ label, value, color }) {
  const colorStyles = {
    orange: 'text-brand-orange bg-brand-orange/10',
    navy: 'text-brand-navy bg-brand-navy/10',
    emerald: 'text-brand-emerald bg-brand-emerald/10',
  };
  return (
    <div className={`rounded-xl px-4 py-3 ${colorStyles[color]} flex items-center justify-between`}>
      <span className="text-xs font-bold">{label}</span>
      <span className="text-lg font-black">{value}</span>
    </div>
  );
}

function StatCard({ label, value, icon, color }) {
  const colorStyles = {
    orange: 'bg-brand-orange/10 text-brand-orange',
    navy: 'bg-brand-navy/10 text-brand-navy',
    emerald: 'bg-brand-emerald/10 text-brand-emerald',
  };
  return (
    <Card hover={false} className="flex items-center gap-4 border-slate-100">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colorStyles[color]}`}>
        {icon}
      </div>
      <div>
        <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-1">{label}</p>
        <p className="text-2xl font-black text-brand-navy">{value}</p>
      </div>
    </Card>
  );
}
