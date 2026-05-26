'use client';

import { useAuth } from '@/context/AuthContext';
import { useSidebar } from '@/context/SidebarContext';
import { Shield, User, LogOut, Menu } from 'lucide-react';
import NotificationBell from '@/components/NotificationBell';
import Link from 'next/link';

export default function MobileTopbar() {
  const { user, logout } = useAuth();
  const { toggle } = useSidebar();

  return (
    <nav className="glass-nav px-4 py-3 flex lg:hidden items-center justify-between border-b border-slate-100 h-[60px] sticky top-0 z-40 pt-[calc(0.75rem+env(safe-area-inset-top))]">
      <div className="flex items-center gap-3">
        {/* Hamburger Menu Button */}
        <button
          onClick={toggle}
          className="p-2 hover:bg-slate-50 rounded-lg text-brand-navy active:scale-95 transition-all"
          aria-label="Open sidebar menu"
        >
          <Menu className="w-6 h-6" />
        </button>

        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-brand-navy rounded-lg flex items-center justify-center">
            <Shield className="text-brand-gold w-5 h-5" />
          </div>
          <span className="text-lg font-extrabold tracking-tight text-brand-navy">
            Civic<span className="text-brand-gold">Connect</span>
          </span>
        </Link>
      </div>

      <div className="flex items-center gap-3">
        <NotificationBell />
        
        <div className="h-6 w-px bg-slate-200 mx-1" />

        <div className="flex items-center gap-2">
          <Link href="/profile" className="flex items-center gap-2 hover:opacity-80 transition-opacity" aria-label="View Profile">
            <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center border border-white shadow-sm overflow-hidden">
              {user?.avatar ? (
                <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <User className="w-4 h-4 text-brand-slate" />
              )}
            </div>
          </Link>
          <button 
            onClick={logout}
            className="p-1.5 text-brand-slate hover:text-brand-red active:scale-95 transition-all"
            title="Logout"
            aria-label="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>
    </nav>
  );
}
