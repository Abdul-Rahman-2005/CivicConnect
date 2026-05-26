'use client';

import { useAuth } from '@/context/AuthContext';
import { Shield, User, LogOut } from 'lucide-react';
import NotificationBell from '@/components/NotificationBell';
import Link from 'next/link';
import MobileTopbar from './MobileTopbar';

const Navbar = () => {
  const { user, logout } = useAuth();

  return (
    <>
      {/* Desktop Navbar */}
      <nav className="glass-nav px-6 py-3 hidden lg:flex items-center justify-between border-b border-slate-100 h-[65px] sticky top-0 z-50">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-brand-navy rounded-lg flex items-center justify-center">
            <Shield className="text-brand-gold w-5 h-5" />
          </div>
          <span className="text-xl font-extrabold tracking-tight text-brand-navy">
            Civic<span className="text-brand-gold">Connect</span>
          </span>
        </Link>

        <div className="flex items-center gap-4">
          <NotificationBell />
          
          <div className="h-8 w-px bg-slate-200 mx-2" />
          
          <div className="flex items-center gap-3">
            <Link href="/profile" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-brand-navy leading-none">{user?.name}</p>
                <p className="text-[10px] font-bold text-brand-gold uppercase tracking-widest mt-1">{user?.role?.replace('_', ' ')}</p>
              </div>
              <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center border-2 border-white shadow-sm overflow-hidden">
                {user?.avatar ? (
                  <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-5 h-5 text-brand-slate" />
                )}
              </div>
            </Link>
            <button 
              onClick={logout}
              className="p-2 text-brand-slate hover:text-brand-red transition-colors"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Top Navbar */}
      <MobileTopbar />
    </>
  );
};

export default Navbar;
