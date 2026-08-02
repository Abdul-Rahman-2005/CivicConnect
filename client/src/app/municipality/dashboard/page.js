'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import DashboardLayout from '@/components/ui/DashboardLayout';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import ProtectedRoute from '@/components/ProtectedRoute';
import { 
  Inbox, 
  Clock, 
  CheckCircle2, 
  MapPin, 
  ArrowUpRight, 
  MoreHorizontal,
  ChevronRight,
  Filter,
  Download,
  Loader2,
  X,
  Upload,
  AlertTriangle,
  ThumbsUp,
  ArrowDownWideNarrow,
  ArrowUpWideNarrow
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { apiFetch } from '@/utils/api';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';

export default function MunicipalityDashboard() {
  return (
    <ProtectedRoute allowedRoles={['municipality']}>
      <MunicipalityDashboardContent />
    </ProtectedRoute>
  );
}

function MunicipalityDashboardContent() {
  const { user } = useAuth();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [resolutionComment, setResolutionComment] = useState('');
  const [resolutionFile, setResolutionFile] = useState(null);
  const [updating, setUpdating] = useState(null);
  const [supportSort, setSupportSort] = useState(null); // 'highest' | 'lowest' | null

  const [stats, setStats] = useState(null);

  async function fetchData() {
    setLoading(true);
    try {
      const issuesRes = await apiFetch('/api/issues/assigned');
      setIssues(issuesRes.data || []);
    } catch (err) {
      console.error('Failed to fetch assigned issues:', err.message);
    }
    try {
      const statsRes = await apiFetch('/api/issues/analytics');
      setStats(statsRes.data);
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

  const handleUpdateStatus = async (id, status) => {
    setUpdating(id);
    try {
      await apiFetch(`/api/issues/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, comment: `Status updated to ${status}` }),
      });
      fetchData();
    } catch (err) {
      alert(err.message || 'Update failed');
    } finally {
      setUpdating(null);
    }
  };

  const handleResolveIssue = async (e) => {
    e.preventDefault();
    if (!resolutionFile) return alert('Please upload resolution proof');
    
    setUpdating(selectedIssue._id);
    try {
      const formData = new FormData();
      formData.append('status', 'Resolved');
      formData.append('comment', resolutionComment);
      formData.append('proof', resolutionFile);

      await apiFetch(`/api/issues/${selectedIssue._id}/status`, {
        method: 'PATCH',
        body: formData,
      });

      setShowResolveModal(false);
      setResolutionComment('');
      setResolutionFile(null);
      fetchData();
    } catch (err) {
      alert(err.message || 'Resolution failed');
    } finally {
      setUpdating(null);
    }
  };

  return (
    <DashboardLayout role="municipality">
      <main className="flex-1 p-6 lg:p-10 max-w-7xl mx-auto">
        {/* Header */}
        <header className="mb-10 animate-in">
          <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Authority Task Queue</h1>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs font-bold text-brand-gold uppercase tracking-widest">Zone: {user?.name}</span>
            <div className="w-1 h-1 bg-slate-300 rounded-full" />
            <span className="text-xs font-medium text-brand-slate">Regional Oversight Operations</span>
          </div>
        </header>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
          <StatsCard 
            label="Active Tasks" 
            value={stats?.activeIssues ?? 0} 
            icon={<Inbox className="w-5 h-5" />}
            color="orange"
          />
          <StatsCard 
            label="Completed" 
            value={stats?.completedIssues ?? 0} 
            icon={<CheckCircle2 className="w-5 h-5" />}
            color="emerald"
          />
          <StatsCard 
            label="Escalations" 
            value={stats?.escalationCount ?? 0} 
            icon={<AlertTriangle className="w-5 h-5" />}
            color="navy"
          />
          <StatsCard 
            label="Performance" 
            value={`${stats?.performanceScore ?? 0}%`} 
            icon={<ArrowUpRight className="w-5 h-5" />}
            color="emerald"
          />
        </div>

        {/* Table Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-brand-navy">Incident Logs</h2>
            <Badge className="bg-slate-100 text-slate-500">{issues.length} Total</Badge>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="ghost" size="sm"
              onClick={() => setSupportSort(s => s === 'highest' ? null : 'highest')}
              className={`bg-white border border-slate-100 ${supportSort === 'highest' ? 'ring-2 ring-brand-gold/30' : ''}`}
            >
              <ArrowDownWideNarrow className="w-4 h-4 mr-1.5" /> Highest Support
            </Button>
            <Button
              variant="ghost" size="sm"
              onClick={() => setSupportSort(s => s === 'lowest' ? null : 'lowest')}
              className={`bg-white border border-slate-100 ${supportSort === 'lowest' ? 'ring-2 ring-brand-gold/30' : ''}`}
            >
              <ArrowUpWideNarrow className="w-4 h-4 mr-1.5" /> Lowest Support
            </Button>
            <Button variant="ghost" size="sm" className="bg-white border border-slate-100">
              <Filter className="w-4 h-4 mr-2" /> Filter
            </Button>
            <Button variant="ghost" size="sm" className="bg-white border border-slate-100">
              <Download className="w-4 h-4 mr-2" /> Export CSV
            </Button>
          </div>
        </div>

        {/* Issue Data Grid */}
        <Card className="p-0 overflow-hidden border-slate-100">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100">
                  <th className="px-6 py-4 text-xs font-black text-brand-slate uppercase tracking-widest">Issue Details</th>
                  <th className="px-6 py-4 text-xs font-black text-brand-slate uppercase tracking-widest">Geographic Address</th>
                  <th className="px-6 py-4 text-xs font-black text-brand-slate uppercase tracking-widest">Supporters</th>
                  <th className="px-6 py-4 text-xs font-black text-brand-slate uppercase tracking-widest">Status & Flags</th>
                  <th className="px-6 py-4 text-xs font-black text-brand-slate uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {(() => {
                  let sortedIssues = [...issues];
                  if (supportSort === 'highest') sortedIssues.sort((a, b) => (b.supportCount || 0) - (a.supportCount || 0));
                  else if (supportSort === 'lowest') sortedIssues.sort((a, b) => (a.supportCount || 0) - (b.supportCount || 0));
                  return sortedIssues;
                })().map((issue) => (
                  <tr key={issue._id} className="hover:bg-slate-50/30 transition-colors group">
                    <td className="px-6 py-5">
                      <div className="flex flex-col">
                        <span className="font-extrabold text-brand-navy capitalize">{issue.category}</span>
                        <span className="text-[10px] font-bold text-brand-slate/60 mt-0.5">
                          ID: {issue._id.substring(18).toUpperCase()} • {new Date(issue.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2 max-w-xs">
                        <MapPin className="w-3.5 h-3.5 text-brand-gold shrink-0" />
                        <span className="text-sm font-medium text-brand-slate line-clamp-1">{issue.address}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-1.5">
                        <ThumbsUp className="w-3.5 h-3.5 text-brand-gold" />
                        <span className="text-sm font-extrabold text-brand-navy">{issue.supportCount || 0}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2">
                        <Badge variant={issue.status.toLowerCase().replace(' ', '-')}>
                          {issue.status}
                        </Badge>
                        {issue.isEscalated && (
                          <Badge variant="escalated" className="animate-pulse">ESCALATED</Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {issue.status === 'Pending' && (
                          <Button 
                            size="sm" 
                            disabled={updating === issue._id}
                            onClick={() => handleUpdateStatus(issue._id, 'In Progress')}
                            className="px-3 py-1.5 h-auto text-xs bg-brand-navy hover:bg-brand-slate"
                          >
                            {updating === issue._id ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Initialize'}
                          </Button>
                        )}
                        {issue.status === 'In Progress' && (
                          <Button 
                            size="sm" 
                            variant="gold"
                            disabled={updating === issue._id}
                            onClick={() => {
                              setSelectedIssue(issue);
                              setShowResolveModal(true);
                            }}
                            className="px-3 py-1.5 h-auto text-xs"
                          >
                            Resolve
                          </Button>
                        )}
                        <button className="p-2 text-brand-slate hover:text-brand-navy hover:bg-slate-100 rounded-lg transition-all">
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                
                {issues.length === 0 && !loading && (
                  <tr>
                    <td colSpan="5" className="px-6 py-20 text-center">
                      <div className="max-w-xs mx-auto">
                        <Inbox className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                        <p className="text-brand-navy font-bold">Queue Empty</p>
                        <p className="text-xs text-brand-slate mt-1">There are no pending or active incidents assigned to your zone at this time.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </main>

      {/* Resolution Modal */}
      <AnimatePresence>
        {showResolveModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowResolveModal(false)}
              className="absolute inset-0 bg-brand-navy/80 backdrop-blur-sm"
            />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-premium shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-extrabold text-brand-navy">Resolve Incident</h2>
                  <p className="text-[10px] font-black text-brand-gold uppercase tracking-widest mt-1">Ref: {selectedIssue?._id.toUpperCase()}</p>
                </div>
                <button onClick={() => setShowResolveModal(false)} className="p-2 hover:bg-slate-100 rounded-lg">
                  <X className="w-5 h-5 text-brand-slate" />
                </button>
              </div>

              <form onSubmit={handleResolveIssue} className="p-6 space-y-6">
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-brand-navy">Resolution Evidence</label>
                  <div className="relative group">
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={(e) => setResolutionFile(e.target.files[0])}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      required
                    />
                    <div className="py-8 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50 flex flex-col items-center justify-center group-hover:border-brand-gold/50 transition-colors">
                      {resolutionFile ? (
                        <div className="text-center">
                          <CheckCircle2 className="w-8 h-8 text-brand-emerald mx-auto mb-2" />
                          <p className="text-xs font-bold text-brand-navy">{resolutionFile.name}</p>
                        </div>
                      ) : (
                        <div className="text-center">
                          <Upload className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                          <p className="text-xs font-bold text-brand-slate">Click or drag to upload resolution proof</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-brand-navy">Official Comment</label>
                  <textarea 
                    value={resolutionComment}
                    onChange={(e) => setResolutionComment(e.target.value)}
                    placeholder="Provide details on the resolution process..."
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-brand-navy outline-none focus:ring-2 focus:ring-brand-gold/20 h-24 resize-none"
                    required
                  />
                </div>

                <div className="pt-4 flex gap-3">
                  <Button variant="ghost" type="button" onClick={() => setShowResolveModal(false)} className="flex-1 border-slate-100">
                    Cancel
                  </Button>
                  <Button type="submit" disabled={updating === selectedIssue?._id} className="flex-1">
                    {updating === selectedIssue?._id ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Confirm Resolution'}
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </DashboardLayout>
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
        <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest leading-none mb-1">{label}</p>
        <p className="text-2xl font-black text-brand-navy leading-none">{value}</p>
      </div>
      <div className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity">
        <ArrowUpRight className="w-4 h-4 text-brand-slate" />
      </div>
    </Card>
  );
}

// Minimal utility
function cn(...inputs) { return inputs.filter(Boolean).join(' '); }
