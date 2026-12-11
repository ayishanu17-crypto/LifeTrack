import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, CalendarDays, CornerDownLeft, GraduationCap, LayoutDashboard, Map, BarChart3, Plus, Search, Target, Flag } from 'lucide-react';
import { useUI, AddKind } from '../context/UIContext';
import { useData } from '../context/DataContext';
import { cn } from '../lib/utils';

interface Cmd {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: typeof Search;
  run: () => void;
}

export default function CommandPalette() {
  const { palette, setPalette, openQuickAdd } = useUI();
  const data = useData();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (palette) {
      setQ('');
      setIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [palette]);

  const all = useMemo<Cmd[]>(() => {
    const go = (path: string, state?: object) => () => nav(path, { state });
    const add = (k: AddKind) => () => openQuickAdd(k);
    const cmds: Cmd[] = [
      { id: 'n-dash', group: 'Go to', label: 'Dashboard', icon: LayoutDashboard, run: go('/') },
      { id: 'n-opp', group: 'Go to', label: 'Opportunities', icon: Briefcase, run: go('/opportunities') },
      { id: 'n-learn', group: 'Go to', label: 'Learning', icon: GraduationCap, run: go('/learning') },
      { id: 'n-plans', group: 'Go to', label: 'Plans & Goals', icon: Target, run: go('/plans') },
      { id: 'n-cal', group: 'Go to', label: 'Calendar', icon: CalendarDays, run: go('/calendar') },
      { id: 'n-ana', group: 'Go to', label: 'Analytics', icon: BarChart3, run: go('/analytics') },
      { id: 'a-opp', group: 'Create', label: 'New opportunity', icon: Plus, run: add('opportunity') },
      { id: 'a-learn', group: 'Create', label: 'New course', icon: Plus, run: add('learning') },
      { id: 'a-goal', group: 'Create', label: 'New goal', icon: Plus, run: add('goal') },
      { id: 'a-plan', group: 'Create', label: 'New future plan', icon: Plus, run: add('plan') },
    ];
    data.opportunities.forEach((o) => cmds.push({ id: o._id, group: 'Opportunities', label: o.name, hint: `${o.org} · ${o.status}`, icon: Briefcase, run: go('/opportunities', { openId: o._id }) }));
    data.learning.forEach((l) => cmds.push({ id: l._id, group: 'Learning', label: l.name, hint: `${l.provider} · ${l.progress}%`, icon: GraduationCap, run: go('/learning', { openId: l._id }) }));
    data.goals.forEach((g) => cmds.push({ id: g._id, group: 'Goals', label: g.title, hint: 'Goal', icon: Flag, run: go('/plans', { tab: 'goals' }) }));
    data.plans.forEach((p) => cmds.push({ id: p._id, group: 'Plans', label: p.title, hint: p.status, icon: Map, run: go('/plans', { tab: 'roadmap' }) }));
    data.reminders.forEach((r) => cmds.push({ id: r._id, group: 'Reminders', label: r.title, hint: r.done ? 'Done' : 'Reminder', icon: CalendarDays, run: go('/') }));
    return cmds;
  }, [data.opportunities, data.learning, data.goals, data.plans, data.reminders, nav, openQuickAdd]);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return all.filter((c) => c.group === 'Go to' || c.group === 'Create');
    return all.filter((c) => `${c.label} ${c.hint || ''} ${c.group}`.toLowerCase().includes(s)).slice(0, 30);
  }, [q, all]);

  useEffect(() => setIdx(0), [q]);

  if (!palette) return null;

  const run = (c?: Cmd) => {
    if (!c) return;
    setPalette(false);
    setTimeout(c.run, 0);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIdx((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') run(results[idx]);
    else if (e.key === 'Escape') setPalette(false);
  };

  let lastGroup = '';
  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center bg-black/40 p-4 pt-[14vh] backdrop-blur-[2px] animate-fadeIn" onMouseDown={() => setPalette(false)}>
      <div className="card w-full max-w-xl overflow-hidden shadow-pop" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search size={17} className="text-muted" />
          <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="Search opportunities, courses, goals… or type a command" className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted" />
          <span className="kbd">Esc</span>
        </div>
        <div className="max-h-[50vh] overflow-y-auto p-2">
          {results.length === 0 && <p className="py-10 text-center text-sm text-muted">No results for “{q}”</p>}
          {results.map((c, i) => {
            const header = c.group !== lastGroup ? c.group : null;
            lastGroup = c.group;
            return (
              <div key={c.id}>
                {header && <p className="px-2.5 pb-1 pt-2.5 text-[11px] font-bold uppercase tracking-wide text-muted">{header}</p>}
                <button onMouseEnter={() => setIdx(i)} onClick={() => run(c)} className={cn('flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm transition', i === idx ? 'bg-soft text-accent' : 'hover:bg-ink/5')}>
                  <c.icon size={16} className="shrink-0" />
                  <span className="min-w-0 flex-1 truncate font-semibold">{c.label}</span>
                  {c.hint && <span className="truncate text-xs text-muted">{c.hint}</span>}
                  {i === idx && <CornerDownLeft size={14} className="shrink-0" />}
                </button>
              </div>
            );
          })}
        </div>
        <div className="flex items-center gap-4 border-t border-line px-4 py-2 text-[11px] text-muted">
          <span><span className="kbd">↑↓</span> navigate</span>
          <span><span className="kbd">↵</span> open</span>
        </div>
      </div>
    </div>
  );
}
