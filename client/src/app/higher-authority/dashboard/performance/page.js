'use client';

import { useEffect, useState, useCallback } from 'react';
import Navbar from '../../../../components/ui/Navbar';
import Sidebar from '../../../../components/ui/Sidebar';
import Card from '../../../../components/ui/Card';
import ProtectedRoute from '../../../../components/ProtectedRoute';
import { apiFetch } from '../../../../utils/api';
import { useRealtimeSync } from '../../../../hooks/useRealtimeSync';
import { Loader2, Trophy, AlertTriangle, Clock, TrendingUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const GRADE_STYLES = {
  Excellent: 'bg-brand-emerald/10 text-brand-emerald border-brand-emerald/20',
  Good: 'bg-brand-teal/10 text-brand-teal border-brand-teal/20',
  Average: 'bg-brand-orange/10 text-brand-orange border-brand-orange/20',
  Poor: 'bg-brand-red/10 text-brand-red border-brand-red/20',
  Critical: 'bg-red-900/10 text-red-900 border-red-900/20',
};

export default function HAPerformancePage() {
  return (
    <ProtectedRoute allowedRoles={['higher_authority']}>
      <HAPerformanceContent />
    </ProtectedRoute>
  );
}

function HAPerformanceContent() {
  const [munis, setMunis] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const res = await apiFetch('/api/analytics/municipality-performance');
      setMunis(res.data || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useRealtimeSync(fetchData, ['issue:update', 'issue:escalated']);

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-brand-white"><Loader2 className="w-10 h-10 animate-spin text-brand-gold" /></div>;

  const delayed = munis.filter(m => m.grade === 'Poor' || m.grade === 'Critical');
  const chartData = munis.slice(0, 8).map(m => ({ name: m.name?.substring(0, 10), score: m.score, resolved: m.resolved }));

  return (
    <div className="min-h-screen bg-brand-white">
      <Navbar />
      <div className="flex">
        <Sidebar role="higher_authority" />
        <main className="flex-1 p-6 lg:p-10 max-w-7xl mx-auto">
          <header className="mb-8 animate-in">
            <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Municipality Oversight</h1>
            <p className="text-brand-slate font-medium mt-1">Performance monitoring & workload analysis</p>
          </header>

          {/* Summary */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <Card hover={false} className="border-slate-100 text-center py-5">
              <p className="text-2xl font-black text-brand-navy">{munis.length}</p>
              <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mt-1">Municipalities</p>
            </Card>
            <Card hover={false} className="border-slate-100 text-center py-5">
              <p className="text-2xl font-black text-brand-emerald">{munis.filter(m => m.grade === 'Excellent' || m.grade === 'Good').length}</p>
              <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mt-1">Performing Well</p>
            </Card>
            <Card hover={false} className="border-slate-100 text-center py-5">
              <p className="text-2xl font-black text-brand-red">{delayed.length}</p>
              <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mt-1">Attention Needed</p>
            </Card>
            <Card hover={false} className="border-slate-100 text-center py-5">
              <p className="text-2xl font-black text-brand-navy">{munis.length > 0 ? Math.round(munis.reduce((s, m) => s + m.score, 0) / munis.length) : 0}</p>
              <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mt-1">Avg Score</p>
            </Card>
          </div>

          {/* Chart */}
          {chartData.length > 0 && (
            <Card hover={false} className="p-6 border-slate-100 mb-8">
              <h3 className="text-sm font-black text-brand-navy uppercase tracking-widest mb-4">Score Comparison</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#334155' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#334155' }} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }} />
                    <Bar dataKey="score" fill="#0B1F3A" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}

          {/* Delayed Alert */}
          {delayed.length > 0 && (
            <section className="mb-8">
              <h2 className="text-xs font-black text-brand-red uppercase tracking-widest mb-3 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" /> Delayed Municipalities
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {delayed.map(m => (
                  <Card key={m._id} hover={false} className="border-brand-red/10 bg-brand-red/[0.02]">
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-bold text-brand-navy">{m.name}</p>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${GRADE_STYLES[m.grade]}`}>{m.grade}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div><p className="text-sm font-black text-brand-navy">{m.pending}</p><p className="text-[9px] font-bold text-brand-slate">Backlog</p></div>
                      <div><p className="text-sm font-black text-brand-red">{m.escalated}</p><p className="text-[9px] font-bold text-brand-slate">Escalated</p></div>
                      <div><p className="text-sm font-black text-brand-orange">{m.avgResolutionHours}h</p><p className="text-[9px] font-bold text-brand-slate">Avg Time</p></div>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* Full Table */}
          <Card hover={false} className="p-0 overflow-hidden border-slate-100">
            <div className="px-6 py-4 border-b border-slate-50">
              <h3 className="text-sm font-black text-brand-navy uppercase tracking-widest">All Rankings</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100">
                    <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">#</th>
                    <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Municipality</th>
                    <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Grade</th>
                    <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Score</th>
                    <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Resolved</th>
                    <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Escalated</th>
                    <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Avg Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {munis.map((m, i) => (
                    <tr key={m._id} className="hover:bg-slate-50/30 transition-colors">
                      <td className="px-6 py-3 text-sm font-black text-brand-slate">{i + 1}</td>
                      <td className="px-6 py-3">
                        <p className="text-sm font-bold text-brand-navy">{m.name}</p>
                        <p className="text-[10px] text-brand-slate">{m.district}</p>
                      </td>
                      <td className="px-6 py-3"><span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${GRADE_STYLES[m.grade]}`}>{m.grade}</span></td>
                      <td className="px-6 py-3 text-sm font-black text-brand-navy">{m.score}</td>
                      <td className="px-6 py-3 text-sm font-medium text-brand-emerald">{m.resolved}</td>
                      <td className="px-6 py-3 text-sm font-medium text-brand-red">{m.escalated}</td>
                      <td className="px-6 py-3 text-sm font-medium text-brand-slate">{m.avgResolutionHours}h</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </main>
      </div>
    </div>
  );
}
