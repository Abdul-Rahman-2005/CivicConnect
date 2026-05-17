'use client';

import { useEffect, useState } from 'react';
import Navbar from '../../../../components/ui/Navbar';
import Sidebar from '../../../../components/ui/Sidebar';
import Card from '../../../../components/ui/Card';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import ProtectedRoute from '../../../../components/ProtectedRoute';
import { apiFetch } from '../../../../utils/api';
import { Settings, Mail, Lock, Save, Loader2 } from 'lucide-react';
import { cn } from '../../../../utils/cn';

export default function AdminSettingsPage() {
  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <SettingsContent />
    </ProtectedRoute>
  );
}

function SettingsContent() {
  const [platform, setPlatform] = useState({
    platformName: 'CivicConnect',
    escalationDays: 3,
    maintenanceMode: false,
    emailNotifications: true,
    approvalAlerts: true,
    escalationAlerts: true,
    jwtSessionDays: 30,
  });
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiFetch('/api/admin/platform-settings')
      .then((r) => setPlatform((p) => ({ ...p, ...r.data })))
      .catch(() => {});
  }, []);

  const savePlatform = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMsg({ type: '', text: '' });
    try {
      await apiFetch('/api/admin/platform-settings', {
        method: 'PUT',
        body: JSON.stringify(platform),
      });
      setMsg({ type: 'success', text: 'Platform settings saved.' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message || 'Save failed' });
    } finally {
      setLoading(false);
    }
  };

  const saveCredentials = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMsg({ type: '', text: '' });
    try {
      await apiFetch('/api/admin/update-credentials', {
        method: 'PUT',
        body: JSON.stringify({ email: newEmail, password: newPassword }),
      });
      setMsg({ type: 'success', text: 'Credentials updated.' });
      setNewEmail('');
      setNewPassword('');
    } catch (err) {
      setMsg({ type: 'error', text: err.message || 'Update failed' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-white">
      <Navbar />
      <div className="flex">
        <Sidebar role="admin" />
        <main className="flex-1 p-6 lg:p-10 max-w-3xl mx-auto space-y-8">
          <header>
            <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">System Settings</h1>
            <p className="text-brand-slate font-medium mt-1">Admin profile, security, notifications, and platform configuration.</p>
          </header>

          {msg.text && (
            <div className={cn('p-4 rounded-xl text-sm font-bold border', msg.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-brand-emerald' : 'bg-red-50 border-red-100 text-brand-red')}>
              {msg.text}
            </div>
          )}

          <Card className="p-8 border-slate-100">
            <h2 className="text-lg font-bold text-brand-navy flex items-center gap-2 mb-6">
              <Settings className="w-5 h-5 text-brand-gold" /> Admin Profile
            </h2>
            <form onSubmit={saveCredentials} className="space-y-4">
              <Input label="Change Admin Email" type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
              <Input label="New Password" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              <Button type="submit" disabled={loading}>{loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Save className="w-5 h-5 mr-2" /> Update Credentials</>}</Button>
            </form>
          </Card>

          <Card className="p-8 border-slate-100">
            <h2 className="text-lg font-bold text-brand-navy mb-6">Notification Settings</h2>
            <div className="space-y-3">
              {[
                ['emailNotifications', 'Email notifications'],
                ['approvalAlerts', 'Approval alerts'],
                ['escalationAlerts', 'Escalation alerts'],
              ].map(([key, label]) => (
                <label key={key} className="flex items-center gap-3 text-sm font-semibold text-brand-slate">
                  <input
                    type="checkbox"
                    checked={platform[key]}
                    onChange={(e) => setPlatform({ ...platform, [key]: e.target.checked })}
                    className="rounded border-slate-300"
                  />
                  {label}
                </label>
              ))}
            </div>
          </Card>

          <Card className="p-8 border-slate-100">
            <h2 className="text-lg font-bold text-brand-navy mb-6">Platform Settings</h2>
            <form onSubmit={savePlatform} className="space-y-4">
              <Input label="Platform Name" value={platform.platformName} onChange={(e) => setPlatform({ ...platform, platformName: e.target.value })} />
              <Input label="Escalation timer (days)" type="number" min={1} max={30} value={platform.escalationDays} onChange={(e) => setPlatform({ ...platform, escalationDays: Number(e.target.value) })} />
              <Input label="JWT session (days)" type="number" min={1} max={90} value={platform.jwtSessionDays} onChange={(e) => setPlatform({ ...platform, jwtSessionDays: Number(e.target.value) })} />
              <label className="flex items-center gap-3 text-sm font-semibold text-brand-slate">
                <input type="checkbox" checked={platform.maintenanceMode} onChange={(e) => setPlatform({ ...platform, maintenanceMode: e.target.checked })} />
                Maintenance mode
              </label>
              <Button type="submit" disabled={loading}>{loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Save Platform Settings'}</Button>
            </form>
          </Card>

          <Card className="p-8 border-slate-100 opacity-90">
            <h2 className="text-lg font-bold text-brand-navy mb-2">Regional Management</h2>
            <p className="text-sm text-brand-slate">States and districts are managed via the centralized location dataset used at signup. Contact system admin to extend coverage.</p>
          </Card>
        </main>
      </div>
    </div>
  );
}
