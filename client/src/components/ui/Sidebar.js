'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  PlusCircle, 
  History, 
  Map as MapIcon, 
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
} from 'lucide-react';
import { cn } from '../../utils/cn';

const Sidebar = ({ role }) => {
  const pathname = usePathname();

  const menuItems = {
    citizen: [
      { name: 'Dashboard', icon: <LayoutDashboard />, href: '/citizen/dashboard' },
      { name: 'Report Issue', icon: <PlusCircle />, href: '/citizen/dashboard?report=true' },
      { name: 'My History', icon: <History />, href: '/citizen/dashboard/history' },
      { name: 'Map View', icon: <MapIcon />, href: '/citizen/dashboard/map' },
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
    <aside className="w-64 bg-white border-r border-slate-100 hidden lg:flex flex-col h-[calc(100vh-65px)] sticky top-[65px]">
      <div className="flex-1 py-8 px-4 space-y-2 overflow-y-auto">
        {currentMenu.map((item) => (
          <Link 
            key={item.name} 
            href={item.href}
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

      <div className="p-4 border-t border-slate-100">
        <Link 
          href="/support"
          className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-brand-slate hover:bg-slate-50 transition-all"
        >
          <HelpCircle className="w-5 h-5" />
          Support Center
        </Link>
      </div>
    </aside>
  );
};

export default Sidebar;
