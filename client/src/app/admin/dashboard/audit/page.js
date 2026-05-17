'use client';

import { useEffect, useState, useCallback } from 'react';
import Navbar from '../../../../components/ui/Navbar';
import Sidebar from '../../../../components/ui/Sidebar';
import Card from '../../../../components/ui/Card';
import Badge from '../../../../components/ui/Badge';
import ProtectedRoute from '../../../../components/ProtectedRoute';
import { apiFetch } from '../../../../utils/api';
import { Loader2, Search, ChevronLeft, ChevronRight, Shield, FileText, Filter } from 'lucide-react';

export default function AuditPage() {
  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <AuditContent />
    </ProtectedRoute>
  );
}

function AuditContent() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ action: '', targetType: '' });
  const [searchInput, setSearchInput] = useState('');

  const fetchLogs = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 20 });
      if (filters.action) params.append('action', filters.action);
      if (filters.targetType) params.append('targetType', filters.targetType);
      const res = await apiFetch(`/api/analytics/audit-logs?${params}`);
      setLogs(res.data || []);
      setPagination(res.pagination || { page: 1, pages: 1, total: 0 });
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [filters]);

  useEffect(() => { fetchLogs(1); }, [fetchLogs]);

  const filteredLogs = searchInput
    ? logs.filter(l => (l.action || '').toLowerCase().includes(searchInput.toLowerCase()) || (l.user?.name || '').toLowerCase().includes(searchInput.toLowerCase()))
    : logs;

  return (
    <div className="min-h-screen bg-brand-white">
      <Navbar />
      <div className="flex">
        <Sidebar role="admin" />
        <main className="flex-1 p-6 lg:p-10 max-w-7xl mx-auto">
          <header className="mb-8 animate-in">
            <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Audit & Governance</h1>
            <p className="text-brand-slate font-medium mt-1">System activity logs & security monitoring</p>
          </header>

          {/* Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-slate/40" />
              <input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search logs..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-100 rounded-xl text-sm font-medium text-brand-navy outline-none focus:ring-2 focus:ring-brand-gold/20"
              />
            </div>
            <select
              value={filters.targetType}
              onChange={(e) => setFilters(f => ({ ...f, targetType: e.target.value }))}
              className="px-4 py-2.5 bg-white border border-slate-100 rounded-xl text-sm font-bold text-brand-navy outline-none"
            >
              <option value="">All Types</option>
              <option value="Issue">Issue</option>
              <option value="User">User</option>
              <option value="Notification">Notification</option>
              <option value="Auth">Auth</option>
            </select>
            <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-xl">
              <Shield className="w-4 h-4 text-brand-navy" />
              <span className="text-xs font-bold text-brand-slate">{pagination.total} records</span>
            </div>
          </div>

          {/* Logs Table */}
          <Card hover={false} className="p-0 overflow-hidden border-slate-100">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100">
                    <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Timestamp</th>
                    <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">User</th>
                    <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Action</th>
                    <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Type</th>
                    <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {loading ? (
                    <tr><td colSpan="5" className="px-6 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin text-brand-gold mx-auto" /></td></tr>
                  ) : filteredLogs.length === 0 ? (
                    <tr><td colSpan="5" className="px-6 py-12 text-center text-brand-slate font-medium">No logs found.</td></tr>
                  ) : (
                    filteredLogs.map((log) => (
                      <tr key={log._id} className="hover:bg-slate-50/30 transition-colors">
                        <td className="px-6 py-3">
                          <p className="text-xs font-bold text-brand-navy">{new Date(log.createdAt).toLocaleDateString()}</p>
                          <p className="text-[10px] text-brand-slate">{new Date(log.createdAt).toLocaleTimeString()}</p>
                        </td>
                        <td className="px-6 py-3">
                          <p className="text-sm font-bold text-brand-navy">{log.user?.name || 'System'}</p>
                          <p className="text-[10px] text-brand-slate">{log.user?.role || log.role || 'engine'}</p>
                        </td>
                        <td className="px-6 py-3 text-sm font-medium text-brand-navy">{log.action}</td>
                        <td className="px-6 py-3"><Badge variant="pending">{log.targetType || 'System'}</Badge></td>
                        <td className="px-6 py-3 text-xs text-brand-slate max-w-xs truncate">{log.targetId || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t border-slate-50">
                <p className="text-xs font-bold text-brand-slate">
                  Page {pagination.page} of {pagination.pages}
                </p>
                <div className="flex gap-2">
                  <button
                    disabled={pagination.page <= 1}
                    onClick={() => fetchLogs(pagination.page - 1)}
                    className="p-2 rounded-lg border border-slate-100 hover:bg-slate-50 disabled:opacity-30 transition-all"
                  >
                    <ChevronLeft className="w-4 h-4 text-brand-navy" />
                  </button>
                  <button
                    disabled={pagination.page >= pagination.pages}
                    onClick={() => fetchLogs(pagination.page + 1)}
                    className="p-2 rounded-lg border border-slate-100 hover:bg-slate-50 disabled:opacity-30 transition-all"
                  >
                    <ChevronRight className="w-4 h-4 text-brand-navy" />
                  </button>
                </div>
              </div>
            )}
          </Card>
        </main>
      </div>
    </div>
  );
}
