'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { cn } from '@/utils/cn';
import { ChevronDown } from 'lucide-react';

/**
 * Combobox-style select: same shell as `Input` (label + input-premium), searchable options list.
 * Does not change global form styling — uses existing `input-premium` utility.
 */
export default function SearchableSelect({
  label,
  error,
  placeholder,
  value,
  options,
  onChange,
  disabled,
  className,
  id: idProp,
}) {
  const reactId = useId();
  const id = idProp || reactId;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef(null);

  const safeOptions = useMemo(() => {
    if (!options || !Array.isArray(options)) return [];
    return options
      .map((opt) => {
        if (opt === null || opt === undefined) return '';
        if (typeof opt === 'object') {
          return opt.name || opt.label || JSON.stringify(opt);
        }
        return String(opt);
      })
      .filter((opt) => opt.trim() !== '');
  }, [options]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return safeOptions;
    return safeOptions.filter((o) => o.toLowerCase().includes(q));
  }, [safeOptions, query]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const openList = useCallback(() => {
    if (disabled) return;
    setQuery(value || '');
    setOpen(true);
  }, [disabled, value]);

  const pick = useCallback(
    (opt) => {
      onChange(opt);
      setOpen(false);
      setQuery('');
    },
    [onChange]
  );

  return (
    <div className={cn('w-full space-y-1.5', className)} ref={rootRef}>
      {label ? (
        <label htmlFor={id} className="text-sm font-semibold text-brand-slate/80 ml-1">
          {label}
        </label>
      ) : null}
      <div className="relative">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-controls={`${id}-listbox`}
          disabled={disabled}
          placeholder={placeholder}
          readOnly={disabled}
          value={open ? query : value}
          onChange={(e) => {
            if (!open) return;
            setQuery(e.target.value);
          }}
          onFocus={() => {
            if (disabled) return;
            openList();
          }}
          onClick={() => {
            if (disabled) return;
            if (!open) openList();
          }}
          className={cn(
            'input-premium w-full pr-10',
            error && 'border-brand-red focus:ring-brand-red/20 focus:border-brand-red',
            disabled && 'opacity-50 cursor-not-allowed'
          )}
        />
        <ChevronDown
          className={cn(
            'pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-slate/50',
            disabled && 'opacity-40'
          )}
          aria-hidden
        />
        {open && !disabled && (
          <ul
            id={`${id}-listbox`}
            role="listbox"
            className="absolute z-50 mt-1 max-h-52 w-full overflow-auto rounded-xl border border-slate-200 bg-white py-1 shadow-elevated"
          >
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-sm font-medium text-brand-slate/60">No matches</li>
            ) : (
              filtered.map((opt) => (
                <li key={opt}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={opt === value}
                    className={cn(
                      'w-full px-3 py-2 text-left text-sm font-medium text-brand-navy hover:bg-slate-50',
                      opt === value && 'bg-slate-50'
                    )}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pick(opt)}
                  >
                    {opt}
                  </button>
                </li>
              ))
            )}
          </ul>
        )}
      </div>
      {error ? (
        <p className="text-xs text-brand-red mt-1 ml-1 font-medium">{error}</p>
      ) : null}
    </div>
  );
}
