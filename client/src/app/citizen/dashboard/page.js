'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import DashboardLayout from '@/components/ui/DashboardLayout';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import ProtectedRoute from '@/components/ProtectedRoute';
import GPSCamera from '@/components/GPSCamera';
import { apiFetch } from '@/utils/api';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import { Plus, Search, Filter, MapPin, Clock, Camera, ChevronRight, X, Eye, Trash2, CheckCircle2, Shield, Loader2, AlertTriangle, AlertCircle, ThumbsUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function CitizenDashboard() {
  return (
    <ProtectedRoute allowedRoles={['citizen']}>
      <CitizenDashboardContent />
    </ProtectedRoute>
  );
}

function CitizenDashboardContent() {
  const { user } = useAuth();
  const [issues, setIssues] = useState([]);
  const [showCamera, setShowCamera] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [category, setCategory] = useState('garbage');
  const [description, setDescription] = useState('');
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [isDeleting, setIsDeleting] = useState(null);
  const [duplicatePrompt, setDuplicatePrompt] = useState(null);
  const [isSupporting, setIsSupporting] = useState(false);
  const [supportingSuccess, setSupportingSuccess] = useState(null);
  const [supportingIssueId, setSupportingIssueId] = useState(null);

  const [stats, setStats] = useState(null);

  async function fetchData() {
    try {
      const [issuesRes, statsRes] = await Promise.all([
        apiFetch('/api/issues/my'),
        apiFetch('/api/issues/analytics')
      ]);
      setIssues(issuesRes.data || []);
      setStats(statsRes.data);
    } catch (err) {
      console.error('Failed to fetch dashboard data');
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  // Realtime: auto-refresh on issue changes
  useRealtimeSync(fetchData, ['issue:new', 'issue:update', 'issue:escalated']);

  const handleDeleteIssue = async (id) => {
    if (!window.confirm('Are you sure you want to delete this report? This action is permanent.')) return;
    setIsDeleting(id);
    try {
      await apiFetch(`/api/issues/${id}`, { method: 'DELETE' });
      fetchData();
    } catch (err) {
      alert(err.message || 'Delete failed');
    } finally {
      setIsDeleting(null);
    }
  };

  const handleCapture = async (capturedData) => {
    setReporting(true);
    try {
      const formData = new FormData();
      formData.append('category', category);
      formData.append('description', description);
      formData.append('lat', capturedData.location.lat);
      formData.append('lng', capturedData.location.lng);
      formData.append('address', capturedData.address);
      formData.append('accuracy', capturedData.location.accuracy);

      const resBlob = await fetch(capturedData.image);
      const blob = await resBlob.blob();
      formData.append('media', blob, 'report.jpg');

      // Pre-check for duplicate issue BEFORE creating document
      let checkRes = null;
      try {
        checkRes = await apiFetch('/api/issues/check-duplicate', {
          method: 'POST',
          body: formData,
        });
      } catch (checkErr) {
        console.warn('Pre-check duplicate failed:', checkErr);
      }

      const dupData = checkRes?.data;
      const matchedIssue = checkRes?.matchedIssue;
      const confidence = dupData ? (dupData.duplicateConfidence ?? dupData.confidence ?? 0) : 0;
      const isDuplicateDetected = dupData && (confidence >= 80 || dupData.isDuplicate || dupData.duplicateStatus === 'Duplicate');

      if (isDuplicateDetected) {
        // If confidence >= 80%, DO NOT create new report automatically.
        // Prompt user to Support Existing Report or Create New Report.
        setShowCamera(false);
        setDuplicatePrompt({
          confidence,
          matchedId: dupData.matchedIssueId,
          matchedTitle: dupData.matchedIssueTitle || matchedIssue?.category || 'Nearby Report',
          matchedIssue,
          distance: dupData.distance,
          textSimilarity: dupData.textSimilarity,
          imageSimilarity: dupData.imageSimilarity,
          formData,
        });
        return;
      }

      // If confidence <= 80%, create new report directly
      await apiFetch('/api/issues', {
        method: 'POST',
        body: formData,
      });

      setShowCamera(false);
      setDescription('');
      fetchData();
    } catch (err) {
      alert(err.message || 'Failed to report issue');
    } finally {
      setReporting(false);
    }
  };

  const handleForceCreateReport = async () => {
    if (!duplicatePrompt?.formData) return;
    setReporting(true);
    try {
      await apiFetch('/api/issues', {
        method: 'POST',
        body: duplicatePrompt.formData,
      });
      setDuplicatePrompt(null);
      setDescription('');
      fetchData();
    } catch (err) {
      alert(err.message || 'Failed to submit issue report');
    } finally {
      setReporting(false);
    }
  };

  const handleSupportExistingReport = async (issueId) => {
    if (!issueId) return;
    setIsSupporting(true);
    try {
      const res = await apiFetch(`/api/issues/${issueId}/support`, {
        method: 'POST',
      });
      setSupportingSuccess(res.message || 'Thank you! You are now supporting this report.');
      setDuplicatePrompt(null);
      fetchData();

      setTimeout(() => setSupportingSuccess(null), 5000);
    } catch (err) {
      alert(err.message || 'Failed to support report');
    } finally {
      setIsSupporting(false);
    }
  };

  const handleSupportIssueCard = async (issueId) => {
    setSupportingIssueId(issueId);
    try {
      const res = await apiFetch(`/api/issues/${issueId}/support`, { method: 'POST' });
      // Optimistic UI update
      setIssues(prev => prev.map(iss => {
        if (iss._id === issueId) {
          return {
            ...iss,
            supportCount: res.supportCount ?? (iss.supportCount || 0) + 1,
            supporters: [...(iss.supporters || []), user?._id],
          };
        }
        return iss;
      }));
    } catch (err) {
      alert(err.message || 'Failed to support issue');
    } finally {
      setSupportingIssueId(null);
    }
  };

  return (
    <DashboardLayout role="citizen">
      <main className="flex-1 p-6 lg:p-10 max-w-7xl mx-auto">
        {/* Welcome Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div className="animate-in">
            <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Citizen Dashboard</h1>
            <p className="text-brand-slate font-medium mt-1">Hello, {user?.name}. Here&apos;s what&apos;s happening in your neighborhood.</p>
          </div>
          <Button onClick={() => setShowCamera(true)} className="shadow-brand-navy/20">
            <Plus className="w-5 h-5 mr-1" /> Report New Issue
          </Button>
        </header>

        {/* Stats Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <StatCard label="Total Reports" value={stats?.totalReports ?? 0} color="navy" />
          <StatCard label="Pending" value={stats?.pendingReports ?? 0} color="orange" />
          <StatCard label="Resolved" value={stats?.resolvedReports ?? 0} color="emerald" />
          <StatCard label="Live Impact" value={stats?.contributionScore ?? 0} color="gold" />
        </div>

        {/* Recent History Section */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-brand-navy">Recent Reports</h2>
            <div className="flex gap-2">
              <button className="p-2 bg-white border border-slate-100 rounded-lg text-brand-slate hover:text-brand-navy transition-all"><Search className="w-4 h-4" /></button>
              <button className="p-2 bg-white border border-slate-100 rounded-lg text-brand-slate hover:text-brand-navy transition-all"><Filter className="w-4 h-4" /></button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {issues.map((issue, idx) => (
              <Card key={issue._id} className="p-0 overflow-hidden flex flex-col group">
                <div className="relative h-48 w-full overflow-hidden">
                  <img 
                    src={issue.mediaUrl} 
                    alt={issue.category} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-4 left-4">
                    <Badge variant={issue.status.toLowerCase().replace(' ', '-')}>
                      {issue.status}
                    </Badge>
                  </div>
                </div>
                
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="font-extrabold text-lg text-brand-navy capitalize">{issue.category}</h3>
                    {issue.isEscalated && <Badge variant="escalated" className="scale-75 origin-right">Escalated</Badge>}
                  </div>
                  
                  <div className="flex items-center gap-2 text-brand-slate text-sm mb-2">
                    <MapPin className="w-3.5 h-3.5 text-brand-gold shrink-0" />
                    <p className="line-clamp-1 font-medium">{issue.address}</p>
                  </div>

                  {(issue.supportCount > 0) && (
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-brand-emerald mb-2">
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
                      {/* Support button — hidden for own issues */}
                      {issue.reportedBy !== user?._id && issue.reportedBy?._id !== user?._id && (
                        issue.supporters?.some(s => (s._id || s).toString() === user?._id?.toString()) ? (
                          <button
                            disabled
                            title="You already support this issue"
                            className="p-2 bg-brand-emerald/10 text-brand-emerald rounded-lg cursor-default"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleSupportIssueCard(issue._id)}
                            disabled={supportingIssueId === issue._id}
                            title="Support this issue"
                            className="p-2 bg-slate-50 text-brand-gold rounded-lg hover:bg-brand-gold/10 transition-colors disabled:opacity-50"
                          >
                            <ThumbsUp className="w-4 h-4" />
                          </button>
                        )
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
                      <button 
                        onClick={() => handleDeleteIssue(issue._id)}
                        disabled={isDeleting === issue._id}
                        className="p-2 bg-slate-50 text-brand-red rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <button className="text-brand-navy group-hover:translate-x-1 transition-transform ml-auto">
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
            
            {issues.length === 0 && (
              <div className="col-span-full py-20 text-center bg-slate-50 rounded-premium border-2 border-dashed border-slate-200">
                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                  <Camera className="w-8 h-8 text-slate-300" />
                </div>
                <p className="text-brand-slate font-bold">No issues reported yet.</p>
                <p className="text-xs text-brand-slate/60 mt-1">Be the eyes of your community and report an issue today.</p>
              </div>
            )}
          </div>
        </section>

        {/* Reporting Modal */}
        <AnimatePresence>
          {showCamera && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => !reporting && setShowCamera(false)}
                className="absolute inset-0 bg-brand-navy/80 backdrop-blur-sm"
              />
              
              <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative w-full max-w-2xl bg-white rounded-premium shadow-2xl overflow-hidden"
              >
                <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-extrabold text-brand-navy">Report Civic Issue</h2>
                    <p className="text-xs font-bold text-brand-gold uppercase tracking-widest mt-1">Step 1: Capture Verification</p>
                  </div>
                  <button 
                    onClick={() => setShowCamera(false)} 
                    className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                    disabled={reporting}
                  >
                    <X className="w-5 h-5 text-brand-slate" />
                  </button>
                </div>

                <div className="p-6">
                  {!reporting ? (
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-1.5">
                          <label className="text-sm font-bold text-brand-navy ml-1">Issue Category</label>
                          <select 
                            value={category} 
                            onChange={(e) => setCategory(e.target.value)}
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-brand-navy outline-none focus:ring-2 focus:ring-brand-gold/20"
                          >
                            <option value="garbage">Garbage / Waste</option>
                            <option value="drainage">Drainage Issues</option>
                            <option value="roads">Road Damage</option>
                            <option value="streetlights">Streetlight Malfunction</option>
                            <option value="water">Water Supply</option>
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-sm font-bold text-brand-navy ml-1">Description</label>
                          <textarea 
                            value={description} 
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Describe the issue in detail..."
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-brand-navy outline-none focus:ring-2 focus:ring-brand-gold/20 h-[100px] resize-none"
                          />
                        </div>
                      </div>
                      
                      <div className="bg-slate-50 rounded-xl p-2 border border-slate-100 overflow-hidden">
                        <GPSCamera onCapture={handleCapture} />
                      </div>
                    </div>
                  ) : (
                    <div className="py-20 text-center">
                      <div className="w-16 h-16 border-4 border-brand-gold border-t-transparent rounded-full animate-spin mx-auto mb-6" />
                      <h3 className="text-xl font-bold text-brand-navy">Uploading Report...</h3>
                      <p className="text-brand-slate mt-2">Uploading GPS data and verifying location.</p>
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Issue Detail Modal */}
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
                <div className="relative h-64 w-full">
                  <img src={selectedIssue.mediaUrl} className="w-full h-full object-cover" alt="Issue Evidence" />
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
                        <p className="text-[10px] font-black text-brand-slate uppercase tracking-widest mb-2">Location Information</p>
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
                          <img 
                            src={selectedIssue.resolutionProof.mediaUrl} 
                            className="w-full md:w-48 h-48 rounded-xl object-cover border-2 border-white shadow-sm"
                            alt="Resolution Proof"
                          />
                          <div className="flex-1">
                            <p className="text-sm font-bold text-brand-navy mb-4 italic leading-relaxed">
                              &ldquo;{selectedIssue.resolutionProof.comments}&rdquo;
                            </p>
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

        {/* Duplicate Prompt Modal (> 80% Confidence) */}
        <AnimatePresence>
          {duplicatePrompt && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => setDuplicatePrompt(null)}
                className="absolute inset-0 bg-brand-navy/80 backdrop-blur-sm"
              />

              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="relative w-full max-w-lg bg-white rounded-premium shadow-2xl overflow-hidden p-6 text-center"
              >
                <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4 text-amber-600">
                  <AlertTriangle className="w-8 h-8" />
                </div>

                <h3 className="text-xl font-extrabold text-brand-navy">
                  Duplicate Issue Detected ({Math.round(duplicatePrompt.confidence)}% Match)
                </h3>

                <div className="my-4 p-4 bg-amber-50 border border-amber-100 rounded-2xl text-left">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-black text-amber-800 uppercase tracking-widest">Matched Nearby Report</span>
                    <span className="text-xs font-bold text-amber-600 bg-amber-100 px-2 py-0.5 rounded-full">{duplicatePrompt.distance}m away</span>
                  </div>
                  {duplicatePrompt.matchedIssue ? (
                    <div className="flex items-center gap-3 mt-2">
                      {duplicatePrompt.matchedIssue.mediaUrl && (
                        <img src={duplicatePrompt.matchedIssue.mediaUrl} alt="" className="w-14 h-14 object-cover rounded-lg shrink-0" />
                      )}
                      <div>
                        <h4 className="font-extrabold text-brand-navy capitalize text-sm">{duplicatePrompt.matchedIssue.category}</h4>
                        <p className="text-xs text-brand-slate line-clamp-2 mt-0.5">{duplicatePrompt.matchedIssue.description}</p>
                        <p className="text-[10px] font-bold text-brand-slate/60 mt-1 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-brand-gold" /> {duplicatePrompt.matchedIssue.address}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-brand-slate font-medium">
                      Similar issue reported nearby: <strong>{duplicatePrompt.matchedTitle}</strong>
                    </p>
                  )}
                </div>

                <p className="text-xs text-brand-slate mb-6 leading-relaxed">
                  Would you like to <strong>support the existing report</strong> to raise its priority, or <strong>create a new report</strong> anyway?
                </p>

                <div className="flex flex-col gap-2.5">
                  <Button
                    onClick={() => handleSupportExistingReport(duplicatePrompt.matchedId)}
                    disabled={isSupporting}
                    className="w-full justify-center bg-brand-gold text-brand-navy hover:bg-brand-gold/90 font-black"
                  >
                    <ThumbsUp className="w-4 h-4 mr-2" />
                    {isSupporting ? 'Supporting Report...' : 'Support Existing Report'}
                  </Button>

                  <Button
                    onClick={handleForceCreateReport}
                    disabled={reporting}
                    variant="outline"
                    className="w-full justify-center text-brand-navy border-slate-200 hover:bg-slate-50"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    {reporting ? 'Creating Report...' : 'Create New Report'}
                  </Button>

                  <button
                    onClick={() => setDuplicatePrompt(null)}
                    className="w-full py-2 text-xs font-bold text-brand-slate hover:underline mt-1"
                  >
                    Cancel
                  </button>
                </div>
              </motion.div>
            </div>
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
      <p className={cn("text-3xl font-black", color === 'navy' ? 'text-brand-navy' : color === 'orange' ? 'text-brand-orange' : color === 'emerald' ? 'text-brand-emerald' : 'text-brand-gold')}>
        {value}
      </p>
    </Card>
  );
}

// Minimal utility
function cn(...inputs) { return inputs.filter(Boolean).join(' '); }
