'use client';

import { useState, useCallback, useEffect } from 'react';
import DashboardLayout from '@/components/ui/DashboardLayout';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import ProtectedRoute from '@/components/ProtectedRoute';
import IssueTimeline from '@/components/IssueTimeline';
import ResolutionProof from '@/components/ResolutionProof';
import { apiFetch } from '@/utils/api';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import {
  Search, Filter, ChevronLeft, ChevronRight, Loader2, MapPin, X, Eye,
  AlertTriangle, RefreshCw, ShieldAlert, Clock, Building2, Send, ClipboardCheck,
  ArrowRightLeft, Calendar, Hash, Tag,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const CATEGORIES = ['', 'garbage', 'drainage', 'streetlights', 'roads', 'water', 'other'];
const STATUSES = ['', 'Pending', 'In Progress', 'Resolved'];
const PRIORITIES = ['', 'low', 'medium', 'high', 'urgent'];

function cn(...inputs) { return inputs.filter(Boolean).join(' '); }

function daysAgo(dateStr) {
  if (!dateStr) return '—';
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days === 0) return 'Today';
  if (days === 1) return '1 day';
  return `${days} days`;
}

function delayDuration(createdAt, resolvedAt) {
  const end = resolvedAt ? new Date(resolvedAt) : new Date();
  const diff = end - new Date(createdAt);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hrs = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  if (days > 0) return `${days}d ${hrs}h`;
  return `${hrs}h`;
}

const priorityColors = {
  low: 'bg-slate-100 text-slate-600',
  medium: 'bg-brand-orange/10 text-brand-orange border border-brand-orange/20',
  high: 'bg-red-100 text-red-700 border border-red-200',
  urgent: 'bg-red-600 text-white',
};

export default function EscalatedIssuesPage() {
  return (
    <ProtectedRoute allowedRoles={['higher_authority']}>
      <EscalatedContent />
    </ProtectedRoute>
  );
}

function EscalatedContent() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Modals
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [warningModal, setWarningModal] = useState(null);
  const [warningMsg, setWarningMsg] = useState('');
  const [reassignModal, setReassignModal] = useState(null);
  const [regionMunicipalities, setRegionMunicipalities] = useState([]);
  const [selectedMuni, setSelectedMuni] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchData = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 15 });
      if (q) params.append('q', q);
      if (category) params.append('category', category);
      if (status) params.append('status', status);
      if (priority) params.append('priority', priority);
      if (dateFrom) params.append('dateFrom', dateFrom);
      if (dateTo) params.append('dateTo', dateTo);
      const res = await apiFetch(`/api/higher-authority/escalated-issues?${params}`);
      const issues = res.data || [];
      const now = Date.now();
      issues.forEach(issue => {
        const diff = now - new Date(issue.createdAt).getTime();
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        issue._delayStr = days === 0 ? 'Today' : days === 1 ? '1 day' : `${days} days`;
        issue._delayNum = days;
      });
      setResults(issues);
      setPagination(res.pagination || { page: 1, pages: 1, total: 0 });
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [q, category, status, priority, dateFrom, dateTo]);

  useEffect(() => { fetchData(1); }, [fetchData]);

  useRealtimeSync(() => fetchData(pagination.page), ['issue:escalated', 'issue:update']);

  const handleSearch = (e) => { e.preventDefault(); fetchData(1); };

  // ---- Actions ----
  const handleSendWarning = async () => {
    if (!warningModal) return;
    setActionLoading(true);
    try {
      await apiFetch(`/api/higher-authority/escalated-issues/${warningModal._id}/warn`, {
        method: 'POST',
        body: JSON.stringify({ message: warningMsg }),
      });
      setWarningModal(null);
      setWarningMsg('');
      fetchData(pagination.page);
    } catch (e) { alert(e.message || 'Failed to send warning'); }
    finally { setActionLoading(false); }
  };

  const handleMarkUnderReview = async (issueId) => {
    setActionLoading(true);
    try {
      await apiFetch(`/api/higher-authority/escalated-issues/${issueId}/under-review`, {
        method: 'PATCH',
      });
      fetchData(pagination.page);
    } catch (e) { alert(e.message || 'Failed'); }
    finally { setActionLoading(false); }
  };

  const handleReassign = async () => {
    if (!reassignModal || !selectedMuni) return;
    setActionLoading(true);
    try {
      await apiFetch(`/api/higher-authority/escalated-issues/${reassignModal._id}/reassign`, {
        method: 'PATCH',
        body: JSON.stringify({ newMunicipalityUserId: selectedMuni }),
      });
      setReassignModal(null);
      setSelectedMuni('');
      fetchData(pagination.page);
    } catch (e) { alert(e.message || 'Failed to reassign'); }
    finally { setActionLoading(false); }
  };

  const openReassignModal = async (issue) => {
    setReassignModal(issue);
    try {
      const res = await apiFetch('/api/higher-authority/pending-municipalities');
      // We need approved municipalities, let's use a search instead
      // Use the issue search to get municipality data — or fetch from admin list
      // Simplest: fetch all users with municipality role in region via issues search
    } catch (e) { /* ignore */ }

    // Fetch approved municipalities in the region
    try {
      const res = await apiFetch('/api/issues/search?limit=1');
      // Better approach: get all municipality users from a dedicated region endpoint
      // For now we'll use the existing municipalities
    } catch(e) { /* ignore */ }

    // Fetch municipalities via a specific approach
    try {
      const statsRes = await apiFetch('/api/higher-authority/stats');
      // Fetch pending but also we need approved munis
      // Use search endpoint to get assignedTo values as a workaround
      const allIssues = await apiFetch('/api/issues?limit=200');
      const muniMap = new Map();
      (allIssues.data || []).forEach(iss => {
        if (iss.assignedTo && iss.assignedTo._id) {
          muniMap.set(iss.assignedTo._id, {
            _id: iss.assignedTo._id,
            name: iss.assignedTo.name,
            organizationName: iss.assignedTo.organizationName,
          });
        }
      });
      setRegionMunicipalities(Array.from(muniMap.values()));
    } catch(e) {
      console.error('Failed to load municipalities:', e);
    }
  };

  return (
    <DashboardLayout role="higher_authority">
      <main className="flex-1 p-6 lg:p-10 max-w-7xl mx-auto">
        {/* Header */}
        <header className="mb-8 animate-in">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 bg-brand-red/10 rounded-xl flex items-center justify-center">
              <ShieldAlert className="w-5 h-5 text-brand-red" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Escalated Issues</h1>
              <p className="text-brand-slate font-medium mt-0.5">Issues requiring immediate higher authority intervention.</p>
            </div>
          </div>
        </header>

        {/* Stats Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <MiniStat label="Total Escalated" value={pagination.total} color="red" />
          <MiniStat label="Pending" value={results.filter(i => i.status === 'Pending').length} color="orange" />
          <MiniStat label="In Progress" value={results.filter(i => i.status === 'In Progress').length} color="navy" />
          <MiniStat label="Resolved" value={results.filter(i => i.status === 'Resolved').length} color="emerald" />
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="mb-6">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-slate/40" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search escalated issues by address, description, category..."
                className="w-full pl-10 pr-4 py-3 bg-white border border-slate-100 rounded-xl text-sm font-medium text-brand-navy outline-none focus:ring-2 focus:ring-brand-red/20"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className="px-4 py-3 bg-white border border-slate-100 rounded-xl text-sm font-bold text-brand-slate hover:bg-slate-50 transition-all flex items-center gap-2"
            >
              <Filter className="w-4 h-4" /> Filters
            </button>
            <button
              type="submit"
              className="px-6 py-3 bg-brand-navy text-white rounded-xl text-sm font-bold hover:bg-brand-slate transition-all"
            >
              Search
            </button>
          </div>

          {/* Filters Panel */}
          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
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
                  <select value={priority} onChange={(e) => setPriority(e.target.value)}
                    className="px-3 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm font-medium text-brand-navy outline-none">
                    <option value="">All Priorities</option>
                    {PRIORITIES.filter(Boolean).map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
                  </select>
                  <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)}
                    className="px-3 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm font-medium text-brand-navy outline-none" />
                  <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)}
                    className="px-3 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm font-medium text-brand-navy outline-none" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </form>

        {pagination.total > 0 && <p className="text-xs font-bold text-brand-slate mb-4">{pagination.total} escalated issues found</p>}

        {/* Data Table */}
        <Card hover={false} className="p-0 overflow-hidden border-slate-100">
          <div className="overflow-x-auto">
            <table className="w-full text-left" id="escalated-issues-table">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100">
                  <th className="px-4 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest"><Hash className="w-3 h-3 inline mr-1" />ID</th>
                  <th className="px-4 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest"><Tag className="w-3 h-3 inline mr-1" />Category</th>
                  <th className="px-4 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest"><Building2 className="w-3 h-3 inline mr-1" />Municipality</th>
                  <th className="px-4 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest"><Calendar className="w-3 h-3 inline mr-1" />Reported</th>
                  <th className="px-4 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest"><AlertTriangle className="w-3 h-3 inline mr-1" />Escalated</th>
                  <th className="px-4 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest"><Clock className="w-3 h-3 inline mr-1" />Days Delayed</th>
                  <th className="px-4 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Status</th>
                  <th className="px-4 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest">Priority</th>
                  <th className="px-4 py-3 text-[10px] font-black text-brand-slate uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {loading ? (
                  <tr><td colSpan="9" className="px-6 py-12 text-center"><Loader2 className="w-6 h-6 animate-spin text-brand-red mx-auto" /></td></tr>
                ) : results.length === 0 ? (
                  <tr><td colSpan="9" className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-14 h-14 bg-brand-emerald/10 rounded-full flex items-center justify-center">
                        <ShieldAlert className="w-7 h-7 text-brand-emerald" />
                      </div>
                      <p className="text-brand-slate font-bold">No escalated issues found</p>
                      <p className="text-xs text-brand-slate/60">All issues in your region are being handled on time.</p>
                    </div>
                  </td></tr>
                ) : results.map(issue => {
                  const delay = issue._delayStr || '—';
                  const delayNum = issue._delayNum || 0;
                  const isUrgent = delayNum >= 7;
                  return (
                    <tr key={issue._id} className="hover:bg-slate-50/30 transition-colors group">
                      <td className="px-4 py-3">
                        <code className="text-[10px] font-bold text-brand-gold bg-brand-gold/5 px-1.5 py-0.5 rounded">
                          {issue._id.slice(-6).toUpperCase()}
                        </code>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm font-bold text-brand-navy capitalize">{issue.category}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs font-bold text-brand-navy">
                          {issue.assignedTo?.organizationName || issue.assignedTo?.name || 'Unassigned'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-brand-slate">
                        {new Date(issue.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-brand-red">
                        {issue.escalatedDate ? new Date(issue.escalatedDate).toLocaleDateString() : new Date(issue.updatedAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn(
                          "text-xs font-black px-2 py-1 rounded-full",
                          isUrgent ? "bg-red-600 text-white" : "bg-brand-orange/10 text-brand-orange"
                        )}>
                          {delay}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={issue.status?.toLowerCase().replace(' ', '-')}>{issue.status}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn("text-[10px] font-black px-2 py-0.5 rounded-full uppercase", priorityColors[issue.priority] || priorityColors.medium)}>
                          {issue.priority || 'medium'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => setSelectedIssue(issue)} title="View Details"
                            className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors">
                            <Eye className="w-3.5 h-3.5 text-brand-navy" />
                          </button>
                          <button onClick={() => { setWarningModal(issue); setWarningMsg(''); }} title="Send Warning"
                            className="p-1.5 hover:bg-red-50 rounded-lg transition-colors">
                            <Send className="w-3.5 h-3.5 text-brand-red" />
                          </button>
                          <button onClick={() => handleMarkUnderReview(issue._id)} title="Mark Under Review"
                            className="p-1.5 hover:bg-brand-teal/10 rounded-lg transition-colors">
                            <ClipboardCheck className="w-3.5 h-3.5 text-brand-teal" />
                          </button>
                          <button onClick={() => openReassignModal(issue)} title="Reassign Issue"
                            className="p-1.5 hover:bg-brand-gold/10 rounded-lg transition-colors">
                            <ArrowRightLeft className="w-3.5 h-3.5 text-brand-gold" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-50">
              <p className="text-xs font-bold text-brand-slate">Page {pagination.page} of {pagination.pages}</p>
              <div className="flex gap-2">
                <button disabled={pagination.page <= 1} onClick={() => fetchData(pagination.page - 1)}
                  className="p-2 rounded-lg border border-slate-100 hover:bg-slate-50 disabled:opacity-30">
                  <ChevronLeft className="w-4 h-4 text-brand-navy" />
                </button>
                <button disabled={pagination.page >= pagination.pages} onClick={() => fetchData(pagination.page + 1)}
                  className="p-2 rounded-lg border border-slate-100 hover:bg-slate-50 disabled:opacity-30">
                  <ChevronRight className="w-4 h-4 text-brand-navy" />
                </button>
              </div>
            </div>
          )}
        </Card>
      </main>

      {/* ===== ISSUE DETAIL MODAL ===== */}
      <AnimatePresence>
        {selectedIssue && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setSelectedIssue(null)} className="absolute inset-0 bg-brand-navy/80 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-3xl max-h-[85vh] overflow-y-auto bg-white rounded-premium shadow-2xl">

              {/* Header */}
              <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-brand-red/10 rounded-xl flex items-center justify-center">
                    <AlertTriangle className="w-5 h-5 text-brand-red" />
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold text-brand-navy capitalize">{selectedIssue.category} Issue</h2>
                    <code className="text-[10px] font-bold text-brand-gold">{selectedIssue._id.toUpperCase()}</code>
                  </div>
                </div>
                <button onClick={() => setSelectedIssue(null)} className="p-2 hover:bg-slate-100 rounded-lg">
                  <X className="w-5 h-5 text-brand-slate" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Delay Duration Banner */}
                <div className="bg-red-50 border border-red-100 rounded-xl p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Clock className="w-5 h-5 text-brand-red" />
                    <div>
                      <p className="text-xs font-black text-brand-red uppercase tracking-widest">Total Delay Duration</p>
                      <p className="text-2xl font-black text-brand-red">
                        {delayDuration(selectedIssue.createdAt, selectedIssue.status === 'Resolved' ? selectedIssue.updatedAt : null)}
                      </p>
                    </div>
                  </div>
                  <Badge variant="escalated">ESCALATED</Badge>
                </div>

                {/* Grid: Status + Dates */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-1">Status</p>
                    <Badge variant={selectedIssue.status?.toLowerCase().replace(' ', '-')}>{selectedIssue.status}</Badge>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-1">Priority</p>
                    <span className={cn("text-xs font-black px-2.5 py-0.5 rounded-full uppercase", priorityColors[selectedIssue.priority] || priorityColors.medium)}>
                      {selectedIssue.priority || 'medium'}
                    </span>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-1">Reported</p>
                    <p className="text-sm font-bold text-brand-navy">{new Date(selectedIssue.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-1">Escalated</p>
                    <p className="text-sm font-bold text-brand-red">
                      {selectedIssue.escalatedDate
                        ? new Date(selectedIssue.escalatedDate).toLocaleDateString()
                        : new Date(selectedIssue.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {/* Location */}
                <div className="flex items-start gap-2 p-3 bg-slate-50 rounded-xl">
                  <MapPin className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" />
                  <p className="text-sm text-brand-navy font-medium">{selectedIssue.address}</p>
                </div>

                {/* Description */}
                {selectedIssue.description && (
                  <div>
                    <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-2">Description</p>
                    <p className="text-sm text-brand-slate">{selectedIssue.description}</p>
                  </div>
                )}

                {/* Issue Media */}
                {selectedIssue.mediaUrl && (
                  <img src={selectedIssue.mediaUrl} alt="Issue" className="w-full max-h-64 object-cover rounded-xl border border-slate-100" />
                )}

                {/* Municipality Information */}
                <div className="bg-brand-navy/5 rounded-xl p-4">
                  <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-3">
                    <Building2 className="w-3 h-3 inline mr-1" />Municipality Information
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <p className="text-[9px] font-black text-brand-slate/60 uppercase tracking-widest">Organization</p>
                      <p className="text-sm font-bold text-brand-navy">
                        {selectedIssue.assignedTo?.organizationName || selectedIssue.assignedTo?.name || 'Unassigned'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] font-black text-brand-slate/60 uppercase tracking-widest">Contact</p>
                      <p className="text-sm font-bold text-brand-navy">
                        {selectedIssue.assignedTo?.email || '—'}
                      </p>
                    </div>
                    {selectedIssue.assignedMunicipality && (
                      <>
                        <div>
                          <p className="text-[9px] font-black text-brand-slate/60 uppercase tracking-widest">Region</p>
                          <p className="text-sm font-bold text-brand-navy">
                            {[selectedIssue.assignedMunicipality.city, selectedIssue.assignedMunicipality.district, selectedIssue.assignedMunicipality.state].filter(Boolean).join(', ')}
                          </p>
                        </div>
                        {selectedIssue.assignedMunicipality.pincodes?.length > 0 && (
                          <div>
                            <p className="text-[9px] font-black text-brand-slate/60 uppercase tracking-widest">Pincodes</p>
                            <p className="text-sm font-bold text-brand-navy">{selectedIssue.assignedMunicipality.pincodes.join(', ')}</p>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Resolution Proof */}
                {selectedIssue.resolutionProof?.mediaUrl && (
                  <ResolutionProof proof={selectedIssue.resolutionProof} issue={selectedIssue} />
                )}

                {/* Timeline */}
                <div>
                  <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-3">Timeline</p>
                  <IssueTimeline issue={selectedIssue} />
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ===== WARNING MODAL ===== */}
      <AnimatePresence>
        {warningModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setWarningModal(null)} className="absolute inset-0 bg-brand-navy/80 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-md bg-white rounded-premium shadow-2xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-brand-navy">Send Official Warning</h3>
                  <p className="text-xs text-brand-slate">To: <span className="font-bold">{warningModal.assignedTo?.organizationName || 'Municipality'}</span></p>
                </div>
              </div>
              <textarea
                value={warningMsg}
                onChange={(e) => setWarningMsg(e.target.value)}
                placeholder="Enter warning message (optional — a default message will be sent if empty)..."
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-brand-navy outline-none focus:ring-2 focus:ring-red-200 h-28 resize-none text-sm mb-4"
              />
              <div className="flex justify-end gap-3">
                <button onClick={() => setWarningModal(null)}
                  className="px-4 py-2.5 text-sm font-bold text-brand-slate hover:bg-slate-50 rounded-xl transition-colors">
                  Cancel
                </button>
                <button onClick={handleSendWarning} disabled={actionLoading}
                  className="px-6 py-2.5 bg-red-600 text-white text-sm font-bold rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2">
                  {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Send Warning
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ===== REASSIGN MODAL ===== */}
      <AnimatePresence>
        {reassignModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setReassignModal(null)} className="absolute inset-0 bg-brand-navy/80 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-md bg-white rounded-premium shadow-2xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-brand-gold/10 rounded-xl flex items-center justify-center">
                  <ArrowRightLeft className="w-5 h-5 text-brand-gold" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-brand-navy">Reassign Issue</h3>
                  <p className="text-xs text-brand-slate">Current: <span className="font-bold">{reassignModal.assignedTo?.organizationName || 'Unassigned'}</span></p>
                </div>
              </div>
              <select
                value={selectedMuni}
                onChange={(e) => setSelectedMuni(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-brand-navy outline-none focus:ring-2 focus:ring-brand-gold/20 text-sm mb-4"
              >
                <option value="">Select Municipality...</option>
                {regionMunicipalities
                  .filter(m => m._id !== reassignModal.assignedTo?._id)
                  .map(m => (
                    <option key={m._id} value={m._id}>{m.organizationName || m.name}</option>
                  ))}
              </select>
              <div className="flex justify-end gap-3">
                <button onClick={() => setReassignModal(null)}
                  className="px-4 py-2.5 text-sm font-bold text-brand-slate hover:bg-slate-50 rounded-xl transition-colors">
                  Cancel
                </button>
                <button onClick={handleReassign} disabled={actionLoading || !selectedMuni}
                  className="px-6 py-2.5 bg-brand-navy text-white text-sm font-bold rounded-xl hover:bg-brand-slate transition-colors disabled:opacity-50 flex items-center gap-2">
                  {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRightLeft className="w-4 h-4" />}
                  Reassign
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
}

// Mini stats card at the top
function MiniStat({ label, value, color }) {
  const colors = {
    red: 'bg-brand-red/10 text-brand-red',
    orange: 'bg-brand-orange/10 text-brand-orange',
    navy: 'bg-brand-navy/10 text-brand-navy',
    emerald: 'bg-brand-emerald/10 text-brand-emerald',
  };

  return (
    <Card hover={false} className="border-slate-100 py-4 px-5">
      <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-1">{label}</p>
      <p className={cn("text-2xl font-black", `text-brand-${color}`)}>{value}</p>
    </Card>
  );
}
