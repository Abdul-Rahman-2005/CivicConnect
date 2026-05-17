'use client';

import { useEffect, useState } from 'react';
import Navbar from '../../../../components/ui/Navbar';
import Sidebar from '../../../../components/ui/Sidebar';
import Card from '../../../../components/ui/Card';
import ProtectedRoute from '../../../../components/ProtectedRoute';
import { apiFetch } from '../../../../utils/api';
import { Loader2 } from 'lucide-react';

export default function MunicipalityStatsPage() {
  return (
    <ProtectedRoute allowedRoles={['municipality']}>
      <StatsContent />
    </ProtectedRoute>
  );
}

function StatsContent() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/api/issues/stats/municipality')
      .then((r) => setStats(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-white">
        <Loader2 className="w-10 h-10 animate-spin text-brand-gold" />
      </div>
    );
  }

  const items = [
    { label: 'Total assigned', value: stats?.total ?? 0 },
    { label: 'Resolution rate', value: `${stats?.resolutionRate ?? 0}%` },
    { label: 'Avg completion (hrs)', value: stats?.avgResolutionHours ?? 0 },
    { label: 'Pending workload', value: stats?.pending ?? 0 },
    { label: 'In progress', value: stats?.inProgress ?? 0 },
    { label: 'Resolved', value: stats?.resolved ?? 0 },
    { label: 'Escalations', value: stats?.escalated ?? 0 },
    { label: 'Citizen satisfaction', value: stats?.satisfactionScore ?? '—' },
  ];

  return (
    <div className="min-h-screen bg-brand-white">
      <Navbar />
      <div className="flex">
        <Sidebar role="municipality" />
        <main className="flex-1 p-6 lg:p-10 max-w-5xl mx-auto">
          <header className="mb-10">
            <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Performance</h1>
            <p className="text-brand-slate font-medium mt-1">Resolution analytics and workload metrics.</p>
          </header>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {items.map((s) => (
              <Card key={s.label} hover={false} className="border-slate-100 p-6">
                <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-2">{s.label}</p>
                <p className="text-3xl font-black text-brand-navy">{s.value}</p>
              </Card>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
