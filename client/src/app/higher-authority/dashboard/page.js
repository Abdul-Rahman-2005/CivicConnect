'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import Navbar from '../../../components/ui/Navbar';
import Sidebar from '../../../components/ui/Sidebar';
import Card from '../../../components/ui/Card';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import ProtectedRoute from '../../../components/ProtectedRoute';
import { 
  Building2, 
  Clock, 
  CheckCircle2, 
  ShieldAlert, 
  Check, 
  X,
  Loader2,
  Users
} from 'lucide-react';
import { apiFetch } from '../../../utils/api';
import { useRealtimeSync } from '../../../hooks/useRealtimeSync';

export default function HigherAuthorityDashboard() {
  return (
    <ProtectedRoute allowedRoles={['higher_authority']}>
      <HigherAuthorityDashboardContent />
    </ProtectedRoute>
  );
}

function HigherAuthorityDashboardContent() {
  const { user } = useAuth();
  const [pendingMunicipalities, setPendingMunicipalities] = useState([]);
  const [stats, setStats] = useState({ pendingMunicipalities: 0, activeMunicipalities: 0, regionCompliance: '0%' });
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);

  async function fetchData() {
    setLoading(true);
    try {
      const statsRes = await apiFetch('/api/higher-authority/stats');
      setStats((prev) => ({ ...prev, ...statsRes.data }));
    } catch (err) {
      console.error('Failed to fetch region stats:', err.message);
    }
    try {
      const muniRes = await apiFetch('/api/higher-authority/pending-municipalities');
      setPendingMunicipalities(muniRes.data || []);
    } catch (err) {
      console.error('Failed to fetch pending municipalities:', err.message);
    }
    try {
      const analyticsRes = await apiFetch('/api/issues/analytics');
      if (analyticsRes.data?.resolutionEfficiency != null) {
        setStats((prev) => ({
          ...prev,
          regionCompliance: `${analyticsRes.data.resolutionEfficiency}%`,
        }));
      }
    } catch (err) {
      console.error('Failed to fetch analytics:', err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  useRealtimeSync(fetchData, ['issue:new', 'issue:update', 'issue:escalated']);

  const handleApproval = async (id, status) => {
    setUpdating(id);
    try {
      const reason =
        status === 'reject'
          ? window.prompt('Rejection reason (optional):') || ''
          : '';
      await apiFetch(`/api/higher-authority/${status}-municipality/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ reason }),
      });
      fetchData();
    } catch (err) {
      alert(err.message || 'Action failed');
    } finally {
      setUpdating(null);
    }
  };

  return (
    <div className="min-h-screen bg-brand-white">
      <Navbar />
      <div className="flex">
        <Sidebar role="higher_authority" />
        
        <main className="flex-1 p-6 lg:p-10 max-w-7xl mx-auto">
          <header className="mb-10 animate-in">
            <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Regional Oversight</h1>
            <p className="text-brand-slate font-medium mt-1">Managing municipality approvals and regional performance.</p>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            <StatsCard label="Pending Orgs" value={stats.pendingMunicipalities} icon={<ShieldAlert className="w-5 h-5" />} color="orange" />
            <StatsCard label="Active Panchayats" value={stats.activeMunicipalities} icon={<Building2 className="w-5 h-5" />} color="navy" />
            <StatsCard label="Region Compliance" value={stats.regionCompliance} icon={<CheckCircle2 className="w-5 h-5" />} color="emerald" />
          </div>

          <section>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-brand-navy">Municipality Approval Queue</h2>
              <Badge variant="pending">{pendingMunicipalities.length} Pending</Badge>
            </div>

            <Card className="p-0 overflow-hidden border-slate-100">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100">
                      <th className="px-6 py-4 text-[10px] font-black text-brand-slate uppercase tracking-widest">Organization Details</th>
                      <th className="px-6 py-4 text-[10px] font-black text-brand-slate uppercase tracking-widest">Local Jurisdiction</th>
                      <th className="px-6 py-4 text-[10px] font-black text-brand-slate uppercase tracking-widest text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {pendingMunicipalities.map((muni) => (
                      <tr key={muni._id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-5">
                          <div className="flex flex-col">
                            <span className="font-extrabold text-brand-navy">{muni.organizationName}</span>
                            <span className="text-[10px] font-bold text-brand-slate/60 mt-0.5">{muni.email}</span>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex flex-col text-xs font-bold text-brand-slate">
                            <span>{muni.location.state} • {muni.location.district}</span>
                            <span className="text-[10px] font-medium text-brand-slate/60">{muni.location.city}</span>
                          </div>
                        </td>
                        <td className="px-6 py-5 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button 
                              variant="gold" 
                              size="sm" 
                              className="px-3 py-1.5 h-auto text-[10px] font-black"
                              disabled={updating === muni._id}
                              onClick={() => handleApproval(muni._id, 'approve')}
                            >
                              {updating === muni._id ? <Loader2 className="w-3 h-3 animate-spin" /> : <><Check className="w-3 h-3 mr-1" /> APPROVE</>}
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="px-3 py-1.5 h-auto text-[10px] font-black text-brand-red hover:bg-red-50"
                              disabled={updating === muni._id}
                              onClick={() => handleApproval(muni._id, 'reject')}
                            >
                              <X className="w-3 h-3 mr-1" /> REJECT
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    
                    {pendingMunicipalities.length === 0 && !loading && (
                      <tr>
                        <td colSpan="3" className="px-6 py-20 text-center text-brand-slate font-medium">
                          No pending municipality registrations for this region.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </section>
        </main>
      </div>
    </div>
  );
}

function StatsCard({ label, value, icon, color }) {
  const colorStyles = {
    orange: 'bg-brand-orange/10 text-brand-orange',
    navy: 'bg-brand-navy/10 text-brand-navy',
    emerald: 'bg-brand-emerald/10 text-brand-emerald',
  };

  return (
    <Card hover={false} className="flex items-center gap-4 border-slate-100">
      <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center", colorStyles[color])}>
        {icon}
      </div>
      <div>
        <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-1">{label}</p>
        <p className="text-2xl font-black text-brand-navy">{value}</p>
      </div>
    </Card>
  );
}

function cn(...inputs) { return inputs.filter(Boolean).join(' '); }
