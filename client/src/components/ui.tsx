import { ReactNode, useEffect } from 'react';
import { Check, Inbox, X } from 'lucide-react';
import { cn } from '../lib/utils';

/* ------------------------------- Checkbox ---------------------------------- */
export function Checkbox({ checked, onChange, size = 20, label }: { checked: boolean; onChange: () => void; size?: number; label?: string }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label || 'Toggle'}
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      style={{ width: size, height: size }}
      className={cn(
        'relative flex shrink-0 items-center justify-center rounded-md border-[1.5px] transition-all duration-200 active:scale-90',
        checked ? 'border-accent bg-accent text-white' : 'border-muted/50 bg-card hover:border-accent'
      )}
    >
      {checked && <Check key="c" size={size - 7} strokeWidth={3.5} className="animate-pop" />}
      {checked && <span key="ring" className="pointer-events-none absolute inset-0 animate-ping rounded-md bg-accent/30" style={{ animationIterationCount: 1, animationDuration: '500ms' }} />}
    </button>
  );
}

/** A checkbox + label row with the animated strike-through. */
export function CheckRow({ done, title, onToggle, right, onRemove }: { done: boolean; title: string; onToggle: () => void; right?: ReactNode; onRemove?: () => void }) {
  return (
    <div className="group flex items-center gap-3 rounded-lg px-1.5 py-1.5 transition hover:bg-ink/[0.03]">
      <Checkbox checked={done} onChange={onToggle} label={title} />
      <span className={cn('strike min-w-0 flex-1 truncate text-sm', done && 'done')}>{title}</span>
      {right}
      {onRemove && (
        <button onClick={onRemove} className="rounded p-1 text-muted opacity-0 transition hover:bg-ink/5 hover:text-rose-500 group-hover:opacity-100" aria-label="Remove item">
          <X size={14} />
        </button>
      )}
    </div>
  );
}

/* ------------------------------- ProgressBar ------------------------------- */
export function ProgressBar({ value, className, tone = 'accent' }: { value: number; className?: string; tone?: 'accent' | 'green' }) {
  return (
    <div className={cn('h-1.5 w-full overflow-hidden rounded-full bg-ink/[0.07]', className)} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn('h-full rounded-full transition-all duration-500 ease-out', tone === 'green' || value === 100 ? 'bg-emerald-500' : 'bg-accent')} style={{ width: `${value}%` }} />
    </div>
  );
}

/* --------------------------------- Modal ----------------------------------- */
function useEsc(onClose: () => void) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
}

export function Modal({ open, onClose, title, children, width = 'max-w-lg', footer }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; width?: string; footer?: ReactNode }) {
  useEsc(open ? onClose : () => {});
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 pt-[10vh] backdrop-blur-[2px] animate-fadeIn" onMouseDown={onClose}>
      <div className={cn('card w-full animate-fadeIn shadow-pop', width)} onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal>
        {title && (
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <h2 className="text-base font-bold">{title}</h2>
            <button onClick={onClose} className="btn-ghost !p-1.5" aria-label="Close">
              <X size={16} />
            </button>
          </div>
        )}
        <div className="p-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-3.5">{footer}</div>}
      </div>
    </div>
  );
}

/* --------------------------------- Drawer ---------------------------------- */
export function Drawer({ open, onClose, title, children, footer, width = 'max-w-xl' }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; footer?: ReactNode; width?: string }) {
  useEsc(open ? onClose : () => {});
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[2px] animate-fadeIn" onMouseDown={onClose}>
      <aside className={cn('flex h-full w-full animate-slideIn flex-col border-l border-line bg-card shadow-pop', width)} onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal>
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="truncate text-lg font-bold">{title}</h2>
          <button onClick={onClose} className="btn-ghost !p-1.5" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex items-center justify-between gap-2 border-t border-line px-6 py-3.5">{footer}</div>}
      </aside>
    </div>
  );
}

/* ------------------------------- EmptyState -------------------------------- */
export function EmptyState({ icon: Icon = Inbox, title, hint, action }: { icon?: typeof Inbox; title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line px-6 py-14 text-center animate-fadeIn">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-soft text-accent">
        <Icon size={22} />
      </div>
      <h3 className="text-sm font-bold">{title}</h3>
      {hint && <p className="mt-1 max-w-xs text-sm text-muted">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* -------------------------------- Skeletons -------------------------------- */
export const Skeleton = ({ className }: { className?: string }) => <div className={cn('skeleton', className)} />;

export function PageSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-9 w-72" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28 !rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-80 !rounded-2xl lg:col-span-2" />
        <Skeleton className="h-80 !rounded-2xl" />
      </div>
    </div>
  );
}

/* ------------------------------- Form helpers ------------------------------ */
export function Field({ label, error, children, className }: { label: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className="label">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs font-medium text-rose-500">{error}</p>}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-2">{actions}</div>
    </div>
  );
}
