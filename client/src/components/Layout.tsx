import { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BarChart3, Bell, CalendarDays, CheckCheck, ChevronsLeft, ChevronsRight, GraduationCap, LayoutDashboard, LogOut, Moon, Plus, Search, Sun, Target, Briefcase } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useUI } from '../context/UIContext';
import { useData } from '../context/DataContext';
import { buildActions } from '../lib/actions';
import { cn, relDue } from '../lib/utils';
import CommandPalette from './CommandPalette';
import QuickAdd from './QuickAdd';
import { isDemo } from '../lib/firebase';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/opportunities', label: 'Opportunities', icon: Briefcase },
  { to: '/learning', label: 'Learning', icon: GraduationCap },
  { to: '/plans', label: 'Plans & Goals', icon: Target },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
];

function Logo({ compact }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-accent text-white shadow-card">
        <CheckCheck size={18} strokeWidth={3} />
      </div>
      {!compact && <span className="text-[17px] font-extrabold tracking-tight">LifeTrack</span>}
    </div>
  );
}

export default function Layout() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('lifetrack:sidebar') === '1');
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const { openQuickAdd, setPalette, palette } = useUI();
  const data = useData();
  const loc = useLocation();
  const nav = useNavigate();
  const [menu, setMenu] = useState<'bell' | 'profile' | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => localStorage.setItem('lifetrack:sidebar', collapsed ? '1' : '0'), [collapsed]);
  useEffect(() => setMobileOpen(false), [loc.pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette(!palette);
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key === 'n' && !e.metaKey && !e.ctrlKey && !['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) openQuickAdd();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [palette, setPalette, openQuickAdd]);

  useEffect(() => {
    const h = (e: MouseEvent) => menuRef.current && !menuRef.current.contains(e.target as Node) && setMenu(null);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const alerts = useMemo(() => buildActions(data).filter((a) => a.days !== null && a.days <= 3).slice(0, 6), [data.opportunities, data.learning, data.goals, data.reminders]);
  const initials = (user?.name || '?').slice(0, 2).toUpperCase();

  const sidebar = (compact: boolean) => (
    <nav className="flex h-full flex-col gap-1 p-3">
      <div className={cn('mb-4 mt-1 flex items-center px-1.5', compact ? 'justify-center' : 'justify-between')}>
        <Logo compact={compact} />
      </div>
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          title={compact ? label : undefined}
          className={({ isActive }) =>
            cn('group flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-semibold transition', compact && 'justify-center', isActive ? 'bg-soft text-accent' : 'text-muted hover:bg-ink/5 hover:text-ink')
          }
        >
          <Icon size={18} />
          {!compact && label}
        </NavLink>
      ))}
      <div className="mt-auto space-y-1">
        <button onClick={() => openQuickAdd()} className={cn('btn-primary w-full', compact && '!px-0')} title="Quick add (N)">
          <Plus size={16} />
          {!compact && 'Quick add'}
        </button>
        <button onClick={() => setCollapsed((c) => !c)} className={cn('btn-ghost hidden w-full lg:flex', compact ? '!px-0' : 'justify-start')}>
          {compact ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
          {!compact && 'Collapse'}
        </button>
      </div>
    </nav>
  );

  return (
    <div className="flex h-full">
      <aside className={cn('hidden shrink-0 border-r border-line bg-card/60 transition-[width] duration-200 lg:block', collapsed ? 'w-[68px]' : 'w-60')}>{sidebar(collapsed)}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setMobileOpen(false)}>
          <aside className="h-full w-64 animate-slideIn bg-card" style={{ animationName: 'none' }} onClick={(e) => e.stopPropagation()}>
            {sidebar(false)}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line bg-bg/80 px-4 backdrop-blur lg:px-6">
          <button className="btn-ghost !p-2 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Menu">
            <Logo compact />
          </button>
          <button onClick={() => setPalette(true)} className="flex h-9 w-full max-w-md items-center gap-2 rounded-lg border border-line bg-card px-3 text-sm text-muted transition hover:border-accent/50">
            <Search size={15} />
            <span className="flex-1 text-left">Search everything…</span>
            <span className="kbd hidden sm:inline">Ctrl K</span>
          </button>
          <div className="ml-auto flex items-center gap-1" ref={menuRef}>
            {isDemo && <span className="chip mr-2 hidden bg-amber-500/10 text-amber-600 sm:inline-flex dark:text-amber-300">Demo mode</span>}
            <button onClick={() => openQuickAdd()} className="btn-primary !px-2.5 lg:hidden" aria-label="Quick add">
              <Plus size={16} />
            </button>
            <div className="relative">
              <button onClick={() => setMenu(menu === 'bell' ? null : 'bell')} className="btn-ghost relative !p-2" aria-label="Notifications">
                <Bell size={18} />
                {alerts.length > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-bg" />}
              </button>
              {menu === 'bell' && (
                <div className="card absolute right-0 top-11 z-30 w-80 animate-fadeIn p-2 shadow-pop">
                  <p className="px-2 py-1.5 text-xs font-bold uppercase tracking-wide text-muted">Needs attention</p>
                  {alerts.length === 0 && <p className="px-2 py-6 text-center text-sm text-muted">You're all caught up ✨</p>}
                  {alerts.map((a) => (
                    <button key={a.key} onClick={() => { setMenu(null); nav(a.kind === 'opportunity' ? '/opportunities' : a.kind === 'learning' ? '/learning' : a.kind === 'goal' ? '/plans' : '/'); }} className="flex w-full items-start gap-2 rounded-lg px-2 py-2 text-left transition hover:bg-ink/5">
                      <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', (a.days ?? 0) < 0 ? 'bg-rose-500' : 'bg-amber-500')} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{a.title}</span>
                        <span className="block truncate text-xs text-muted">{a.subtitle} · {relDue(a.due)}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button onClick={toggle} className="btn-ghost !p-2" aria-label="Toggle theme">
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <div className="relative ml-1">
              <button onClick={() => setMenu(menu === 'profile' ? null : 'profile')} className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-xs font-bold text-white" aria-label="Profile">
                {initials}
              </button>
              {menu === 'profile' && (
                <div className="card absolute right-0 top-11 z-30 w-60 animate-fadeIn p-2 shadow-pop">
                  <div className="px-2 py-2">
                    <p className="truncate text-sm font-bold">{user?.name}</p>
                    <p className="truncate text-xs text-muted">{user?.email}</p>
                  </div>
                  <button onClick={logout} className="btn-ghost w-full justify-start">
                    <LogOut size={15} /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-7xl px-4 py-6 lg:px-8 lg:py-8" key={loc.pathname}>
            <div className="animate-fadeIn">
              <Outlet />
            </div>
          </div>
        </main>
      </div>

      <CommandPalette />
      <QuickAdd />
    </div>
  );
}
