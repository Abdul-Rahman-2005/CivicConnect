'use client';

import { useEffect, useState } from 'react';
import Navbar from '../../../../components/ui/Navbar';
import Sidebar from '../../../../components/ui/Sidebar';
import ProtectedRoute from '../../../../components/ProtectedRoute';
import MapVisualization from '../../../../components/MapVisualization';
import { apiFetch } from '../../../../utils/api';
import { Loader2 } from 'lucide-react';

export default function MunicipalityMapPage() {
  return (
    <ProtectedRoute allowedRoles={['municipality']}>
      <MapContent />
    </ProtectedRoute>
  );
}

function MapContent() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/api/issues/map')
      .then((r) => setIssues(r.data || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-brand-white">
      <Navbar />
      <div className="flex">
        <Sidebar role="municipality" />
        <main className="flex-1 p-6 lg:p-10 max-w-6xl mx-auto">
          <header className="mb-8">
            <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Jurisdiction Map</h1>
            <p className="text-brand-slate font-medium mt-1">Assigned issues in your municipality region.</p>
          </header>
          {loading ? (
            <div className="flex justify-center py-20"><Loader2 className="w-10 h-10 animate-spin text-brand-gold" /></div>
          ) : (
            <MapVisualization issues={issues} />
          )}
        </main>
      </div>
    </div>
  );
}
