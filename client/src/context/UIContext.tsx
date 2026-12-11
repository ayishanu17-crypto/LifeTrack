import { createContext, useCallback, useContext, useState, ReactNode } from 'react';

export type AddKind = 'opportunity' | 'learning' | 'goal' | 'plan';
interface UI {
  quickAdd: { open: boolean; kind: AddKind };
  openQuickAdd: (kind?: AddKind) => void;
  closeQuickAdd: () => void;
  palette: boolean;
  setPalette: (v: boolean) => void;
}
const Ctx = createContext<UI>(null as never);
export const useUI = () => useContext(Ctx);

export function UIProvider({ children }: { children: ReactNode }) {
  const [quickAdd, setQuickAdd] = useState<{ open: boolean; kind: AddKind }>({ open: false, kind: 'opportunity' });
  const [palette, setPalette] = useState(false);
  const openQuickAdd = useCallback((kind: AddKind = 'opportunity') => setQuickAdd({ open: true, kind }), []);
  const closeQuickAdd = useCallback(() => setQuickAdd((q) => ({ ...q, open: false })), []);
  return <Ctx.Provider value={{ quickAdd, openQuickAdd, closeQuickAdd, palette, setPalette }}>{children}</Ctx.Provider>;
}
