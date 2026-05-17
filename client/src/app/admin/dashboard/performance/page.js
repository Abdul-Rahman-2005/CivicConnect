'use client';

import { useEffect, useState, useCallback } from 'react';
import Navbar from '../../../../components/ui/Navbar';
import Sidebar from '../../../../components/ui/Sidebar';
import Card from '../../../../components/ui/Card';
import Badge from '../../../../components/ui/Badge';
import ProtectedRoute from '../../../../components/ProtectedRoute';
import { apiFetch } from '../../../../utils/api';
import { useRealtimeSync } from '../../../../hooks/useRealtimeSync';
import { exportToCSV, formatPerformanceForExport } from '../../../../utils/exportCSV';
import { Loader2, Trophy, AlertTriangle, Clock, TrendingUp, TrendingDown, Award, Download } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const GRADE_STYLES = {
  Excellent: 'bg-brand-emerald/10 text-brand-emerald border-brand-emerald/20',
  Good: 'bg-brand-teal/10 text-brand-teal border-brand-teal/20',
  Average: 'bg-brand-orange/10 text-brand-orange border-brand-orange/20',
  Poor: 'bg-brand-red/10 text-brand-red border-brand-red/20',
  Critical: 'bg-red-900/10 text-red-900 border-red-900/20',
};

export default function PerformancePage() {
  return (
    <ProtectedRoute allowedRoles={['admin', 'higher_authority']}>
      <PerformanceContent />
    </ProtectedRoute>
  );
}

function PerformanceContent() {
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
  useRealtimeSync(fetchData, ['issue:new', 'issue:update', 'issue:escalated']);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-brand-white"><Loader2 className="w-10 h-10 animate-spin text-brand-gold" /></div>;
  }

  const top3 = munis.slice(0, 3);
  const delayed = munis.filter(m => m.grade === 'Poor' || m.grade === 'Critical');
  const chartData = munis.slice(0, 10).map(m => ({ name: m.name?.substring(0, 12), score: m.score, resolved: m.resolved, escalated: m.escalated }));

  return (
    <div className="min-h-screen bg-brand-white">
      <Navbar />
      <div className="flex">
        <Sidebar role="admin" />
        <main className="flex-1 p-6 lg:p-10 max-w-7xl mx-auto">
          <header className="mb-8 animate-in flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Municipality Performance</h1>
              <p className="text-brand-slate font-medium mt-1">Ranking, scoring & workload intelligence</p>
            </div>
            <button
              onClick={() => exportToCSV(formatPerformanceForExport(munis), 'municipality_performance.csv')}
              className="px-4 py-2 bg-white border border-slate-100 rounded-xl text-xs font-bold text-brand-slate hover:bg-slate-50 transition-all flex items-center gap-2"
            >
              <Download className="w-4 h-4" /> Export CSV
            </button>
          </header>

          {/* Top Performers */}
          <section className="mb-8">
            <h2 className="text-xs font-black text-brand-slate uppercase tracking-widest mb-4">Top Performers</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {top3.map((m, i) => (
                <Card key={m._id} hover={false} className="border-slate-100 relative overflow-hidden">
                  <div className="absolute top-3 right-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black ${i === 0 ? 'bg-brand-gold text-white' : 'bg-slate-100 text-brand-slate'}`}>
                      #{i + 1}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-navy/10 flex items-center justify-center">
                      {i === 0 ? <Trophy className="w-5 h-5 text-brand-gold" /> : <Award className="w-5 h-5 text-brand-navy" />}
                    </div>
                    <div>
                      <p className="font-bold text-brand-navy text-sm">{m.name}</p>
                      <p className="text-[10px] font-bold text-brand-slate">{m.district}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${GRADE_STYLES[m.grade]}`}>{m.grade}</span>
                    <span className="text-sm font-black text-brand-navy">{m.score}pts</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center mt-3">
                    <div><p className="text-lg font-black text-brand-emerald">{m.resolved}</p><p className="text-[9px] font-bold text-brand-slate">Resolved</p></div>
                    <div><p className="text-lg font-black text-brand-navy">{m.resolutionRate}%</p><p className="text-[9px] font-bold text-brand-slate">Rate</p></div>
                    <div><p className="text-lg font-black text-brand-orange">{m.avgResolutionHours}h</p><p className="text-[9px] font-bold text-brand-slate">Avg Time</p></div>
                  </div>
                </Card>
              ))}
            </div>
          </section>

          {/* Performance Chart */}
          {chartData.length > 0 && (
            <Card hover={false} className="p-6 border-slate-100 mb-8">
              <h3 className="text-sm font-black text-brand-navy uppercase tracking-widest mb-4">Score Comparison (Top 10)</h3>
              <div className="h-64">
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

          {/* Delayed Municipalities */}
          {delayed.length > 0 && (
            <section className="mb-8">
              <h2 className="text-xs font-black text-brand-red uppercase tracking-widest mb-4 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" /> Attention Required
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {delayed.map(m => (
                  <Card key={m._id} hover={false} className="border-brand-red/10 bg-brand-red/[0.02]">
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-bold text-brand-navy">{m.name}</p>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${GRADE_STYLES[m.grade]}`}>{m.grade}</span>
                    </div>
                    <div className="grid grid-cols-4 gap-2 text-center">
                      <div><p className="text-sm font-black text-brand-navy">{m.pending}</p><p className="text-[9px] font-bold text-brand-slate">Backlog</p></div>
                      <div><p className="text-sm font-black text-brand-red">{m.escalated}</p><p className="text-[9px] font-bold text-brand-slate">Escalated</p></div>
                      <div><p className="text-sm font-black text-brand-orange">{m.escalationRate}%</p><p className="text-[9px] font-bold text-brand-slate">Esc. Rate</p></div>
                      <div><p className="text-sm font-black text-brand-slate">{m.avgResolutionHours}h</p><p className="text-[9px] font-bold text-brand-slate">Avg Time</p></div>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* Full Leaderboard Table */}
          <Card hover={false} className="p-0 overflow-hidden border-slate-100">
            <div className="px-6 py-4 border-b border-slate-50">
              <h3 className="text-sm font-black text-brand-navy uppercase tracking-widest">Full Rankings</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100">
                    <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">#</th>
                    <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Municipality</th>
                    <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Grade</th>
                    <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Score</th>
                    <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Total</th>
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
                        <p className="text-[10px] text-brand-slate">{m.district}, {m.state}</p>
                      </td>
                      <td className="px-6 py-3"><span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${GRADE_STYLES[m.grade]}`}>{m.grade}</span></td>
                      <td className="px-6 py-3 text-sm font-black text-brand-navy">{m.score}</td>
                      <td className="px-6 py-3 text-sm font-medium text-brand-slate">{m.total}</td>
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
