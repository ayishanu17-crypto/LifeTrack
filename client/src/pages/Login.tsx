import { useState } from 'react';
import { CheckCheck, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isDemo } from '../lib/firebase';
import { Field } from '../components/ui';

const friendly = (code: string) =>
  ({
    'auth/invalid-credential': 'Incorrect email or password.',
    'auth/email-already-in-use': 'An account with this email already exists.',
    'auth/weak-password': 'Password should be at least 6 characters.',
    'auth/invalid-email': 'That email address looks invalid.',
    'auth/too-many-requests': 'Too many attempts. Try again in a moment.',
  } as Record<string, string>)[code] || 'Something went wrong. Please try again.';

export default function Login() {
  const { login, signup } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState(isDemo ? 'demo@lifetrack.app' : '');
  const [password, setPassword] = useState(isDemo ? 'demo1234' : '');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (mode === 'signup' && !name.trim()) return setErr('Please enter your name.');
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Enter a valid email address.');
    if (password.length < 6) return setErr('Password must be at least 6 characters.');
    setBusy(true);
    try {
      if (mode === 'login') await login(email, password);
      else await signup(name.trim(), email, password);
    } catch (e: any) {
      setErr(friendly(e?.code || ''));
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-full lg:grid-cols-2">
      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm animate-fadeIn space-y-4">
          <div className="mb-8 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-white shadow-card"><CheckCheck size={20} strokeWidth={3} /></div>
            <span className="text-xl font-extrabold tracking-tight">LifeTrack</span>
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
            <p className="mt-1 text-sm text-muted">{mode === 'login' ? 'Pick up right where you left off.' : 'Start tracking what matters.'}</p>
          </div>
          {isDemo && <p className="rounded-lg bg-soft px-3 py-2 text-xs font-medium text-accent">Demo mode — Firebase isn't configured, so any email & password works. Data stays in this browser.</p>}
          {mode === 'signup' && (
            <Field label="Name"><input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></Field>
          )}
          <Field label="Email"><input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
          <Field label="Password"><input type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></Field>
          {err && <p className="text-sm font-medium text-rose-500" role="alert">{err}</p>}
          <button className="btn-primary w-full !py-2.5" disabled={busy}>
            {busy && <Loader2 size={16} className="animate-spin" />} {mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
          <p className="text-center text-sm text-muted">
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button type="button" className="font-semibold text-accent hover:underline" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setErr(''); }}>
              {mode === 'login' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </form>
      </div>
      <div className="relative hidden items-center justify-center overflow-hidden bg-accent p-12 text-white lg:flex">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-black/10 blur-3xl" />
        <div className="relative max-w-md">
          <p className="text-3xl font-extrabold leading-tight tracking-tight">What have I done, what am I pursuing, what am I learning — and what's next?</p>
          <p className="mt-4 text-white/75">One calm command center for opportunities, learning, goals and everything you plan to do.</p>
          <ul className="mt-8 space-y-3 text-sm font-medium">
            {['Kanban pipeline for every application', 'Checklists that move your progress for you', 'A calendar and analytics that tell the story'].map((t) => (
              <li key={t} className="flex items-center gap-3"><span className="flex h-5 w-5 items-center justify-center rounded-md bg-white/20"><CheckCheck size={13} strokeWidth={3} /></span>{t}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
