import { createContext, useCallback, useContext, useState, ReactNode } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { uid } from '../lib/utils';

type Kind = 'success' | 'error' | 'info';
interface T {
  id: string;
  kind: Kind;
  message: string;
}
const Ctx = createContext<(message: string, kind?: Kind) => void>(() => {});
export const useToast = () => useContext(Ctx);

const icons = { success: CheckCircle2, error: AlertCircle, info: Info };
const tint = { success: 'text-emerald-500', error: 'text-rose-500', info: 'text-accent' };

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<T[]>([]);
  const dismiss = (id: string) => setToasts((t) => t.filter((x) => x.id !== id));

  const push = useCallback((message: string, kind: Kind = 'success') => {
    const id = uid();
    setToasts((t) => [...t.slice(-3), { id, kind, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-5 left-1/2 z-[100] flex -translate-x-1/2 flex-col items-center gap-2 px-4">
        {toasts.map((t) => {
          const Icon = icons[t.kind];
          return (
            <div key={t.id} className="pointer-events-auto flex max-w-md animate-toast items-center gap-2.5 rounded-xl border border-line bg-card py-2.5 pl-3 pr-2 text-sm font-medium shadow-pop">
              <Icon size={16} className={tint[t.kind]} />
              <span>{t.message}</span>
              <button onClick={() => dismiss(t.id)} className="rounded p-1 text-muted hover:bg-ink/5" aria-label="Dismiss">
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}
