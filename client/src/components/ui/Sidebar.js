'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  PlusCircle, 
  History, 
  Map as MapIcon, 
  MapPin,
  Settings, 
  HelpCircle,
  ShieldAlert,
  Users,
  BarChart3,
  Trophy,
  Shield,
  Search,
  TrendingUp,
  Bell,
  Brain,
  X,
} from 'lucide-react';
import { cn } from '@/utils/cn';
import { useSidebar } from '@/context/SidebarContext';

const Sidebar = ({ role }) => {
  const pathname = usePathname();
  const { isOpen, setIsOpen } = useSidebar();

  const menuItems = {
    citizen: [
      { name: 'Dashboard', icon: <LayoutDashboard />, href: '/citizen/dashboard' },
      { name: 'Report Issue', icon: <PlusCircle />, href: '/citizen/dashboard?report=true' },
      { name: 'My History', icon: <History />, href: '/citizen/dashboard/history' },
      { name: 'Map View', icon: <MapIcon />, href: '/citizen/dashboard/map' },
      { name: 'My Locality', icon: <MapPin />, href: '/citizen/dashboard/locality' },
      { name: 'Notifications', icon: <Bell />, href: '/citizen/dashboard/notifications' },
    ],
    municipality: [
      { name: 'Task Queue', icon: <LayoutDashboard />, href: '/municipality/dashboard' },
      { name: 'Performance', icon: <BarChart3 />, href: '/municipality/dashboard/stats' },
      { name: 'Jurisdiction', icon: <MapIcon />, href: '/municipality/dashboard/map' },
      { name: 'Issue Search', icon: <Search />, href: '/municipality/dashboard/search' },
    ],
    higher_authority: [
      { name: 'Approvals', icon: <ShieldAlert />, href: '/higher-authority/dashboard' },
      { name: 'Escalated', icon: <ShieldAlert />, href: '/higher-authority/dashboard/escalated' },
      { name: 'Intelligence', icon: <Brain />, href: '/higher-authority/dashboard/intelligence' },
      { name: 'Regional Map', icon: <MapIcon />, href: '/higher-authority/dashboard/map' },
      { name: 'Performance', icon: <Trophy />, href: '/higher-authority/dashboard/performance' },
      { name: 'Issue Search', icon: <Search />, href: '/higher-authority/dashboard/search' },
    ],
    admin: [
      { name: 'Global Command', icon: <LayoutDashboard />, href: '/admin/dashboard' },
      { name: 'Intelligence', icon: <Brain />, href: '/admin/dashboard/intelligence' },
      { name: 'Analytics', icon: <TrendingUp />, href: '/admin/dashboard/analytics' },
      { name: 'Performance', icon: <Trophy />, href: '/admin/dashboard/performance' },
      { name: 'Audit Logs', icon: <Shield />, href: '/admin/dashboard/audit' },
      { name: 'Issue Search', icon: <Search />, href: '/admin/dashboard/search' },
      { name: 'Authorities', icon: <Users />, href: '/admin/dashboard/authorities' },
      { name: 'Locations', icon: <MapIcon />, href: '/admin/dashboard/locations' },
      { name: 'Settings', icon: <Settings />, href: '/admin/dashboard/settings' },
    ],
  };

  const currentMenu = menuItems[role] || [];

  const isActive = (href) => {
    const base = href.split('?')[0];
    if (pathname === base) return true;
    if (pathname.startsWith(`${base}/`)) {
      const parts = base.split('/').filter(Boolean);
      return !(parts.length === 2 && parts[1] === 'dashboard');
    }
    return false;
  };

  return (
    <>
      {/* Dark Backdrop Overlay (mobile only) */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-brand-navy/60 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300 ease-in-out"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Drawer / Container */}
      <aside 
        className={cn(
          "bg-white border-r border-slate-100 flex flex-col transition-transform duration-300 ease-in-out shrink-0",
          // Desktop behavior
          "lg:w-64 lg:h-[calc(100vh-65px)] lg:sticky lg:top-[65px] lg:flex lg:translate-x-0 lg:z-auto lg:shadow-none",
          // Mobile/PWA drawer behavior
          "fixed inset-y-0 left-0 z-50 w-72 h-full shadow-2xl",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Mobile Header (visible only on mobile drawer) */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 lg:hidden pt-[calc(1rem+env(safe-area-inset-top))]">
          <Link href="/" className="flex items-center gap-2" onClick={() => setIsOpen(false)}>
            <div className="w-8 h-8 bg-brand-navy rounded-lg flex items-center justify-center">
              <Shield className="text-brand-gold w-5 h-5" />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-brand-navy">
              Civic<span className="text-brand-gold">Connect</span>
            </span>
          </Link>
          <button 
            onClick={() => setIsOpen(false)}
            className="p-2 hover:bg-slate-50 rounded-lg text-brand-slate transition-colors"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sidebar Nav Links */}
        <div className="flex-1 py-8 px-4 space-y-2 overflow-y-auto">
          {currentMenu.map((item) => (
            <Link 
              key={item.name} 
              href={item.href}
              onClick={() => setIsOpen(false)} // close drawer on nav item click
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all duration-200",
                isActive(item.href)
                  ? "bg-brand-navy text-white shadow-lg shadow-brand-navy/10"
                  : "text-brand-slate hover:bg-slate-50 hover:text-brand-navy"
              )}
            >
              <span className={cn("w-5 h-5", isActive(item.href) ? "text-brand-gold" : "text-brand-slate")}>
                {item.icon}
              </span>
              {item.name}
            </Link>
          ))}
        </div>

        {/* Support Section */}
        <div className="p-4 border-t border-slate-100 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <Link 
            href="/support"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-brand-slate hover:bg-slate-50 transition-all"
          >
            <HelpCircle className="w-5 h-5" />
            Support Center
          </Link>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
