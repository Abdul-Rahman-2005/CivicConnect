'use client';

import { useAuth } from '../context/AuthContext';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push(`/login?redirect=${pathname}`);
        return;
      }

      // Check for allowed roles
      if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
        router.push('/unauthorized');
        return;
      }

      // Check for approval status for authorities
      if (
        (user.role === 'municipality' || user.role === 'higher_authority') && 
        user.approvalStatus !== 'approved'
      ) {
        router.push('/pending-approval');
        return;
      }
    }
  }, [user, loading, router, pathname, allowedRoles]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-white">
        <Loader2 className="w-10 h-10 animate-spin text-brand-gold" />
      </div>
    );
  }

  if (!user) return null;

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) return null;

  if (
    (user.role === 'municipality' || user.role === 'higher_authority') && 
    user.approvalStatus !== 'approved'
  ) return null;

  return children;
};

export default ProtectedRoute;
