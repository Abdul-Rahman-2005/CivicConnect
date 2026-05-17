'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Navbar from '../../components/ui/Navbar';
import Sidebar from '../../components/ui/Sidebar';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import ProtectedRoute from '../../components/ProtectedRoute';
import { apiFetch } from '../../utils/api';
import { User, Mail, Phone, MapPin, Camera, Save, Loader2, Lock } from 'lucide-react';
import { motion } from 'framer-motion';

export default function ProfilePage() {
  const { user, login } = useAuth();
  const [profile, setProfile] = useState({
    name: '',
    email: '',
    phone: '',
    avatar: '',
  });
  const [passwords, setPasswords] = useState({ old: '', new: '' });
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [avatarFile, setAvatarFile] = useState(null);
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    if (user) {
      setProfile({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        avatar: user.avatar || '',
      });
    }
  }, [user]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMsg({ type: '', text: '' });
    try {
      const formData = new FormData();
      formData.append('name', profile.name);
      formData.append('email', profile.email);
      formData.append('phone', profile.phone);
      if (avatarFile) formData.append('avatar', avatarFile);

      const res = await apiFetch('/api/users/profile', {
        method: 'PATCH',
        body: formData,
      });

      // Update local auth context
      localStorage.setItem('user', JSON.stringify(res.data));
      window.dispatchEvent(new Event('storage')); // Trigger update in other tabs
      
      setMsg({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message || 'Update failed' });
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMsg({ type: '', text: '' });
    try {
      await apiFetch('/api/users/change-password', {
        method: 'PATCH',
        body: JSON.stringify({
          oldPassword: passwords.old,
          newPassword: passwords.new
        }),
      });
      setMsg({ type: 'success', text: 'Password changed successfully.' });
      setPasswords({ old: '', new: '' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message || 'Change failed' });
    } finally {
      setLoading(false);
    }
  };

  const onFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAvatarFile(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-brand-white">
        <Navbar />
        <div className="flex">
          <Sidebar role={user?.role} />
          <main className="flex-1 p-6 lg:p-10 max-w-4xl mx-auto space-y-8">
            <header>
              <h1 className="text-3xl font-extrabold text-brand-navy tracking-tight">Account Settings</h1>
              <p className="text-brand-slate font-medium mt-1">Manage your identity and security across the platform.</p>
            </header>

            {msg.text && (
              <div className={`p-4 rounded-xl text-sm font-bold border ${msg.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-brand-emerald' : 'bg-red-50 border-red-100 text-brand-red'}`}>
                {msg.text}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="md:col-span-1">
                <Card className="text-center p-8 space-y-4 border-slate-100">
                  <div className="relative w-32 h-32 mx-auto group">
                    <img 
                      src={preview || profile.avatar || `https://ui-avatars.com/api/?name=${profile.name}&background=0F172A&color=fff`} 
                      className="w-full h-full rounded-full object-cover border-4 border-white shadow-lg"
                      alt="Avatar"
                    />
                    <label className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity">
                      <Camera className="text-white w-6 h-6" />
                      <input type="file" className="hidden" onChange={onFileChange} accept="image/*" />
                    </label>
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-brand-navy">{profile.name}</h2>
                    <p className="text-xs font-bold text-brand-gold uppercase tracking-widest mt-1">{user?.role?.replace('_', ' ')}</p>
                  </div>
                  <div className="pt-4 border-t border-slate-50 flex flex-col items-center gap-2">
                    <div className="flex items-center gap-2 text-xs font-medium text-brand-slate">
                      <MapPin className="w-3.5 h-3.5" />
                      {user?.location?.city}, {user?.location?.state}
                    </div>
                  </div>
                </Card>
              </div>

              <div className="md:col-span-2 space-y-8">
                <Card className="p-8 border-slate-100">
                  <h3 className="text-lg font-bold text-brand-navy flex items-center gap-2 mb-6">
                    <User className="w-5 h-5 text-brand-gold" /> Personal Information
                  </h3>
                  <form onSubmit={handleUpdateProfile} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Input label="Full Name" value={profile.name} onChange={e => setProfile({...profile, name: e.target.value})} />
                      <Input label="Email Address" type="email" value={profile.email} onChange={e => setProfile({...profile, email: e.target.value})} />
                      <Input label="Phone Number" value={profile.phone} onChange={e => setProfile({...profile, phone: e.target.value})} />
                    </div>
                    <Button type="submit" disabled={loading} className="w-full md:w-auto">
                      {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Save className="w-5 h-5 mr-2" /> Save Profile Changes</>}
                    </Button>
                  </form>
                </Card>

                <Card className="p-8 border-slate-100">
                  <h3 className="text-lg font-bold text-brand-navy flex items-center gap-2 mb-6">
                    <Lock className="w-5 h-5 text-brand-gold" /> Security & Password
                  </h3>
                  <form onSubmit={handleChangePassword} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Input label="Current Password" type="password" value={passwords.old} onChange={e => setPasswords({...passwords, old: e.target.value})} />
                      <Input label="New Password" type="password" value={passwords.new} onChange={e => setPasswords({...passwords, new: e.target.value})} />
                    </div>
                    <Button type="submit" variant="outline" disabled={loading} className="w-full md:w-auto">
                      {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Update Password'}
                    </Button>
                  </form>
                </Card>
              </div>
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
