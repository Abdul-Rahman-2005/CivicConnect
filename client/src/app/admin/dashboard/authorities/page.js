'use client';

import { useCallback, useEffect, useState } from 'react';
import Navbar from '../../../../components/ui/Navbar';
import Sidebar from '../../../../components/ui/Sidebar';
import Card from '../../../../components/ui/Card';
import Badge from '../../../../components/ui/Badge';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import ProtectedRoute from '../../../../components/ProtectedRoute';
import { apiFetch } from '../../../../utils/api';
import { Check, X, Loader2, Ban, RotateCcw, Eye } from 'lucide-react';

export default function AdminAuthoritiesPage() {
  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <AuthoritiesContent />
    </ProtectedRoute>
  );
}

function AuthoritiesContent() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [profile, setProfile] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (statusFilter) q.set('status', statusFilter);
      if (search.trim()) q.set('search', search.trim());
      const data = await apiFetch(`/api/admin/authorities?${q}`);
      setList(data.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (id, action) => {
    setUpdating(id);
    try {
      let path = '';
      let method = 'PUT';
      let body = {};
      if (action === 'approve') path = `approve-authority/${id}`;
      else if (action === 'reject') {
        path = `reject-authority/${id}`;
        body = { reason: window.prompt('Rejection reason (optional):') || '' };
      } else if (action === 'suspend') path = `authority/${id}/suspend`;
      else if (action === 'reactivate') path = `authority/${id}/reactivate`;
      else if (action === 'revoke') {
        path = `authority/${id}/revoke`;
        body = { reason: window.prompt('Revoke reason (optional):') || '' };
      }
      await apiFetch(`/api/admin/${path}`, {
        method,
        body: Object.keys(body).length ? JSON.stringify(body) : undefined,
      });
      load();
    } catch {
      alert('Action failed');
    } finally {
      setUpdating(null);
    }
  };

  return (
    <div className="min-h-screen bg-brand-white">
      <Navbar />
      <div className="flex">
        <Sidebar role="admin" />
        <main className="flex-1 p-6 lg:p-10 max-w-7xl mx-auto">
          <header className="mb-8">
            <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Authority Management</h1>
            <p className="text-brand-slate font-medium mt-1">Approve, suspend, and manage higher authorities.</p>
          </header>

          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <Input placeholder="Search name, email, phone..." value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
            <select
              className="input-premium max-w-[200px]"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
            <Button type="button" onClick={load}>Search</Button>
          </div>

          <Card className="p-0 overflow-hidden border-slate-100">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {['Name', 'Email', 'Phone', 'State', 'District', 'Status', 'Active', 'Approved', 'Munis', 'Cases', 'Actions'].map((h) => (
                      <th key={h} className="px-4 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {list.map((a) => (
                    <tr key={a._id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-4 font-bold text-brand-navy text-sm">{a.name}</td>
                      <td className="px-4 py-4 text-xs text-brand-slate">{a.email}</td>
                      <td className="px-4 py-4 text-xs text-brand-slate">{a.phone || '—'}</td>
                      <td className="px-4 py-4 text-xs">{a.location?.state || '—'}</td>
                      <td className="px-4 py-4 text-xs">{a.location?.district || '—'}</td>
                      <td className="px-4 py-4"><Badge variant={a.approvalStatus}>{a.approvalStatus}</Badge></td>
                      <td className="px-4 py-4 text-xs font-bold">{a.isActive === false ? 'Suspended' : 'Active'}</td>
                      <td className="px-4 py-4 text-[10px] text-brand-slate">{a.approvedAt ? new Date(a.approvedAt).toLocaleDateString() : '—'}</td>
                      <td className="px-4 py-4 text-sm font-bold">{a.managedMunicipalities ?? 0}</td>
                      <td className="px-4 py-4 text-sm font-bold">{a.ongoingCases ?? 0}</td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-1 justify-end">
                          <Button size="sm" variant="ghost" className="h-7 px-2 text-[10px]" onClick={() => setProfile(a)}><Eye className="w-3 h-3" /></Button>
                          {a.approvalStatus === 'pending' && (
                            <>
                              <Button size="sm" variant="gold" className="h-7 px-2 text-[10px]" disabled={updating === a._id} onClick={() => act(a._id, 'approve')}><Check className="w-3 h-3" /></Button>
                              <Button size="sm" variant="ghost" className="h-7 px-2 text-[10px] text-brand-red" disabled={updating === a._id} onClick={() => act(a._id, 'reject')}><X className="w-3 h-3" /></Button>
                            </>
                          )}
                          {a.isActive !== false && a.approvalStatus === 'approved' && (
                            <Button size="sm" variant="ghost" className="h-7 px-2 text-[10px]" disabled={updating === a._id} onClick={() => act(a._id, 'suspend')}><Ban className="w-3 h-3" /></Button>
                          )}
                          {a.isActive === false && (
                            <Button size="sm" variant="ghost" className="h-7 px-2 text-[10px]" disabled={updating === a._id} onClick={() => act(a._id, 'reactivate')}><RotateCcw className="w-3 h-3" /></Button>
                          )}
                          {a.approvalStatus === 'approved' && (
                            <Button size="sm" variant="ghost" className="h-7 px-2 text-[10px] text-brand-red" disabled={updating === a._id} onClick={() => act(a._id, 'revoke')}>Revoke</Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!loading && list.length === 0 && (
                    <tr><td colSpan={11} className="px-6 py-16 text-center text-brand-slate">No authorities found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          {profile && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-navy/40" onClick={() => setProfile(null)}>
              <Card className="max-w-md w-full p-8" onClick={(e) => e.stopPropagation()}>
                <h3 className="text-xl font-bold text-brand-navy mb-4">{profile.name}</h3>
                <p className="text-sm text-brand-slate mb-1">{profile.email}</p>
                <p className="text-sm text-brand-slate mb-4">{profile.phone}</p>
                <p className="text-xs font-bold text-brand-slate">{profile.location?.state} • {profile.location?.district} • {profile.location?.city}</p>
                <Button className="mt-6 w-full" onClick={() => setProfile(null)}>Close</Button>
              </Card>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
