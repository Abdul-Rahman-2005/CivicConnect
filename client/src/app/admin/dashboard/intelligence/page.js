'use client';

import { useEffect, useState, useCallback } from 'react';
import Navbar from '../../../../components/ui/Navbar';
import Sidebar from '../../../../components/ui/Sidebar';
import Card from '../../../../components/ui/Card';
import Badge from '../../../../components/ui/Badge';
import ProtectedRoute from '../../../../components/ProtectedRoute';
import { apiFetch } from '../../../../utils/api';
import { useRealtimeSync } from '../../../../hooks/useRealtimeSync';
import {
  Loader2, Brain, AlertTriangle, TrendingUp, TrendingDown,
  Clock, Shield, Zap, Users, Activity, CheckCircle2,
} from 'lucide-react';

const SEVERITY_STYLES = {
  critical: { bg: 'bg-brand-red/10', border: 'border-brand-red/20', text: 'text-brand-red', icon: <AlertTriangle className="w-5 h-5 text-brand-red" /> },
  warning: { bg: 'bg-brand-orange/10', border: 'border-brand-orange/20', text: 'text-brand-orange', icon: <Clock className="w-5 h-5 text-brand-orange" /> },
  info: { bg: 'bg-brand-navy/10', border: 'border-brand-navy/20', text: 'text-brand-navy', icon: <Activity className="w-5 h-5 text-brand-navy" /> },
  positive: { bg: 'bg-brand-emerald/10', border: 'border-brand-emerald/20', text: 'text-brand-emerald', icon: <CheckCircle2 className="w-5 h-5 text-brand-emerald" /> },
};

const RISK_COLORS = {
  critical: 'bg-brand-red',
  high: 'bg-brand-orange',
  moderate: 'bg-brand-gold',
  low: 'bg-brand-emerald',
};

const PRIORITY_STYLES = {
  Critical: 'bg-brand-red/10 text-brand-red border-brand-red/20',
  High: 'bg-brand-orange/10 text-brand-orange border-brand-orange/20',
  Medium: 'bg-brand-gold/10 text-brand-gold border-brand-gold/20',
  Low: 'bg-slate-100 text-brand-slate border-slate-200',
};

export default function IntelligencePage() {
  return (
    <ProtectedRoute allowedRoles={['admin', 'higher_authority']}>
      <IntelligenceContent />
    </ProtectedRoute>
  );
}

function IntelligenceContent() {
  const [insights, setInsights] = useState([]);
  const [forecasts, setForecasts] = useState([]);
  const [priorities, setPriorities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('insights');

  const fetchData = useCallback(async () => {
    try {
      const [insRes, fcRes, prRes] = await Promise.all([
        apiFetch('/api/intelligence/insights'),
        apiFetch('/api/intelligence/escalation-forecast'),
        apiFetch('/api/intelligence/priorities'),
      ]);
      setInsights(insRes.data || []);
      setForecasts(fcRes.data || []);
      setPriorities(prRes.data || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useRealtimeSync(fetchData, ['issue:new', 'issue:update', 'issue:escalated']);

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-brand-white"><Loader2 className="w-10 h-10 animate-spin text-brand-gold" /></div>;

  const criticalForecasts = forecasts.filter(f => f.level === 'critical' || f.level === 'high');

  return (
    <div className="min-h-screen bg-brand-white">
      <Navbar />
      <div className="flex">
        <Sidebar role="admin" />
        <main className="flex-1 p-6 lg:p-10 max-w-7xl mx-auto">
          <header className="mb-8 animate-in flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-gold/10 flex items-center justify-center">
              <Brain className="w-5 h-5 text-brand-gold" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Intelligence Center</h1>
              <p className="text-brand-slate font-medium mt-0.5">AI-powered insights, predictions & prioritization</p>
            </div>
          </header>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <Card hover={false} className="border-slate-100 text-center py-4">
              <p className="text-2xl font-black text-brand-red">{criticalForecasts.length}</p>
              <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mt-1">High-Risk Issues</p>
            </Card>
            <Card hover={false} className="border-slate-100 text-center py-4">
              <p className="text-2xl font-black text-brand-navy">{insights.filter(i => i.severity === 'critical').length}</p>
              <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mt-1">Critical Alerts</p>
            </Card>
            <Card hover={false} className="border-slate-100 text-center py-4">
              <p className="text-2xl font-black text-brand-orange">{priorities.filter(p => p.priority === 'Critical').length}</p>
              <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mt-1">Critical Priority</p>
            </Card>
            <Card hover={false} className="border-slate-100 text-center py-4">
              <p className="text-2xl font-black text-brand-emerald">{insights.filter(i => i.severity === 'positive').length}</p>
              <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mt-1">Positive Trends</p>
            </Card>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mb-6">
            {['insights', 'forecasts', 'priorities'].map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all capitalize ${tab === t ? 'bg-brand-navy text-white' : 'bg-slate-100 text-brand-slate hover:bg-slate-200'}`}>
                {t === 'insights' ? `Insights (${insights.length})` : t === 'forecasts' ? `Escalation Risk (${forecasts.length})` : `Priority Queue (${priorities.length})`}
              </button>
            ))}
          </div>

          {/* Insights Tab */}
          {tab === 'insights' && (
            <div className="space-y-3">
              {insights.length === 0 ? (
                <Card hover={false} className="py-16 text-center border-slate-100">
                  <CheckCircle2 className="w-12 h-12 text-brand-emerald mx-auto mb-3" />
                  <p className="font-bold text-brand-navy">All Clear</p>
                  <p className="text-xs text-brand-slate mt-1">No actionable insights right now.</p>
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
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${style.bg} ${style.text} border ${style.border}`}>{insight.severity}</span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Forecasts Tab */}
          {tab === 'forecasts' && (
            <Card hover={false} className="p-0 overflow-hidden border-slate-100">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50/50 border-b border-slate-100">
                      <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Issue</th>
                      <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Risk</th>
                      <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Predicted Delay</th>
                      <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Factors</th>
                      <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Assigned</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {forecasts.length === 0 ? (
                      <tr><td colSpan="5" className="px-6 py-12 text-center text-brand-slate font-medium">No escalation risks detected.</td></tr>
                    ) : forecasts.map(f => (
                      <tr key={f._id} className="hover:bg-slate-50/30 transition-colors">
                        <td className="px-6 py-3">
                          <p className="text-sm font-bold text-brand-navy capitalize">{f.category}</p>
                          <p className="text-[10px] text-brand-slate truncate max-w-[180px]">{f.address}</p>
                        </td>
                        <td className="px-6 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-20 h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div className={`h-full rounded-full ${RISK_COLORS[f.level]}`} style={{ width: `${f.riskPercent}%` }} />
                            </div>
                            <span className="text-xs font-black text-brand-navy">{f.riskPercent}%</span>
                          </div>
                        </td>
                        <td className="px-6 py-3 text-xs font-medium text-brand-slate">{f.predictedDelay}</td>
                        <td className="px-6 py-3">
                          <p className="text-[10px] text-brand-slate max-w-[200px] truncate">{f.factors?.join('; ')}</p>
                        </td>
                        <td className="px-6 py-3 text-xs font-medium text-brand-navy">{f.assignedTo}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* Priorities Tab */}
          {tab === 'priorities' && (
            <Card hover={false} className="p-0 overflow-hidden border-slate-100">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50/50 border-b border-slate-100">
                      <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">#</th>
                      <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Issue</th>
                      <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Priority</th>
                      <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Score</th>
                      <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Confidence</th>
                      <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {priorities.length === 0 ? (
                      <tr><td colSpan="6" className="px-6 py-12 text-center text-brand-slate font-medium">No active issues to prioritize.</td></tr>
                    ) : priorities.slice(0, 25).map((p, i) => (
                      <tr key={p._id} className="hover:bg-slate-50/30 transition-colors">
                        <td className="px-6 py-3 text-sm font-black text-brand-slate">{i + 1}</td>
                        <td className="px-6 py-3">
                          <p className="text-sm font-bold text-brand-navy capitalize">{p.category}</p>
                          <p className="text-[10px] text-brand-slate truncate max-w-[160px]">{p.address}</p>
                        </td>
                        <td className="px-6 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${PRIORITY_STYLES[p.priority]}`}>{p.priority}</span>
                        </td>
                        <td className="px-6 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-12 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full rounded-full bg-brand-navy" style={{ width: `${p.score}%` }} />
                            </div>
                            <span className="text-xs font-bold text-brand-navy">{p.score}</span>
                          </div>
                        </td>
                        <td className="px-6 py-3 text-xs font-medium text-brand-slate">{p.confidence}%</td>
                        <td className="px-6 py-3"><p className="text-[10px] text-brand-slate max-w-[200px] truncate">{p.reason}</p></td>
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
