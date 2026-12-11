import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
  setPersistence,
  browserLocalPersistence,
} from 'firebase/auth';
import { auth, isDemo } from '../lib/firebase';
import { api } from '../lib/api';

export interface AppUser {
  uid: string;
  email: string;
  name: string;
}

interface AuthCtx {
  user: AppUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthCtx>(null as never);
export const useAuth = () => useContext(Ctx);

const DEMO_KEY = 'lifetrack:demo:user';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isDemo || !auth) {
      try {
        const raw = localStorage.getItem(DEMO_KEY);
        if (raw) setUser(JSON.parse(raw));
      } catch {}
      setLoading(false);
      return;
    }
    setPersistence(auth, browserLocalPersistence).catch(() => undefined);
    return onAuthStateChanged(auth, (u) => {
      setUser(u ? { uid: u.uid, email: u.email || '', name: u.displayName || u.email?.split('@')[0] || 'there' } : null);
      if (u) api.me();
      setLoading(false);
    });
  }, []);

  const demoLogin = (name: string, email: string) => {
    const u = { uid: 'demo', email, name };
    localStorage.setItem(DEMO_KEY, JSON.stringify(u));
    setUser(u);
  };

  const login = useCallback(async (email: string, password: string) => {
    if (isDemo || !auth) return demoLogin(email.split('@')[0] || 'Demo', email);
    await signInWithEmailAndPassword(auth, email, password);
  }, []);

  const signup = useCallback(async (name: string, email: string, password: string) => {
    if (isDemo || !auth) return demoLogin(name || email.split('@')[0], email);
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    setUser({ uid: cred.user.uid, email, name });
  }, []);

  const logout = useCallback(async () => {
    if (isDemo || !auth) {
      localStorage.removeItem(DEMO_KEY);
      setUser(null);
      return;
    }
    await signOut(auth);
  }, []);

  const value = useMemo(() => ({ user, loading, login, signup, logout }), [user, loading, login, signup, logout]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
