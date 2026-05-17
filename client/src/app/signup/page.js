'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Mail, ArrowRight, CheckCircle2, Loader2, Building2, MapPin } from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Card from '../../components/ui/Card';
import LocationSelector from '../../components/LocationSelector';
import { apiFetch } from '../../utils/api';
import { validateLocation } from '../../data/locationHierarchy';

export default function SignupPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'citizen',
    state: '',
    district: '',
    city: '',
    organizationName: ''
  });
  const [step, setStep] = useState(1); // 1: Info, 2: OTP/Success
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSignup = async (e) => {
    e.preventDefault();
    setError('');
    // Skip complex validation for brevity or rely on backend
    if (!formData.state || !formData.district || !formData.city) {
      setError('Please select complete location details.');
      return;
    }
    setLoading(true);

    const signupEndpoints = {
      citizen: '/api/auth/signup/citizen',
      municipality: '/api/auth/signup/municipality',
      higher_authority: '/api/auth/signup/higher-authority'
    };

    try {
      await apiFetch(signupEndpoints[formData.role], {
        method: 'POST',
        body: JSON.stringify(formData),
      });
      if (formData.role === 'citizen') setStep(2); // Show OTP
      else setStep(3); // Show "Waiting for Approval"
    } catch (err) {
      setError(err.message || 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await apiFetch('/api/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email: formData.email, code: otp }),
      });
      router.push('/login?verified=true');
    } catch (err) {
      setError(err.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-white flex flex-col md:flex-row">
      <div className="hidden md:flex w-1/4 bg-brand-navy p-12 flex-col justify-between relative overflow-hidden">
        <Link href="/" className="flex items-center gap-2 z-10">
          <Shield className="text-brand-gold w-8 h-8" />
          <span className="text-2xl font-black text-white tracking-tighter">CivicConnect</span>
        </Link>
        <div className="z-10">
          <h2 className="text-3xl font-extrabold text-white mb-4">Empowering Governance.</h2>
          <p className="text-brand-white/60">Secure, role-based infrastructure for modern city management.</p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-2xl">
          <AnimatePresence mode="wait">
            {step === 1 ? (
              <motion.div key="step1" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
                <div className="mb-8">
                  <h1 className="text-3xl font-extrabold text-brand-navy mb-2 tracking-tight">Create your account</h1>
                  <p className="text-brand-slate font-medium">Select your role and provide your official details.</p>
                </div>

                <Card hover={false} className="border-slate-200">
                  {error && <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl text-brand-red text-sm font-bold">{error}</div>}
                  
                  <form onSubmit={handleSignup} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
                      {['citizen', 'municipality', 'higher_authority'].map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setFormData({...formData, role: r})}
                          className={cn(
                            "px-3 py-3 rounded-xl border-2 font-bold text-[10px] uppercase tracking-widest transition-all",
                            formData.role === r ? "border-brand-navy bg-brand-navy text-white" : "border-slate-100 text-brand-slate hover:border-slate-200"
                          )}
                        >
                          {r.replace('_', ' ')}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {formData.role === 'municipality' ? (
                        <Input label="Organization Name" required value={formData.organizationName} onChange={e => setFormData({...formData, organizationName: e.target.value})} />
                      ) : (
                        <Input label="Full Name" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                      )}
                      <Input label="Official Email" type="email" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                      <Input label="Phone Number" required value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
                      <Input label="Password" type="password" required value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} />
                    </div>

                    <div className="p-4 bg-slate-50 rounded-xl space-y-4">
                      <p className="text-[10px] font-black text-brand-navy uppercase tracking-widest flex items-center gap-2">
                        <MapPin className="w-3 h-3 text-brand-gold" /> Jurisdiction / Location
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <LocationSelector
                          state={formData.state}
                          district={formData.district}
                          city={formData.city}
                          onChange={(patch) => setFormData({ ...formData, ...patch })}
                        />
                      </div>
                    </div>

                    <Button type="submit" className="w-full py-4" disabled={loading}>
                      {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <>Continue Registration <ArrowRight className="w-5 h-5 ml-2" /></>}
                    </Button>
                  </form>
                </Card>
              </motion.div>
            ) : step === 2 ? (
              <motion.div key="step2" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
                <div className="mb-10">
                  <div className="w-16 h-16 bg-brand-gold/10 rounded-full flex items-center justify-center mx-auto mb-6"><Mail className="w-8 h-8 text-brand-gold" /></div>
                  <h1 className="text-3xl font-extrabold text-brand-navy mb-2 tracking-tight">Verify your email</h1>
                  <p className="text-brand-slate font-medium">Sent to <strong>{formData.email}</strong></p>
                </div>
                <Card hover={false} className="border-slate-200 max-w-sm mx-auto">
                  <form onSubmit={handleVerify} className="space-y-6">
                    <input type="text" maxLength="6" className="w-full text-center text-4xl font-black tracking-[1rem] py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-brand-gold outline-none" value={otp} onChange={e => setOtp(e.target.value)} required />
                    <Button type="submit" className="w-full py-4" disabled={loading}>{loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Verify Account'}</Button>
                  </form>
                </Card>
              </motion.div>
            ) : (
              <motion.div key="step3" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
                <div className="mb-10">
                  <div className="w-20 h-20 bg-brand-emerald/10 rounded-full flex items-center justify-center mx-auto mb-6"><CheckCircle2 className="w-10 h-10 text-brand-emerald" /></div>
                  <h1 className="text-3xl font-extrabold text-brand-navy mb-4 tracking-tight">Application Submitted</h1>
                  <p className="text-brand-slate font-medium max-w-md mx-auto">
                    Your account is now <strong>Pending Approval</strong>. Our administrators will review your credentials and notify you once access is granted.
                  </p>
                </div>
                <Link href="/login"><Button variant="outline">Back to Login</Button></Link>
              </motion.div>
            )}
          </AnimatePresence>
          <p className="mt-8 text-center text-sm font-semibold text-brand-slate">Already have an account? <Link href="/login" className="text-brand-gold hover:text-brand-navy transition-colors ml-1">Sign in</Link></p>
        </div>
      </div>
    </div>
  );
}

function cn(...inputs) { return inputs.filter(Boolean).join(' '); }
