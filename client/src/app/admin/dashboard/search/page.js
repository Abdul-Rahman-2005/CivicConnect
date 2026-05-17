'use client';

import { useState, useCallback } from 'react';
import Navbar from '../../../../components/ui/Navbar';
import Sidebar from '../../../../components/ui/Sidebar';
import Card from '../../../../components/ui/Card';
import Badge from '../../../../components/ui/Badge';
import ProtectedRoute from '../../../../components/ProtectedRoute';
import IssueTimeline from '../../../../components/IssueTimeline';
import ResolutionProof from '../../../../components/ResolutionProof';
import { apiFetch } from '../../../../utils/api';
import { Search, Filter, ChevronLeft, ChevronRight, Loader2, MapPin, X, Clock, Eye } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const CATEGORIES = ['', 'garbage', 'drainage', 'streetlights', 'roads', 'water', 'other'];
const STATUSES = ['', 'Pending', 'In Progress', 'Resolved'];

export default function AdminSearchPage() {
  return (
    <ProtectedRoute allowedRoles={['admin', 'higher_authority', 'municipality']}>
      <SearchContent sidebarRole="admin" />
    </ProtectedRoute>
  );
}

function SearchContent({ sidebarRole }) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [isEscalated, setIsEscalated] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [showFilters, setShowFilters] = useState(false);

  const search = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 15 });
      if (q) params.append('q', q);
      if (category) params.append('category', category);
      if (status) params.append('status', status);
      if (isEscalated) params.append('isEscalated', 'true');
      if (dateFrom) params.append('dateFrom', dateFrom);
      if (dateTo) params.append('dateTo', dateTo);
      const res = await apiFetch(`/api/issues/search?${params}`);
      setResults(res.data || []);
      setPagination(res.pagination || { page: 1, pages: 1, total: 0 });
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [q, category, status, isEscalated, dateFrom, dateTo]);

  const handleSubmit = (e) => { e.preventDefault(); search(1); };

  const clearFilters = () => {
    setQ(''); setCategory(''); setStatus(''); setIsEscalated(false); setDateFrom(''); setDateTo('');
  };

  return (
    <div className="min-h-screen bg-brand-white">
      <Navbar />
      <div className="flex">
        <Sidebar role={sidebarRole} />
        <main className="flex-1 p-6 lg:p-10 max-w-7xl mx-auto">
          <header className="mb-8 animate-in">
            <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Issue Intelligence</h1>
            <p className="text-brand-slate font-medium mt-1">Advanced search, filter & drill-down</p>
          </header>

          {/* Search Bar */}
          <form onSubmit={handleSubmit} className="mb-6">
            <div className="flex gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-slate/40" />
                <input
                  value={q} onChange={(e) => setQ(e.target.value)}
                  placeholder="Search by address, description, category, or ID..."
                  className="w-full pl-10 pr-4 py-3 bg-white border border-slate-100 rounded-xl text-sm font-medium text-brand-navy outline-none focus:ring-2 focus:ring-brand-gold/20"
                />
              </div>
              <button type="button" onClick={() => setShowFilters(!showFilters)}
                className="px-4 py-3 bg-white border border-slate-100 rounded-xl text-sm font-bold text-brand-slate hover:bg-slate-50 transition-all flex items-center gap-2">
                <Filter className="w-4 h-4" /> Filters
              </button>
              <button type="submit"
                className="px-6 py-3 bg-brand-navy text-white rounded-xl text-sm font-bold hover:bg-brand-slate transition-all">
                Search
              </button>
            </div>

            {/* Filter Panel */}
            <AnimatePresence>
              {showFilters && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden">
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-4 p-4 bg-white border border-slate-100 rounded-xl">
                    <select value={category} onChange={(e) => setCategory(e.target.value)}
                      className="px-3 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm font-medium text-brand-navy outline-none">
                      <option value="">All Categories</option>
                      {CATEGORIES.filter(Boolean).map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <select value={status} onChange={(e) => setStatus(e.target.value)}
                      className="px-3 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm font-medium text-brand-navy outline-none">
                      <option value="">All Statuses</option>
                      {STATUSES.filter(Boolean).map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} placeholder="From"
                      className="px-3 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm font-medium text-brand-navy outline-none" />
                    <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} placeholder="To"
                      className="px-3 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm font-medium text-brand-navy outline-none" />
                    <div className="flex items-center gap-4">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={isEscalated} onChange={(e) => setIsEscalated(e.target.checked)}
                          className="w-4 h-4 rounded accent-brand-red" />
                        <span className="text-xs font-bold text-brand-red">Escalated Only</span>
                      </label>
                      <button type="button" onClick={clearFilters} className="text-xs font-bold text-brand-slate hover:text-brand-navy">Clear</button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </form>

          {/* Results Count */}
          {pagination.total > 0 && (
            <p className="text-xs font-bold text-brand-slate mb-4">{pagination.total} results found</p>
          )}

          {/* Results */}
          <Card hover={false} className="p-0 overflow-hidden border-slate-100">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100">
                    <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Issue</th>
                    <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Reporter</th>
                    <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Location</th>
                    <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Status</th>
                    <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Date</th>
                    <th className="px-6 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest text-right">View</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {loading ? (
                    <tr><td colSpan="6" className="px-6 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin text-brand-gold mx-auto" /></td></tr>
                  ) : results.length === 0 ? (
                    <tr><td colSpan="6" className="px-6 py-12 text-center text-brand-slate font-medium">
                      {pagination.total === 0 && q ? 'No issues match your search.' : 'Enter a search query to begin.'}
                    </td></tr>
                  ) : (
                    results.map((issue) => (
                      <tr key={issue._id} className="hover:bg-slate-50/30 transition-colors">
                        <td className="px-6 py-3">
                          <p className="text-sm font-bold text-brand-navy capitalize">{issue.category}</p>
                          <p className="text-[10px] text-brand-slate mt-0.5 truncate max-w-[200px]">{issue.description}</p>
                        </td>
                        <td className="px-6 py-3 text-sm font-medium text-brand-slate">{issue.reportedBy?.name || '—'}</td>
                        <td className="px-6 py-3">
                          <div className="flex items-center gap-1.5 max-w-[180px]">
                            <MapPin className="w-3 h-3 text-brand-gold shrink-0" />
                            <span className="text-xs text-brand-slate truncate">{issue.address}</span>
                          </div>
                        </td>
                        <td className="px-6 py-3">
                          <div className="flex items-center gap-1.5">
                            <Badge variant={issue.status?.toLowerCase().replace(' ', '-')}>{issue.status}</Badge>
                            {issue.isEscalated && <Badge variant="escalated">ESC</Badge>}
                          </div>
                        </td>
                        <td className="px-6 py-3 text-xs font-medium text-brand-slate">{new Date(issue.createdAt).toLocaleDateString()}</td>
                        <td className="px-6 py-3 text-right">
                          <button onClick={() => setSelectedIssue(issue)} className="p-2 hover:bg-slate-100 rounded-lg transition-all">
                            <Eye className="w-4 h-4 text-brand-navy" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {pagination.pages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t border-slate-50">
                <p className="text-xs font-bold text-brand-slate">Page {pagination.page} of {pagination.pages}</p>
                <div className="flex gap-2">
                  <button disabled={pagination.page <= 1} onClick={() => search(pagination.page - 1)}
                    className="p-2 rounded-lg border border-slate-100 hover:bg-slate-50 disabled:opacity-30"><ChevronLeft className="w-4 h-4 text-brand-navy" /></button>
                  <button disabled={pagination.page >= pagination.pages} onClick={() => search(pagination.page + 1)}
                    className="p-2 rounded-lg border border-slate-100 hover:bg-slate-50 disabled:opacity-30"><ChevronRight className="w-4 h-4 text-brand-navy" /></button>
                </div>
              </div>
            )}
          </Card>
        </main>
      </div>

      {/* Issue Detail Modal */}
      <AnimatePresence>
        {selectedIssue && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setSelectedIssue(null)} className="absolute inset-0 bg-brand-navy/80 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-white rounded-premium shadow-2xl">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
                <div>
                  <h2 className="text-xl font-extrabold text-brand-navy capitalize">{selectedIssue.category} Issue</h2>
                  <p className="text-[10px] font-black text-brand-gold uppercase tracking-widest mt-1">ID: {selectedIssue._id}</p>
                </div>
                <button onClick={() => setSelectedIssue(null)} className="p-2 hover:bg-slate-100 rounded-lg"><X className="w-5 h-5 text-brand-slate" /></button>
              </div>
              <div className="p-6 space-y-6">
                {/* Info */}
                <div className="grid grid-cols-2 gap-4">
                  <div><p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-1">Status</p>
                    <div className="flex gap-2"><Badge variant={selectedIssue.status?.toLowerCase().replace(' ','-')}>{selectedIssue.status}</Badge>
                    {selectedIssue.isEscalated && <Badge variant="escalated">ESCALATED</Badge>}</div></div>
                  <div><p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-1">Reported</p>
                    <p className="text-sm font-bold text-brand-navy">{new Date(selectedIssue.createdAt).toLocaleString()}</p></div>
                  <div><p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-1">Reporter</p>
                    <p className="text-sm font-bold text-brand-navy">{selectedIssue.reportedBy?.name || '—'}</p></div>
                  <div><p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-1">Assigned To</p>
                    <p className="text-sm font-bold text-brand-navy">{selectedIssue.assignedTo?.organizationName || selectedIssue.assignedTo?.name || 'Unassigned'}</p></div>
                </div>
                {/* Address */}
                <div className="flex items-start gap-2 p-3 bg-slate-50 rounded-xl">
                  <MapPin className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" />
                  <p className="text-sm text-brand-navy font-medium">{selectedIssue.address}</p>
                </div>
                {/* Description */}
                {selectedIssue.description && (
                  <div><p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-2">Description</p>
                    <p className="text-sm text-brand-slate">{selectedIssue.description}</p></div>
                )}
                {/* Media */}
                {selectedIssue.mediaUrl && (
                  <div><p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-2">Evidence</p>
                    <img src={selectedIssue.mediaUrl} alt="Issue" className="w-full max-h-64 object-cover rounded-xl border border-slate-100" /></div>
                )}
                {/* Resolution Proof */}
                {selectedIssue.resolutionProof?.mediaUrl && (
                  <ResolutionProof proof={selectedIssue.resolutionProof} issue={selectedIssue} />
                )}
                {/* Timeline */}
                <div><p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-3">Lifecycle Timeline</p>
                  <IssueTimeline issue={selectedIssue} /></div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
