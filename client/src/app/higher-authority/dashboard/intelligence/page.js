'use client';

import { useEffect, useState, useCallback } from 'react';
import Navbar from '../../../../components/ui/Navbar';
import Sidebar from '../../../../components/ui/Sidebar';
import Card from '../../../../components/ui/Card';
import ProtectedRoute from '../../../../components/ProtectedRoute';
import { apiFetch } from '../../../../utils/api';
import { useRealtimeSync } from '../../../../hooks/useRealtimeSync';
import { Loader2, Brain, AlertTriangle, Clock, Activity, CheckCircle2 } from 'lucide-react';

const SEVERITY_STYLES = {
  critical: { bg: 'bg-brand-red/10', border: 'border-brand-red/20', text: 'text-brand-red', icon: <AlertTriangle className="w-5 h-5 text-brand-red" /> },
  warning: { bg: 'bg-brand-orange/10', border: 'border-brand-orange/20', text: 'text-brand-orange', icon: <Clock className="w-5 h-5 text-brand-orange" /> },
  info: { bg: 'bg-brand-navy/10', border: 'border-brand-navy/20', text: 'text-brand-navy', icon: <Activity className="w-5 h-5 text-brand-navy" /> },
  positive: { bg: 'bg-brand-emerald/10', border: 'border-brand-emerald/20', text: 'text-brand-emerald', icon: <CheckCircle2 className="w-5 h-5 text-brand-emerald" /> },
};

const RISK_COLORS = { critical: 'bg-brand-red', high: 'bg-brand-orange', moderate: 'bg-brand-gold', low: 'bg-brand-emerald' };

export default function HAIntelligencePage() {
  return (
    <ProtectedRoute allowedRoles={['higher_authority']}>
      <HAIntelligenceContent />
    </ProtectedRoute>
  );
}

function HAIntelligenceContent() {
  const [insights, setInsights] = useState([]);
  const [forecasts, setForecasts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('insights');

  const fetchData = useCallback(async () => {
    try {
      const [insRes, fcRes] = await Promise.all([
        apiFetch('/api/intelligence/insights'),
        apiFetch('/api/intelligence/escalation-forecast'),
      ]);
      setInsights(insRes.data || []);
      setForecasts(fcRes.data || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useRealtimeSync(fetchData, ['issue:new', 'issue:update', 'issue:escalated']);

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-brand-white"><Loader2 className="w-10 h-10 animate-spin text-brand-gold" /></div>;

  return (
    <div className="min-h-screen bg-brand-white">
      <Navbar />
      <div className="flex">
        <Sidebar role="higher_authority" />
        <main className="flex-1 p-6 lg:p-10 max-w-7xl mx-auto">
          <header className="mb-8 animate-in flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-gold/10 flex items-center justify-center">
              <Brain className="w-5 h-5 text-brand-gold" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Regional Intelligence</h1>
              <p className="text-brand-slate font-medium mt-0.5">AI-powered insights & escalation predictions</p>
            </div>
          </header>

          <div className="grid grid-cols-3 gap-4 mb-8">
            <Card hover={false} className="border-slate-100 text-center py-4">
              <p className="text-2xl font-black text-brand-red">{insights.filter(i => i.severity === 'critical').length}</p>
              <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mt-1">Critical Alerts</p>
            </Card>
            <Card hover={false} className="border-slate-100 text-center py-4">
              <p className="text-2xl font-black text-brand-orange">{forecasts.filter(f => f.level === 'critical' || f.level === 'high').length}</p>
              <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mt-1">High-Risk Issues</p>
            </Card>
            <Card hover={false} className="border-slate-100 text-center py-4">
              <p className="text-2xl font-black text-brand-emerald">{insights.filter(i => i.severity === 'positive').length}</p>
              <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mt-1">Positive Trends</p>
            </Card>
          </div>

          <div className="flex gap-2 mb-6">
            {['insights', 'forecasts'].map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all capitalize ${tab === t ? 'bg-brand-navy text-white' : 'bg-slate-100 text-brand-slate hover:bg-slate-200'}`}>
                {t === 'insights' ? `Insights (${insights.length})` : `Escalation Risk (${forecasts.length})`}
              </button>
            ))}
          </div>

          {tab === 'insights' && (
            <div className="space-y-3">
              {insights.length === 0 ? (
                <Card hover={false} className="py-16 text-center border-slate-100">
                  <CheckCircle2 className="w-12 h-12 text-brand-emerald mx-auto mb-3" />
                  <p className="font-bold text-brand-navy">All Clear</p>
                </Card>
              ) : insights.map((insight, i) => {
                const style = SEVERITY_STYLES[insight.severity] || SEVERITY_STYLES.info;
                return (
                  <div key={i} className={`p-5 rounded-xl border ${style.border} ${style.bg} flex items-start gap-4 animate-in`} style={{ animationDelay: `${i * 80}ms` }}>
                    <div className="shrink-0 mt-0.5">{style.icon}</div>
                    <div className="flex-1">
                      <p className={`text-sm font-bold ${style.text}`}>{insight.title}</p>
                      <p className="text-xs text-brand-slate mt-1">{insight.message}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'forecasts' && (
            <Card hover={false} className="p-0 overflow-hidden border-slate-100">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50/50 border-b border-slate-100">
                      <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Issue</th>
                      <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Risk</th>
                      <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Delay</th>
                      <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Assigned</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {forecasts.length === 0 ? (
                      <tr><td colSpan="4" className="px-6 py-12 text-center text-brand-slate">No risks detected.</td></tr>
                    ) : forecasts.map(f => (
                      <tr key={f._id} className="hover:bg-slate-50/30 transition-colors">
                        <td className="px-6 py-3"><p className="text-sm font-bold text-brand-navy capitalize">{f.category}</p><p className="text-[10px] text-brand-slate truncate max-w-[180px]">{f.address}</p></td>
                        <td className="px-6 py-3"><div className="flex items-center gap-2"><div className="w-16 h-2 bg-slate-100 rounded-full overflow-hidden"><div className={`h-full rounded-full ${RISK_COLORS[f.level]}`} style={{ width: `${f.riskPercent}%` }} /></div><span className="text-xs font-black">{f.riskPercent}%</span></div></td>
                        <td className="px-6 py-3 text-xs font-medium text-brand-slate">{f.predictedDelay}</td>
                        <td className="px-6 py-3 text-xs font-medium text-brand-navy">{f.assignedTo}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
}
