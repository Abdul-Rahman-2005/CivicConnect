'use client';

import Navbar from './Navbar';
import Sidebar from './Sidebar';

export default function DashboardLayout({ role, children }) {
  return (
    <div className="min-h-screen bg-brand-white flex flex-col">
      {/* Renders desktop Navbar & MobileTopbar inside */}
      <Navbar />
      
      <div className="flex flex-1 relative overflow-x-hidden">
        {/* Renders sticky Sidebar on desktop & slide-in drawer on mobile */}
        <Sidebar role={role} />
        
        {/* Page Content area */}
        {children}
      </div>
    </div>
  );
}
