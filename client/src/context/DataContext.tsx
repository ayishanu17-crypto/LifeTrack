import { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { api } from '../lib/api';
import { buildDemoData } from '../lib/demoData';
import { COLLECTION_NAMES, type CollectionName, type Collections } from '../lib/types';
import { uid } from '../lib/utils';
import { useToast } from './ToastContext';

type State = { [K in CollectionName]: Collections[K][] };
const empty: State = { opportunities: [], learning: [], plans: [], goals: [], reminders: [] };

interface DataCtx extends State {
  loading: boolean;
  add: <K extends CollectionName>(name: K, item: Omit<Collections[K], '_id'>) => Promise<Collections[K] | undefined>;
  update: <K extends CollectionName>(name: K, id: string, patch: Partial<Collections[K]>) => Promise<void>;
  remove: (name: CollectionName, id: string) => Promise<void>;
  loadDemo: () => Promise<void>;
}

const Ctx = createContext<DataCtx>(null as never);
export const useData = () => useContext(Ctx);

/** Single source of truth. Mutations are optimistic: the UI (checkbox ticks, drag-drop) updates instantly,
 *  then reconciles with the server and rolls back with a toast on failure. */
export function DataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(empty);
  const [loading, setLoading] = useState(true);
  const toast = useToast();
  const ref = useRef(state);
  ref.current = state;

  useEffect(() => {
    let alive = true;
    Promise.all(COLLECTION_NAMES.map((n) => api.list(n)))
      .then((res) => {
        if (!alive) return;
        const next = { ...empty } as any;
        COLLECTION_NAMES.forEach((n, i) => (next[n] = res[i]));
        setState(next);
      })
      .catch(() => toast('Could not load your data. Is the API running?', 'error'))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const add: DataCtx['add'] = useCallback(
    async (name, item) => {
      const tempId = `tmp-${uid()}`;
      const optimistic = { ...item, _id: tempId } as Collections[typeof name];
      setState((s) => ({ ...s, [name]: [optimistic, ...s[name]] }));
      try {
        const saved = await api.create(name, item);
        setState((s) => ({ ...s, [name]: s[name].map((r: any) => (r._id === tempId ? saved : r)) }));
        return saved;
      } catch {
        setState((s) => ({ ...s, [name]: s[name].filter((r: any) => r._id !== tempId) }));
        toast('Could not save. Please try again.', 'error');
      }
    },
    [toast]
  );

  const update: DataCtx['update'] = useCallback(
    async (name, id, patch) => {
      const prev = ref.current[name].find((r: any) => r._id === id);
      setState((s) => ({ ...s, [name]: s[name].map((r: any) => (r._id === id ? { ...r, ...patch } : r)) }));
      try {
        await api.update(name, id, patch);
      } catch {
        if (prev) setState((s) => ({ ...s, [name]: s[name].map((r: any) => (r._id === id ? prev : r)) }));
        toast('Update failed — change was reverted.', 'error');
      }
    },
    [toast]
  );

  const remove: DataCtx['remove'] = useCallback(
    async (name, id) => {
      const prev = ref.current[name];
      setState((s) => ({ ...s, [name]: s[name].filter((r: any) => r._id !== id) }));
      try {
        await api.remove(name, id);
      } catch {
        setState((s) => ({ ...s, [name]: prev }));
        toast('Delete failed — item restored.', 'error');
      }
    },
    [toast]
  );

  const loadDemo = useCallback(async () => {
    const data = buildDemoData();
    for (const n of COLLECTION_NAMES) {
      for (const row of data[n] as any[]) await add(n, row);
    }
    toast('Demo data loaded');
  }, [add, toast]);

  return <Ctx.Provider value={{ ...state, loading, add, update, remove, loadDemo }}>{children}</Ctx.Provider>;
}
