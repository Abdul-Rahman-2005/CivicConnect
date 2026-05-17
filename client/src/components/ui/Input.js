'use client';

import { cn } from '../../utils/cn';

const Input = ({ label, error, className, ...props }) => {
  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label className="text-sm font-semibold text-brand-slate/80 ml-1">
          {label}
        </label>
      )}
      <input
        className={cn(
          'input-premium',
          error && 'border-brand-red focus:ring-brand-red/20 focus:border-brand-red',
          className
        )}
        {...props}
      />
      {error && (
        <p className="text-xs text-brand-red mt-1 ml-1 font-medium">
          {error}
        </p>
      )}
    </div>
  );
};

export default Input;
