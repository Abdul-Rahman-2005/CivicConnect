'use client';

import { useEffect, useMemo, useState } from 'react';
import Navbar from '../../../../components/ui/Navbar';
import Sidebar from '../../../../components/ui/Sidebar';
import Card from '../../../../components/ui/Card';
import Badge from '../../../../components/ui/Badge';
import ProtectedRoute from '../../../../components/ProtectedRoute';
import { apiFetch } from '../../../../utils/api';
import { Clock, Loader2 } from 'lucide-react';

export default function CitizenHistoryPage() {
  return (
    <ProtectedRoute allowedRoles={['citizen']}>
      <HistoryContent />
    </ProtectedRoute>
  );
}

function HistoryContent() {
  const [issues, setIssues] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/api/issues/my')
      .then((r) => setIssues(r.data || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    if (filter === 'all') return issues;
    if (filter === 'escalated') return issues.filter((i) => i.isEscalated);
    if (filter === 'pending') return issues.filter((i) => i.status === 'Pending');
    if (filter === 'in progress') return issues.filter((i) => i.status === 'In Progress');
    if (filter === 'resolved') return issues.filter((i) => i.status === 'Resolved');
    return issues;
  }, [issues, filter]);

  return (
    <div className="min-h-screen bg-brand-white">
      <Navbar />
      <div className="flex">
        <Sidebar role="citizen" />
        <main className="flex-1 p-6 lg:p-10 max-w-5xl mx-auto">
          <header className="mb-8">
            <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Issue History</h1>
            <p className="text-brand-slate font-medium mt-1">Track progress, timelines, and resolution proof.</p>
          </header>

          <div className="flex flex-wrap gap-2 mb-8">
            {['all', 'pending', 'in progress', 'resolved', 'escalated'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest border transition-all ${
                  filter === f ? 'bg-brand-navy text-white border-brand-navy' : 'bg-white text-brand-slate border-slate-100'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="flex justify-center py-20"><Loader2 className="w-10 h-10 animate-spin text-brand-gold" /></div>
          ) : (
            <div className="space-y-6">
              {filtered.map((issue) => (
                <Card key={issue._id} className="p-6 border-slate-100">
                  <div className="flex flex-col md:flex-row gap-6">
                    {issue.mediaUrl && (
                      <img src={issue.mediaUrl} alt="" className="w-full md:w-40 h-32 object-cover rounded-xl" />
                    )}
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <Badge variant={issue.status.toLowerCase().replace(' ', '-')}>{issue.status}</Badge>
                        {issue.isEscalated && <Badge variant="pending">Escalated</Badge>}
                        <span className="text-[10px] font-bold text-brand-slate uppercase">{issue.category}</span>
                      </div>
                      <h3 className="font-extrabold text-brand-navy text-lg capitalize">{issue.title || issue.category}</h3>
                      <p className="text-sm text-brand-slate mt-1">{issue.description}</p>
                      <p className="text-xs font-bold text-brand-slate/60 mt-2 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {new Date(issue.createdAt).toLocaleString()}
                      </p>
                      <p className="text-xs text-brand-slate mt-1">
                        Municipality: {issue.assignedTo?.organizationName || issue.assignedTo?.name || 'Unassigned'}
                      </p>
                      <div className="mt-3">
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-brand-gold transition-all" style={{ width: `${issue.progressPercent || 0}%` }} />
                        </div>
                        <p className="text-[10px] font-black text-brand-slate mt-1 uppercase">{issue.progressPercent || 0}% complete</p>
                      </div>
                      {issue.resolutionProof?.mediaUrl && (
                        <div className="mt-4 p-3 bg-emerald-50 rounded-xl border border-emerald-100">
                          <p className="text-xs font-black text-brand-emerald uppercase mb-2">Resolution proof</p>
                          <img src={issue.resolutionProof.mediaUrl} alt="Proof" className="w-full max-w-xs rounded-lg" />
                          {issue.resolutionProof.comments && (
                            <p className="text-xs text-brand-slate mt-2">{issue.resolutionProof.comments}</p>
                          )}
                        </div>
                      )}
                      {issue.history?.length > 0 && (
                        <div className="mt-4 border-t border-slate-50 pt-4">
                          <p className="text-[10px] font-black text-brand-navy uppercase tracking-widest mb-2">Timeline</p>
                          <ul className="space-y-2">
                            {issue.history.slice().reverse().map((h, idx) => (
                              <li key={idx} className="text-xs text-brand-slate">
                                <span className="font-bold text-brand-navy">{h.status}</span>
                                {h.comment && ` — ${h.comment}`}
                                <span className="text-brand-slate/50 ml-2">{new Date(h.updatedAt).toLocaleString()}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
              {filtered.length === 0 && (
                <p className="text-center text-brand-slate font-medium py-16">No issues in this filter.</p>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
