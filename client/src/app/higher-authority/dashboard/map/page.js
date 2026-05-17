'use client';

import { useEffect, useState } from 'react';
import Navbar from '../../../../components/ui/Navbar';
import Sidebar from '../../../../components/ui/Sidebar';
import Card from '../../../../components/ui/Card';
import Badge from '../../../../components/ui/Badge';
import ProtectedRoute from '../../../../components/ProtectedRoute';
import MapVisualization from '../../../../components/MapVisualization';
import { apiFetch } from '../../../../utils/api';
import { Loader2 } from 'lucide-react';

export default function HigherAuthorityMapPage() {
  return (
    <ProtectedRoute allowedRoles={['higher_authority']}>
      <RegionalMapContent />
    </ProtectedRoute>
  );
}

function RegionalMapContent() {
  const [issues, setIssues] = useState([]);
  const [escalated, setEscalated] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const all = await apiFetch('/api/issues');
        setIssues(all.data || []);
      } catch (err) {
        console.error('Failed to load regional issues:', err.message);
      }
      try {
        const esc = await apiFetch('/api/higher-authority/escalations');
        setEscalated(esc.data || []);
      } catch (err) {
        console.error('Failed to load escalations:', err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="min-h-screen bg-brand-white">
      <Navbar />
      <div className="flex">
        <Sidebar role="higher_authority" />
        <main className="flex-1 p-6 lg:p-10 max-w-6xl mx-auto">
          <header className="mb-8">
            <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Regional Map</h1>
            <p className="text-brand-slate font-medium mt-1">Regional issue monitoring and escalations.</p>
          </header>

          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-10 h-10 animate-spin text-brand-gold" />
            </div>
          ) : (
            <>
              <MapVisualization issues={issues} />
              <section className="mt-10">
                <h2 className="text-xl font-bold text-brand-navy mb-4">Escalated Issues ({escalated.length})</h2>
                <div className="space-y-4">
                  {escalated.map((issue) => {
                    const days = Math.floor((Date.now() - new Date(issue.createdAt)) / 86400000);
                    return (
                      <Card key={issue._id} className="p-5 border-slate-100">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <Badge variant="pending">Escalated</Badge>
                          <span className="text-xs font-bold text-brand-slate capitalize">{issue.category}</span>
                        </div>
                        <p className="font-bold text-brand-navy">{issue.title || issue.description?.slice(0, 60)}</p>
                        <p className="text-xs text-brand-slate mt-1">{issue.address}</p>
                        <p className="text-xs text-brand-slate mt-2">
                          Municipality: {issue.assignedTo?.organizationName || issue.assignedTo?.name || '—'} · Delay: {days} days
                        </p>
                        <p className="text-xs text-brand-red font-bold mt-1">No resolution within escalation window</p>
                      </Card>
                    );
                  })}
                  {escalated.length === 0 && (
                    <p className="text-brand-slate font-medium">No escalated issues at this time.</p>
                  )}
                </div>
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
