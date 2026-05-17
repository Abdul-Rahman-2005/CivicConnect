'use client';

import { cn } from '../../utils/cn';

const Badge = ({ children, variant = 'default', className }) => {
  const variants = {
    default: 'bg-slate-100 text-slate-700',
    pending: 'bg-brand-orange/10 text-brand-orange border border-brand-orange/20',
    'in-progress': 'bg-brand-teal/10 text-brand-teal border border-brand-teal/20',
    resolved: 'bg-brand-emerald/10 text-brand-emerald border border-brand-emerald/20',
    escalated: 'bg-brand-red/10 text-brand-red border border-brand-red/20',
  };

  return (
    <span className={cn(
      'px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider',
      variants[variant],
      className
    )}>
      {children}
    </span>
  );
};

export default Badge;
