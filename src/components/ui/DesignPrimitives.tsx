import { AnimatePresence, motion } from 'framer-motion';
import { Search, X, type LucideIcon } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { STUDIO_EASE } from './MotionPrimitives';

/* ============================================================
 * StatusBadge — Semantic status text with subtle surface wash
 * Always pairs color with explicit readable label.
 * ============================================================ */
export type StatusTone = 'neutral' | 'brand' | 'success' | 'lime' | 'teal' | 'muted';

const STATUS_CLASSES: Record<StatusTone, string> = {
  neutral: 'text-[#F6F5F2] bg-[#22252B] border-[#F6F5F2]/12',
  brand: 'text-[#FF858F] bg-[#F04452]/12 border-[#F04452]/28',
  success: 'text-[#48C78E] bg-[#48C78E]/12 border-[#48C78E]/28',
  lime: 'text-[#D6FF69] bg-[#D6FF69]/10 border-[#D6FF69]/28',
  teal: 'text-[#48CBB4] bg-[#48CBB4]/12 border-[#48CBB4]/28',
  muted: 'text-[#A5A8B0] bg-[#191B20] border-[#F6F5F2]/8',
};

export function StatusBadge({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: ReactNode;
  tone?: StatusTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium leading-snug whitespace-nowrap shrink-0 ${STATUS_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/* ============================================================
 * FilterChip — Interactive filter control button
 * ============================================================ */
export function FilterChip({
  label,
  active,
  onClick,
  count,
  tone = 'brand',
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  count?: number;
  tone?: 'brand' | 'lime' | 'teal';
}) {
  const activeStyle =
    tone === 'lime'
      ? 'bg-[#D6FF69] text-[#101114] border-[#D6FF69]'
      : tone === 'teal'
        ? 'bg-[#48CBB4] text-[#101114] border-[#48CBB4]'
        : 'bg-[#F04452] text-[#F6F5F2] border-[#F04452]';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 min-h-[36px] cursor-pointer transition-colors duration-150 ${
        active
          ? activeStyle
          : 'bg-[#191B20] text-[#A5A8B0] border-[#F6F5F2]/8 hover:text-[#F6F5F2] hover:border-[#F6F5F2]/20 hover:bg-[#22252B]/70'
      }`}
    >
      <span>{label}</span>
      {typeof count === 'number' && (
        <span
          className={`font-tabular text-[11px] ${
            active ? 'opacity-80' : 'text-[#737781]'
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

/* ============================================================
 * SearchInput — Refined search input with clear button
 * ============================================================ */
export function SearchInput({
  value,
  onChange,
  placeholder = 'Search gigs, skills, or brands...',
  ariaLabel = 'Search gigs',
  className = '',
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <div className={`relative flex items-center ${className}`}>
      <Search
        className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#737781]"
        aria-hidden="true"
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="w-full h-11 pl-10 pr-10 rounded-xl bg-[#191B20] border border-[#F6F5F2]/10 text-sm text-[#F6F5F2] placeholder:text-[#737781] focus:border-[#F04452]/55 focus:bg-[#1D1F25] focus:outline-none transition-colors"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 h-7 w-7 rounded-lg inline-flex items-center justify-center text-[#A5A8B0] hover:text-[#F6F5F2] hover:bg-[#22252B] cursor-pointer transition-colors"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

/* ============================================================
 * Tabs — Accessible animated tab bar
 * ============================================================ */
export interface TabOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export function Tabs<T extends string>({
  options,
  value,
  onChange,
  layoutId = 'gigst-tabs',
  variant = 'underline',
}: {
  options: TabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId?: string;
  variant?: 'underline' | 'segmented';
}) {
  if (variant === 'segmented') {
    return (
      <div
        role="tablist"
        className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#141519] border border-[#F6F5F2]/8 overflow-x-auto no-scrollbar max-w-full"
      >
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(opt.value)}
              className={`relative px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active ? 'text-[#F6F5F2]' : 'text-[#A5A8B0] hover:text-[#F6F5F2]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId={layoutId}
                  transition={{ duration: 0.2, ease: STUDIO_EASE }}
                  className="absolute inset-0 rounded-lg bg-[#22252B] border border-[#F6F5F2]/10 -z-0"
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                <span>{opt.label}</span>
                {typeof opt.count === 'number' && (
                  <span className="font-tabular text-[11px] text-[#737781]">{opt.count}</span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      className="flex items-center gap-5 border-b border-[#F6F5F2]/8 overflow-x-auto no-scrollbar"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`relative pb-3 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              active ? 'text-[#F6F5F2]' : 'text-[#A5A8B0] hover:text-[#F6F5F2]'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <span>{opt.label}</span>
              {typeof opt.count === 'number' && (
                <span className="font-tabular text-xs text-[#737781]">{opt.count}</span>
              )}
            </span>
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ duration: 0.2, ease: STUDIO_EASE }}
                className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#F04452] rounded-full"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ============================================================
 * EmptyState — Honest, focused empty or zero-match state
 * ============================================================ */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className = '',
}: {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 px-6 py-10 text-center flex flex-col items-center justify-center ${className}`}
    >
      {Icon && (
        <div className="h-11 w-11 rounded-xl bg-[#22252B] border border-[#F6F5F2]/10 flex items-center justify-center text-[#A5A8B0] mb-3.5">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="font-display text-base font-semibold text-[#F6F5F2]">{title}</h3>
      <p className="mt-1.5 text-sm text-[#A5A8B0] max-w-md leading-relaxed">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ============================================================
 * Skeleton — Subtle loading placeholder
 * ============================================================ */
export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl bg-[#22252B]/80 ${className}`}
    />
  );
}

/* ============================================================
 * Tooltip — Accessible hover/focus label
 * ============================================================ */
export function Tooltip({
  content,
  children,
}: {
  content: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      aria-describedby={open ? id : undefined}
    >
      {children}
      <AnimatePresence>
        {open && (
          <motion.span
            id={id}
            role="tooltip"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 2 }}
            transition={{ duration: 0.14 }}
            className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 px-2.5 py-1.5 rounded-lg bg-[#22252B] border border-[#F6F5F2]/14 text-[11px] font-medium text-[#F6F5F2] whitespace-nowrap shadow-xl"
          >
            {content}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

/* ============================================================
 * Modal — Consistent accessible dialog surface
 * ============================================================ */
export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidthClass = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  maxWidthClass?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: STUDIO_EASE }}
            className={`relative z-10 w-full ${maxWidthClass} rounded-2xl bg-[#191B20] border border-[#F6F5F2]/12 shadow-2xl overflow-hidden`}
          >
            {title && (
              <div className="flex items-center justify-between px-6 py-4 border-b border-[#F6F5F2]/8">
                <h2 className="font-display text-lg font-semibold text-[#F6F5F2]">{title}</h2>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close dialog"
                  className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-[#A5A8B0] hover:text-[#F6F5F2] hover:bg-[#22252B] cursor-pointer transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            <div className="p-6">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/* ============================================================
 * Dropdown — Controlled popover menu wrapper
 * ============================================================ */
export function Dropdown({
  trigger,
  children,
  align = 'right',
  widthClass = 'w-64',
}: {
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode;
  children: (props: { close: () => void }) => ReactNode;
  align?: 'left' | 'right';
  widthClass?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      {trigger({ open, toggle: () => setOpen((prev) => !prev) })}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: STUDIO_EASE }}
            className={`absolute ${align === 'right' ? 'right-0' : 'left-0'} mt-2 ${widthClass} rounded-2xl bg-[#191B20] border border-[#F6F5F2]/12 shadow-2xl overflow-hidden z-40`}
          >
            {children({ close: () => setOpen(false) })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
