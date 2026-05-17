'use client';

import { Suspense, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Mail, Lock, ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Card from '@/components/ui/Card';

import { apiFetch } from '@/utils/api';

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginPageFallback />}>
      <LoginForm />
    </Suspense>
  );
}

function LoginPageFallback() {
  return (
    <motion.div className="min-h-screen bg-brand-white flex items-center justify-center">
      <Loader2 className="w-10 h-10 animate-spin text-brand-gold" />
    </motion.div>
  );
}

function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isAdminMode, setIsAdminMode] = useState(false);
  const { login } = useAuth();
  const searchParams = useSearchParams();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      
      const redirect = searchParams.get('redirect');
      await login(data, redirect);
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-white flex flex-col md:flex-row">
      {/* Left Side - Visual/Info */}
      <div className="hidden md:flex w-1/2 bg-brand-navy p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full -z-0 opacity-20">
          <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-brand-gold blur-[150px] rounded-full" />
        </div>
        
        <Link href="/" className="flex items-center gap-2 z-10">
          <Shield className="text-brand-gold w-8 h-8" />
          <span className="text-2xl font-black text-white tracking-tighter">CivicConnect</span>
        </Link>

        <div className="z-10">
          <h2 className="text-4xl font-extrabold text-white mb-6 leading-tight">
            The standard for<br />
            <span className="text-brand-gold">modern governance.</span>
          </h2>
          <p className="text-brand-white/60 text-lg max-w-md">
            Join the elite network of citizens and authorities building safer, cleaner, and more efficient cities.
          </p>
        </div>

        <div className="z-10 text-brand-white/40 text-sm font-medium">
          &copy; 2026 CivicConnect Global
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="w-full max-w-md"
        >
          <div className="mb-10 text-center md:text-left flex items-end justify-between">
            <div>
              <h1 className="text-3xl font-extrabold text-brand-navy mb-2 tracking-tight">
                {isAdminMode ? 'System Command' : 'Welcome back'}
              </h1>
              <p className="text-brand-slate font-medium">
                {isAdminMode ? 'Authorized administrative access only.' : 'Please enter your details to sign in.'}
              </p>
            </div>
            <button 
              onClick={() => setIsAdminMode(!isAdminMode)}
              className={cn(
                "p-3 rounded-xl border transition-all duration-300",
                isAdminMode ? "bg-brand-gold/10 border-brand-gold text-brand-gold" : "bg-slate-50 border-slate-100 text-brand-slate hover:border-slate-200"
              )}
              title={isAdminMode ? "Switch to User Login" : "Switch to Admin Login"}
            >
              <ShieldCheck className="w-5 h-5" />
            </button>
          </div>

          <Card hover={false} className={cn("transition-all duration-500", isAdminMode ? "border-brand-gold/30 shadow-xl shadow-brand-gold/5" : "border-slate-200")}>
            <AnimatePresence mode="wait">
              {error && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl text-brand-red text-sm font-bold flex items-center gap-2"
                >
                  <div className="w-1.5 h-1.5 bg-brand-red rounded-full animate-pulse" />
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleSubmit} className="space-y-6">
              <Input 
                label={isAdminMode ? "Admin Email" : "Email Address"}
                type="email" 
                placeholder={isAdminMode ? "admin@civicconnect.gov" : "name@example.com"}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                icon={<Mail className="w-4 h-4" />}
              />

              <div className="space-y-1.5">
                <div className="flex justify-between items-center px-1">
                  <label className="text-sm font-semibold text-brand-slate/80">Password</label>
                  {!isAdminMode && (
                    <Link href="/forgot-password" size="sm" className="text-xs font-bold text-brand-gold hover:text-brand-navy transition-colors">
                      Forgot Password?
                    </Link>
                  )}
                </div>
                <Input 
                  type="password" 
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  icon={<Lock className="w-4 h-4" />}
                />
              </div>

              <Button 
                type="submit" 
                variant={isAdminMode ? "gold" : "primary"}
                className="w-full" 
                disabled={loading}
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>{isAdminMode ? 'Authenticate' : 'Sign In'} <ArrowRight className="w-5 h-5 ml-2" /></>
                )}
              </Button>
            </form>
          </Card>

          {!isAdminMode && (
            <p className="mt-8 text-center text-sm font-semibold text-brand-slate">
              New to CivicConnect? <Link href="/signup" className="text-brand-gold hover:text-brand-navy transition-colors ml-1">Create an account</Link>
            </p>
          )}
        </motion.div>
      </div>
    </div>
  );
}

function cn(...inputs) { return inputs.filter(Boolean).join(' '); }
