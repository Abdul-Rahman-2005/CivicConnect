'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import DashboardLayout from '@/components/ui/DashboardLayout';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import ProtectedRoute from '@/components/ProtectedRoute';
import { apiFetch } from '@/utils/api';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import {
  MapPin, Clock, Search, Filter, Eye, ThumbsUp, Loader2, AlertTriangle, X, CheckCircle2, ChevronRight, Shield
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const CATEGORIES = ['', 'garbage', 'drainage', 'streetlights', 'roads', 'water', 'other'];
const STATUSES = ['', 'Pending', 'In Progress', 'Resolved', 'Escalated'];
const SORTS = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'most-supported', label: 'Most Supported' },
  { value: 'highest-priority', label: 'Highest Priority' }
];

export default function LocalityIssuesPage() {
  return (
    <ProtectedRoute allowedRoles={['citizen']}>
      <LocalityIssuesContent />
    </ProtectedRoute>
  );
}

function LocalityIssuesContent() {
  const { user } = useAuth();
  const [issues, setIssues] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  // Filters State
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('newest');
  const [showFilters, setShowFilters] = useState(false);

  // Modals & Supporting
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [supportingIssueId, setSupportingIssueId] = useState(null);
  const [supportingSuccess, setSupportingSuccess] = useState(null);

  const fetchLocalityIssues = useCallback(async (pageNum = 1, append = false) => {
    try {
      if (pageNum === 1) setLoading(true);
      else setLoadingMore(true);

      const params = new URLSearchParams({
        page: pageNum,
        limit: 10,
        sort
      });
      if (q) params.append('q', q);
      if (category) params.append('category', category);
      if (status) params.append('status', status);

      const res = await apiFetch(`/api/issues/locality?${params}`);
      
      if (append) {
        setIssues(prev => [...prev, ...(res.data || [])]);
      } else {
        setIssues(res.data || []);
      }
      
      setStats(res.stats || null);
      setPage(res.pagination?.page || 1);
      setHasMore((res.pagination?.page || 1) < (res.pagination?.pages || 1));
    } catch (err) {
      console.error('Failed to fetch locality issues:', err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [q, category, status, sort]);

  useEffect(() => {
    fetchLocalityIssues(1, false);
  }, [fetchLocalityIssues]);

  // Live Sync
  const handleRealtimeRefresh = useCallback(() => {
    fetchLocalityIssues(1, false);
  }, [fetchLocalityIssues]);

  useRealtimeSync(handleRealtimeRefresh, ['issue:new', 'issue:update', 'issue:escalated', 'issue:supported']);

  const handleLoadMore = () => {
    if (!loadingMore && hasMore) {
      fetchLocalityIssues(page + 1, true);
    }
  };

  const handleSupportLocalityIssue = async (issueId) => {
    setSupportingIssueId(issueId);
    try {
      const res = await apiFetch(`/api/issues/${issueId}/support`, { method: 'POST' });
      
      // Update local issue array optimistically or via returned payload
      setIssues(prev => prev.map(iss => {
        if (iss._id === issueId) {
          return {
            ...iss,
            supportCount: res.supportCount ?? (iss.supportCount || 0) + 1,
            supporters: [...(iss.supporters || []), user?._id],
            supported: true
          };
        }
        return iss;
      }));

      // Trigger success Toast
      setSupportingSuccess('Successfully supported this locality issue report!');
      setTimeout(() => setSupportingSuccess(null), 3000);
    } catch (err) {
      alert(err.message || 'Failed to support issue');
    } finally {
      setSupportingIssueId(null);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchLocalityIssues(1, false);
  };

  return (
    <DashboardLayout role="citizen">
      <main className="flex-1 p-6 lg:p-10 max-w-7xl mx-auto">
        <header className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight flex items-center gap-2.5">
              📍 Issues in Your Locality
            </h1>
            <p className="text-brand-slate font-medium mt-1">
              Showing active community reports in your registered neighborhood.
            </p>
          </div>
          {user?.location?.city && (
            <div className="self-start md:self-center px-4 py-2 bg-brand-gold/10 border border-brand-gold/30 rounded-2xl flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-brand-gold animate-pulse shrink-0" />
              <span className="text-xs font-black text-brand-navy uppercase tracking-widest">
                Your Locality: <span className="capitalize">{user.location.city}</span>
              </span>
            </div>
          )}
        </header>

        {/* Stats Row */}
        {stats && (
          <section className="grid grid-cols-2 sm:grid-cols-5 gap-4 mb-8">
            <StatCard label="Total Locality Issues" value={stats.total} color="navy" />
            <StatCard label="Pending" value={stats.pending} color="orange" />
            <StatCard label="In Progress" value={stats.inProgress} color="gold" />
            <StatCard label="Resolved" value={stats.resolved} color="emerald" />
            <StatCard label="Escalated" value={stats.escalated} color="orange" />
          </section>
        )}

        {/* Search & Filters Controls */}
        <section className="mb-6 bg-white p-4 rounded-2xl border border-slate-100 shadow-soft">
          <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-slate/40" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search issues by title, category, landmark, street..."
                className="w-full pl-11 pr-4 py-3 bg-slate-50 border-none rounded-xl text-sm font-medium text-brand-navy outline-none focus:ring-2 focus:ring-brand-gold/30 transition-all"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowFilters(!showFilters)}
                className={`px-4 py-3 rounded-xl text-sm font-bold transition-all flex items-center gap-2 border ${
                  showFilters ? 'bg-brand-navy text-white border-brand-navy' : 'bg-white text-brand-slate border-slate-100 hover:bg-slate-50'
                }`}
              >
                <Filter className="w-4 h-4" /> Filters
              </button>
              <button
                type="submit"
                className="px-6 py-3 bg-brand-gold text-brand-navy rounded-xl text-sm font-black hover:bg-brand-gold/90 transition-all"
              >
                Find Issues
              </button>
            </div>
          </form>

          {/* Advanced Filter Drawers */}
          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden mt-4 pt-4 border-t border-slate-50 grid grid-cols-1 sm:grid-cols-3 gap-4"
              >
                {/* Category Selector */}
                <div>
                  <label className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-1.5 block">Category</label>
                  <select
                    value={category}
                    onChange={(e) => { setCategory(e.target.value); setPage(1); }}
                    className="w-full p-2.5 bg-slate-50 rounded-xl text-xs font-bold text-brand-navy outline-none border-none"
                  >
                    <option value="">All Categories</option>
                    {CATEGORIES.filter(Boolean).map(cat => (
                      <option key={cat} value={cat} className="capitalize">{cat}</option>
                    ))}
                  </select>
                </div>

                {/* Status Selector */}
                <div>
                  <label className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-1.5 block">Status</label>
                  <select
                    value={status}
                    onChange={(e) => { setStatus(e.target.value); setPage(1); }}
                    className="w-full p-2.5 bg-slate-50 rounded-xl text-xs font-bold text-brand-navy outline-none border-none"
                  >
                    <option value="">All Statuses</option>
                    {STATUSES.filter(Boolean).map(stat => (
                      <option key={stat} value={stat}>{stat}</option>
                    ))}
                  </select>
                </div>

                {/* Sort Selector */}
                <div>
                  <label className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-1.5 block">Sort By</label>
                  <select
                    value={sort}
                    onChange={(e) => { setSort(e.target.value); setPage(1); }}
                    className="w-full p-2.5 bg-slate-50 rounded-xl text-xs font-bold text-brand-navy outline-none border-none"
                  >
                    {SORTS.map(item => (
                      <option key={item.value} value={item.value}>{item.label}</option>
                    ))}
                  </select>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Most Supported Issue Pin Card */}
        {stats?.mostSupportedIssue && !loading && (
          <div className="mb-8 p-4 bg-brand-gold/5 border border-brand-gold/20 rounded-2xl flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-xl bg-brand-gold/10 flex items-center justify-center text-brand-gold shrink-0">
                <ThumbsUp className="w-4 h-4" />
              </span>
              <div>
                <p className="text-[10px] font-black text-brand-gold uppercase tracking-widest">Most Supported Locality Issue</p>
                <p className="text-sm font-extrabold text-brand-navy capitalize mt-0.5">
                  {stats.mostSupportedIssue.category} at <span className="text-brand-slate font-medium text-xs">{stats.mostSupportedIssue.address}</span>
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs font-black text-brand-navy">{stats.mostSupportedIssue.supportCount} supporters</span>
              <span className="block text-[10px] text-brand-slate uppercase font-bold tracking-widest mt-0.5">{stats.mostSupportedIssue.status}</span>
            </div>
          </div>
        )}

        {/* Loading / Results Grid */}
        {loading ? (
          <div className="py-20 flex items-center justify-center">
            <Loader2 className="w-10 h-10 animate-spin text-brand-gold" />
          </div>
        ) : issues.length === 0 ? (
          <div className="py-20 text-center bg-white rounded-premium border border-slate-100 shadow-soft">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100">
              <MapPin className="w-8 h-8 text-slate-300" />
            </div>
            <p className="text-brand-navy font-black text-lg">No locality issues found</p>
            <p className="text-xs text-brand-slate/70 mt-1 max-w-sm mx-auto leading-relaxed">
              No issues match your current filter criteria or have been reported in your locality yet.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {issues.map((issue) => (
                <Card key={issue._id} className="p-0 overflow-hidden flex flex-col group relative">
                  {/* Category Image Cover */}
                  <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                    {issue.mediaUrl ? (
                      <img
                        src={issue.mediaUrl}
                        alt={issue.category}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        No Image
                      </div>
                    )}
                    <div className="absolute top-4 left-4 flex gap-2">
                      <Badge variant={issue.status.toLowerCase().replace(' ', '-')}>
                        {issue.status}
                      </Badge>
                      {issue.priority && (
                        <Badge variant={issue.priority.toLowerCase()}>
                          {issue.priority}
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Details */}
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-start justify-between mb-3">
                      <h3 className="font-extrabold text-lg text-brand-navy capitalize">{issue.category}</h3>
                      {issue.isEscalated && (
                        <Badge variant="escalated" className="scale-75 origin-right">Escalated</Badge>
                      )}
                    </div>

                    <div className="flex items-start gap-2 text-brand-slate text-sm mb-3">
                      <MapPin className="w-3.5 h-3.5 text-brand-gold shrink-0 mt-0.5" />
                      <p className="line-clamp-1 font-medium">{issue.address}</p>
                    </div>

                    {/* Support Stats indicator */}
                    {issue.supportCount > 0 && (
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-brand-emerald mb-4">
                        <ThumbsUp className="w-3 h-3" />
                        <span>Supported by {issue.supportCount} {issue.supportCount === 1 ? 'Citizen' : 'Citizens'}</span>
                      </div>
                    )}

                    <div className="mt-auto pt-4 border-t border-slate-50 flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-brand-slate/60 uppercase tracking-widest">
                        <Clock className="w-3 h-3" />
                        {new Date(issue.createdAt).toLocaleDateString()}
                      </div>
                      
                      <div className="flex gap-2">
                        {/* Support Issue logic (prevention details in backend) */}
                        {issue.supporters?.some(s => (s._id || s).toString() === user?._id?.toString()) ? (
                          <button
                            disabled
                            title="You already support this issue"
                            className="p-2 bg-brand-emerald/10 text-brand-emerald rounded-lg cursor-default"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleSupportLocalityIssue(issue._id)}
                            disabled={supportingIssueId === issue._id}
                            title="Support this issue"
                            className="p-2 bg-slate-50 text-brand-gold rounded-lg hover:bg-brand-gold/10 transition-colors disabled:opacity-50"
                          >
                            <ThumbsUp className="w-4 h-4" />
                          </button>
                        )}

                        <button
                          onClick={() => {
                            setSelectedIssue(issue);
                            setShowDetail(true);
                          }}
                          className="p-2 bg-slate-50 text-brand-navy rounded-lg hover:bg-brand-gold/10 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {/* Load More Pagination */}
            {hasMore && (
              <div className="mt-12 text-center">
                <Button
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="bg-brand-navy text-white hover:bg-brand-slate px-8 font-black justify-center"
                >
                  {loadingMore ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      Loading...
                    </>
                  ) : (
                    'Load More Issues'
                  )}
                </Button>
              </div>
            )}
          </>
        )}

        {/* Issue Details Modal (strictly hiding reporter email/phone) */}
        <AnimatePresence>
          {showDetail && selectedIssue && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => setShowDetail(false)}
                className="absolute inset-0 bg-brand-navy/80 backdrop-blur-sm"
              />

              <motion.div
                initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                className="relative w-full max-w-2xl bg-white rounded-premium shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
              >
                <div className="relative h-64 w-full bg-slate-100">
                  {selectedIssue.mediaUrl && (
                    <img src={selectedIssue.mediaUrl} className="w-full h-full object-cover" alt="Issue Evidence" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <button
                    onClick={() => setShowDetail(false)}
                    className="absolute top-4 right-4 p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/40 transition-all"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  <div className="absolute bottom-6 left-6">
                    <Badge variant={selectedIssue.status.toLowerCase().replace(' ', '-')}>{selectedIssue.status}</Badge>
                    <h2 className="text-2xl font-black text-white mt-2 capitalize">{selectedIssue.category}</h2>
                  </div>
                </div>

                <div className="p-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                    <div className="space-y-6">
                      <div>
                        <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-2">Location Address</p>
                        <div className="flex items-start gap-3">
                          <MapPin className="w-5 h-5 text-brand-gold shrink-0 mt-0.5" />
                          <p className="text-brand-navy font-bold text-sm leading-relaxed">{selectedIssue.address}</p>
                        </div>
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-2">Issue Description</p>
                        <p className="text-brand-slate font-medium text-sm leading-relaxed">{selectedIssue.description}</p>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div>
                        <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-2">Report Timeline</p>
                        <div className="flex items-center gap-3 text-brand-navy font-bold text-sm">
                          <Clock className="w-5 h-5 text-brand-gold" />
                          {new Date(selectedIssue.createdAt).toLocaleString()}
                        </div>
                      </div>
                      <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="flex items-center gap-2 mb-1">
                          <Shield className="w-4 h-4 text-brand-navy" />
                          <span className="text-xs font-black text-brand-navy uppercase tracking-widest">Tracking ID</span>
                        </div>
                        <code className="text-[10px] font-bold text-brand-gold">{selectedIssue._id.toUpperCase()}</code>
                      </div>
                    </div>
                  </div>

                  {/* Municipality updates / comments */}
                  {selectedIssue.history && selectedIssue.history.length > 0 && (
                    <div className="mt-8 pt-8 border-t border-slate-100">
                      <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-4">Municipality Status Updates</p>
                      <div className="space-y-4">
                        {selectedIssue.history.map((hist, i) => (
                          <div key={i} className="flex gap-4">
                            <div className="w-1.5 h-1.5 rounded-full bg-brand-gold shrink-0 mt-2" />
                            <div>
                              <p className="text-xs font-bold text-brand-navy">
                                Status changed to <Badge variant={hist.status.toLowerCase().replace(' ', '-')}>{hist.status}</Badge>
                              </p>
                              {hist.comment && <p className="text-xs text-brand-slate mt-1 italic">&ldquo;{hist.comment}&rdquo;</p>}
                              <span className="text-[9px] font-black text-brand-slate/60 uppercase tracking-widest mt-1 block">
                                {new Date(hist.updatedAt).toLocaleString()}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedIssue.status === 'Resolved' && selectedIssue.resolutionProof && (
                    <div className="mt-8 pt-8 border-t border-slate-100">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 bg-emerald-50 rounded-full flex items-center justify-center">
                          <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-brand-navy leading-none">Resolution Complete</h3>
                          <p className="text-xs text-brand-slate font-bold mt-1 uppercase tracking-widest">Authority Verification Proof</p>
                        </div>
                      </div>

                      <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100">
                        <div className="flex flex-col md:flex-row gap-6">
                          {selectedIssue.resolutionProof.mediaUrl && (
                            <img
                              src={selectedIssue.resolutionProof.mediaUrl}
                              className="w-full md:w-48 h-48 rounded-xl object-cover border-2 border-white shadow-sm"
                              alt="Resolution Proof"
                            />
                          )}
                          <div className="flex-1">
                            {selectedIssue.resolutionProof.comments && (
                              <p className="text-sm font-bold text-brand-navy mb-4 italic leading-relaxed">
                                &ldquo;{selectedIssue.resolutionProof.comments}&rdquo;
                              </p>
                            )}
                            <div className="flex items-center gap-2 text-[10px] font-black text-brand-slate/60 uppercase tracking-widest">
                              <Clock className="w-3 h-3" />
                              {new Date(selectedIssue.resolutionProof.timestamp).toLocaleString()}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Toast Notification for Supporting Success */}
        <AnimatePresence>
          {supportingSuccess && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="fixed top-6 right-6 z-[130] bg-emerald-600 text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-3 font-bold text-sm"
            >
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>{supportingSuccess}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </DashboardLayout>
  );
}

function StatCard({ label, value, color }) {
  const colors = {
    navy: 'text-brand-navy bg-brand-navy/5',
    orange: 'text-brand-orange bg-brand-orange/5',
    emerald: 'text-brand-emerald bg-brand-emerald/5',
    gold: 'text-brand-gold bg-brand-gold/5',
  };

  return (
    <Card hover={false} className="border-none shadow-soft">
      <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-1">{label}</p>
      <p className={`text-3xl font-black ${
        color === 'navy' ? 'text-brand-navy' : color === 'orange' ? 'text-brand-orange' : color === 'emerald' ? 'text-brand-emerald' : 'text-brand-gold'
      }`}>
        {value}
      </p>
    </Card>
  );
}
