import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { CalendarDays, ChevronDown, Flag, Map as MapIcon, Plus, Target, Trash2 } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { useUI } from '../context/UIContext';
import { useToggles } from '../hooks/useToggles';
import { PLAN_CATEGORIES, type FuturePlan, type Goal } from '../lib/types';
import { cn, fmtDate, fmtMonth, pct, relDue, today, uid } from '../lib/utils';
import { Checkbox, CheckRow, EmptyState, PageHeader, PageSkeleton } from '../components/ui';

export default function Plans() {
  const { loading } = useData();
  const loc = useLocation();
  const [tab, setTab] = useState<'roadmap' | 'goals'>('roadmap');
  useEffect(() => {
    const t = (loc.state as any)?.tab;
    if (t === 'goals' || t === 'roadmap') setTab(t);
  }, [loc.state]);
  const { openQuickAdd } = useUI();

  if (loading) return <PageSkeleton />;
  return (
    <>
      <PageHeader
        title="Plans & Goals"
        subtitle="Where you're headed — and the milestones that get you there"
        actions={<button className="btn-primary" onClick={() => openQuickAdd(tab === 'goals' ? 'goal' : 'plan')}><Plus size={16} /> New {tab === 'goals' ? 'goal' : 'plan'}</button>}
      />
      <div className="mb-5 inline-flex rounded-xl bg-ink/[0.05] p-1">
        {([['roadmap', 'Roadmap', MapIcon], ['goals', 'Goals & key results', Target]] as const).map(([k, l, Icon]) => (
          <button key={k} onClick={() => setTab(k)} className={cn('flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-bold transition', tab === k ? 'bg-card text-accent shadow-card' : 'text-muted hover:text-ink')}>
            <Icon size={15} /> {l}
          </button>
        ))}
      </div>
      {tab === 'roadmap' ? <Roadmap /> : <Goals />}
    </>
  );
}

/* --------------------------------- Roadmap --------------------------------- */
function Roadmap() {
  const { plans, add, update, remove } = useData();
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [month, setMonth] = useState('');
  const [showDone, setShowDone] = useState(false);
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const groups = useMemo(() => {
    const open = plans.filter((p) => p.status !== 'Completed');
    const byMonth = new Map<string, FuturePlan[]>();
    open.filter((p) => p.targetMonth).sort((a, b) => a.targetMonth.localeCompare(b.targetMonth)).forEach((p) => byMonth.set(p.targetMonth, [...(byMonth.get(p.targetMonth) || []), p]));
    return { months: [...byMonth.entries()], someday: open.filter((p) => !p.targetMonth) };
  }, [plans]);
  const completed = plans.filter((p) => p.status === 'Completed').sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''));

  const complete = (p: FuturePlan) => {
    if (pending[p._id]) return;
    setPending((m) => ({ ...m, [p._id]: true }));
    timers.current.push(
      window.setTimeout(() => {
        update('plans', p._id, { status: 'Completed', completedAt: today() });
        setPending((m) => { const n = { ...m }; delete n[p._id]; return n; });
        toast(`Achieved: ${p.title} 🎉`);
      }, 750)
    );
  };
  const reopen = (p: FuturePlan) => update('plans', p._id, { status: p.targetMonth ? 'Planned' : 'Someday', completedAt: '' });

  const addPlan = () => {
    const t = title.trim();
    if (!t) return;
    add('plans', { title: t, description: '', targetMonth: month, category: 'Career', status: month ? 'Planned' : 'Someday', completedAt: '' });
    setTitle('');
    setMonth('');
  };

  const renderRow = (p: FuturePlan) => {
    const done = !!pending[p._id];
    return (
      <div key={p._id} className={cn('row-fade group flex items-center gap-3 rounded-xl border border-line bg-card px-3.5 py-3 shadow-card transition hover:shadow-pop', done && 'opacity-60')}>
        <Checkbox checked={done} onChange={() => complete(p)} label={`Complete ${p.title}`} size={22} />
        <div className="min-w-0 flex-1">
          <p className={cn('strike truncate text-sm font-semibold', done && 'done')}>{p.title}</p>
          {p.description && <p className="truncate text-xs text-muted">{p.description}</p>}
        </div>
        <span className="chip bg-soft text-accent">{p.category}</span>
        <button onClick={() => remove('plans', p._id)} className="rounded p-1 text-muted opacity-0 transition hover:text-rose-500 group-hover:opacity-100" aria-label="Delete plan"><Trash2 size={14} /></button>
      </div>
    );
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div>
        <div className="card mb-6 flex flex-wrap items-center gap-2 p-2.5">
          <input className="input min-w-[180px] flex-1 !border-0 !ring-0" placeholder="Add a future plan…" value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addPlan()} />
          <input type="month" className="input !w-auto" value={month} onChange={(e) => setMonth(e.target.value)} title="Leave empty for Someday" />
          <button className="btn-primary" onClick={addPlan} disabled={!title.trim()}><Plus size={16} /> Add</button>
        </div>

        {plans.length === 0 ? (
          <EmptyState icon={MapIcon} title="Your roadmap is empty" hint="Capture the things you want to do — pin them to a month or park them under Someday." />
        ) : (
          <div className="relative space-y-7 pl-7 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-line">
            {groups.months.map(([m, list]) => (
              <section key={m} className="relative">
                <span className="absolute -left-7 top-1 h-3.5 w-3.5 rounded-full border-[3px] border-bg bg-accent ring-1 ring-accent/30" />
                <h3 className="mb-2 flex items-baseline gap-2 text-sm font-extrabold">{fmtMonth(m)}<span className="text-xs font-semibold text-muted">{relDue(`${m}-01`).replace(/^in /, 'in ')}</span></h3>
                <div className="space-y-2">{list.map(renderRow)}</div>
              </section>
            ))}
            {groups.someday.length > 0 && (
              <section className="relative">
                <span className="absolute -left-7 top-1 h-3.5 w-3.5 rounded-full border-[3px] border-bg bg-muted/50" />
                <h3 className="mb-2 text-sm font-extrabold">Someday</h3>
                <div className="space-y-2">{groups.someday.map(renderRow)}</div>
              </section>
            )}
          </div>
        )}
      </div>

      <aside>
        <div className="card p-4">
          <button className="flex w-full items-center justify-between text-sm font-bold" onClick={() => setShowDone((s) => !s)}>
            <span>Completed <span className="ml-1 text-muted">{completed.length}</span></span>
            <ChevronDown size={16} className={cn('transition', showDone && 'rotate-180')} />
          </button>
          {(showDone || completed.length <= 3) && (
            <div className="mt-3 space-y-1 animate-fadeIn">
              {completed.length === 0 && <p className="py-3 text-sm text-muted">Finished plans land here.</p>}
              {completed.map((p) => (
                <div key={p._id} className="flex items-center gap-3 rounded-lg px-1 py-1.5">
                  <Checkbox checked onChange={() => reopen(p)} size={18} label={`Reopen ${p.title}`} />
                  <span className="strike done min-w-0 flex-1 truncate text-sm">{p.title}</span>
                  <span className="text-[11px] text-muted">{fmtDate(p.completedAt)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

/* ---------------------------------- Goals ---------------------------------- */
function Ring({ value }: { value: number }) {
  const r = 26, c = 2 * Math.PI * r;
  return (
    <div className="relative h-16 w-16 shrink-0">
      <svg viewBox="0 0 64 64" className="-rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="6" className="stroke-ink/10" />
        <circle cx="32" cy="32" r={r} fill="none" strokeWidth="6" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (value / 100) * c} className={cn('transition-all duration-700', value === 100 ? 'stroke-emerald-500' : 'stroke-accent')} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-extrabold">{value}%</span>
    </div>
  );
}

function Goals() {
  const { goals, update, remove } = useData();
  const { toggleMilestone } = useToggles();
  const { openQuickAdd } = useUI();
  const toast = useToast();
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  if (goals.length === 0)
    return <EmptyState icon={Flag} title="No goals yet" hint="Set a goal and break it into milestones you can check off." action={<button className="btn-primary" onClick={() => openQuickAdd('goal')}><Plus size={16} /> New goal</button>} />;

  const addMilestone = (g: Goal) => {
    const t = (drafts[g._id] || '').trim();
    if (!t) return;
    update('goals', g._id, { milestones: [...g.milestones, { _id: uid(), title: t, done: false }], status: 'Active' });
    setDrafts((d) => ({ ...d, [g._id]: '' }));
  };

  const sorted = [...goals].sort((a, b) => Number(a.status === 'Completed') - Number(b.status === 'Completed'));
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {sorted.map((g) => {
        const p = pct(g.milestones);
        return (
          <article key={g._id} className={cn('card group p-5 transition', g.status === 'Completed' && 'opacity-80')}>
            <div className="flex items-start gap-4">
              <Ring value={p} />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className={cn('strike text-base font-bold', g.status === 'Completed' && 'done')}>{g.title}</h3>
                  <button onClick={() => { remove('goals', g._id); toast('Goal deleted', 'info'); }} className="rounded p-1 text-muted opacity-0 transition hover:text-rose-500 group-hover:opacity-100" aria-label="Delete goal"><Trash2 size={15} /></button>
                </div>
                {g.description && <p className="mt-0.5 text-sm text-muted">{g.description}</p>}
                <div className="mt-2 flex items-center gap-2 text-xs text-muted">
                  <span className="flex items-center gap-1"><CalendarDays size={12} />{g.targetDate ? `${fmtDate(g.targetDate)} · ${relDue(g.targetDate)}` : 'No target date'}</span>
                  <span>·</span>
                  <span>{g.milestones.filter((m) => m.done).length}/{g.milestones.length} milestones</span>
                </div>
              </div>
            </div>
            <div className="mt-4 space-y-0.5">
              {g.milestones.map((m) => (
                <CheckRow key={m._id} done={m.done} title={m.title} onToggle={() => toggleMilestone(g._id, m._id)} onRemove={() => update('goals', g._id, { milestones: g.milestones.filter((x) => x._id !== m._id) })} />
              ))}
            </div>
            <input className="input mt-2 !bg-transparent" placeholder="Add a milestone… (Enter)" value={drafts[g._id] || ''} onChange={(e) => setDrafts((d) => ({ ...d, [g._id]: e.target.value }))} onKeyDown={(e) => e.key === 'Enter' && addMilestone(g)} />
          </article>
        );
      })}
    </div>
  );
}
