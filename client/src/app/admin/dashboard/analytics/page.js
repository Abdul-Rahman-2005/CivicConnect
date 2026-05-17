'use client';

import { useEffect, useState, useCallback } from 'react';
import Navbar from '../../../../components/ui/Navbar';
import Sidebar from '../../../../components/ui/Sidebar';
import Card from '../../../../components/ui/Card';
import ProtectedRoute from '../../../../components/ProtectedRoute';
import { apiFetch } from '../../../../utils/api';
import { useRealtimeSync } from '../../../../hooks/useRealtimeSync';
import { Loader2, TrendingUp, PieChart as PieIcon, BarChart3, Activity } from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar, AreaChart, Area, Legend,
} from 'recharts';

const COLORS = ['#0B1F3A', '#D4AF37', '#059669', '#F59E0B', '#DC2626', '#0D9488'];

export default function AnalyticsPage() {
  return (
    <ProtectedRoute allowedRoles={['admin', 'higher_authority']}>
      <AnalyticsContent />
    </ProtectedRoute>
  );
}

function AnalyticsContent() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);

  const fetchData = useCallback(async () => {
    try {
      const res = await apiFetch(`/api/analytics/advanced?days=${days}`);
      setData(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useRealtimeSync(fetchData, ['issue:new', 'issue:update', 'issue:escalated']);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-white">
        <Loader2 className="w-10 h-10 animate-spin text-brand-gold" />
      </div>
    );
  }

  const { trend = [], categories = [], statuses = [], escalations = [], resolutions = [], totals = {} } = data || {};

  return (
    <div className="min-h-screen bg-brand-white">
      <Navbar />
      <div className="flex">
        <Sidebar role="admin" />
        <main className="flex-1 p-6 lg:p-10 max-w-7xl mx-auto">
          <header className="mb-8 animate-in flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Advanced Analytics</h1>
              <p className="text-brand-slate font-medium mt-1">Platform intelligence & trend analysis</p>
            </div>
            <div className="flex gap-2">
              {[7, 30, 90].map((d) => (
                <button
                  key={d}
                  onClick={() => { setDays(d); setLoading(true); }}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${days === d ? 'bg-brand-navy text-white' : 'bg-slate-100 text-brand-slate hover:bg-slate-200'}`}
                >
                  {d}D
                </button>
              ))}
            </div>
          </header>

          {/* Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <MiniStat label="Total Issues" value={totals.totalIssues} icon={<Activity className="w-5 h-5" />} color="navy" />
            <MiniStat label="Resolved" value={totals.totalResolved} icon={<TrendingUp className="w-5 h-5" />} color="emerald" />
            <MiniStat label="Escalated" value={totals.totalEscalated} icon={<BarChart3 className="w-5 h-5" />} color="orange" />
            <MiniStat label="Users" value={totals.totalUsers} icon={<PieIcon className="w-5 h-5" />} color="navy" />
          </div>

          {/* Issue Trend + Escalation */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <Card hover={false} className="p-6 border-slate-100">
              <h3 className="text-sm font-black text-brand-navy uppercase tracking-widest mb-4">Issue Trend</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trend}>
                    <defs>
                      <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0B1F3A" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#0B1F3A" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#334155' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#334155' }} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }} />
                    <Area type="monotone" dataKey="count" stroke="#0B1F3A" strokeWidth={2} fill="url(#trendGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card hover={false} className="p-6 border-slate-100">
              <h3 className="text-sm font-black text-brand-navy uppercase tracking-widest mb-4">Escalation Frequency</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={escalations}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#334155' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#334155' }} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }} />
                    <Bar dataKey="count" fill="#DC2626" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Category Pie + Status Pie + Resolution Line */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            <Card hover={false} className="p-6 border-slate-100">
              <h3 className="text-sm font-black text-brand-navy uppercase tracking-widest mb-4">By Category</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={categories} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                      {categories.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 11, fontWeight: 700 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card hover={false} className="p-6 border-slate-100">
              <h3 className="text-sm font-black text-brand-navy uppercase tracking-widest mb-4">By Status</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statuses} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value">
                      {statuses.map((_, i) => <Cell key={i} fill={COLORS[(i + 2) % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 11, fontWeight: 700 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card hover={false} className="p-6 border-slate-100">
              <h3 className="text-sm font-black text-brand-navy uppercase tracking-widest mb-4">Monthly Resolutions</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={resolutions}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#334155' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#334155' }} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }} />
                    <Line type="monotone" dataKey="resolved" stroke="#059669" strokeWidth={2} dot={{ r: 4, fill: '#059669' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}

function MiniStat({ label, value, icon, color }) {
  const colors = {
    navy: 'bg-brand-navy/10 text-brand-navy',
    emerald: 'bg-brand-emerald/10 text-brand-emerald',
    orange: 'bg-brand-orange/10 text-brand-orange',
  };
  return (
    <Card hover={false} className="flex items-center gap-3 border-slate-100">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colors[color]}`}>{icon}</div>
      <div>
        <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest">{label}</p>
        <p className="text-xl font-black text-brand-navy">{value ?? 0}</p>
      </div>
    </Card>
  );
}
