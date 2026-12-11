import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Award, Briefcase, CalendarClock, CheckCircle2, GraduationCap, Plus, Sparkles, Target, Trophy } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useUI } from '../context/UIContext';
import { useToggles } from '../hooks/useToggles';
import { buildActions, ActionItem } from '../lib/actions';
import { ACTIVE_OPP, cn, daysUntil, fmtDate, relDue, statusStyle } from '../lib/utils';
import { OPP_STATUSES } from '../lib/types';
import { CheckRow, EmptyState, PageHeader, PageSkeleton } from '../components/ui';

const kindIcon = { opportunity: Briefcase, learning: GraduationCap, goal: Target, reminder: CalendarClock };

export default function Dashboard() {
  const { user } = useAuth();
  const d = useData();
  const { openQuickAdd } = useUI();
  const { completeAction } = useToggles();
  const nav = useNavigate();

  /* Items just ticked stay visible (struck through) for a moment, then fade away. */
  const [justDone, setJustDone] = useState<Record<string, ActionItem>>({});
  const [leaving, setLeaving] = useState<Record<string, boolean>>({});
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const actions = useMemo(() => buildActions(d), [d.opportunities, d.learning, d.goals, d.reminders]);
  const visible = useMemo(() => {
    const live = actions.slice(0, 7);
    const ghosts = Object.values(justDone).filter((g) => !live.some((a) => a.key === g.key));
    return [...ghosts, ...live].slice(0, 8);
  }, [actions, justDone]);

  const tick = (a: ActionItem) => {
    if (justDone[a.key]) return;
    setJustDone((m) => ({ ...m, [a.key]: a }));
    completeAction(a);
    timers.current.push(
      window.setTimeout(() => setLeaving((m) => ({ ...m, [a.key]: true })), 900),
      window.setTimeout(() => {
        setJustDone((m) => { const n = { ...m }; delete n[a.key]; return n; });
        setLeaving((m) => { const n = { ...m }; delete n[a.key]; return n; });
      }, 1200)
    );
  };

  const metrics = useMemo(() => {
    const activeApps = d.opportunities.filter((o) => ACTIVE_OPP.includes(o.status)).length;
    const inProgress = d.learning.filter((l) => l.status === 'In Progress').length;
    const deadlines =
      d.opportunities.filter((o) => ACTIVE_OPP.includes(o.status) && o.status === 'Interested' && (daysUntil(o.deadline) ?? 99) >= 0 && (daysUntil(o.deadline) ?? 99) <= 14).length +
      d.learning.filter((l) => l.status !== 'Completed' && (daysUntil(l.targetDate) ?? 99) >= 0 && (daysUntil(l.targetDate) ?? 99) <= 14).length +
      d.goals.filter((g) => g.status === 'Active' && (daysUntil(g.targetDate) ?? 99) >= 0 && (daysUntil(g.targetDate) ?? 99) <= 14).length;
    const goals = d.goals.filter((g) => g.status === 'Active').length;
    return [
      { label: 'Active applications', value: activeApps, icon: Briefcase, to: '/opportunities', tone: 'text-blue-500 bg-blue-500/10' },
      { label: 'Courses in progress', value: inProgress, icon: GraduationCap, to: '/learning', tone: 'text-violet-500 bg-violet-500/10' },
      { label: 'Deadlines in 14 days', value: deadlines, icon: CalendarClock, to: '/calendar', tone: 'text-amber-500 bg-amber-500/10' },
      { label: 'Active goals', value: goals, icon: Target, to: '/plans', tone: 'text-emerald-500 bg-emerald-500/10' },
    ];
  }, [d.opportunities, d.learning, d.goals]);

  const funnel = useMemo(() => {
    const counts = OPP_STATUSES.map((s) => ({ s, n: d.opportunities.filter((o) => o.status === s).length }));
    return { counts, max: Math.max(1, ...counts.map((c) => c.n)) };
  }, [d.opportunities]);

  const feed = useMemo(() => {
    const ev: { date: string; text: string; icon: typeof Award; tone: string }[] = [];
    d.opportunities.forEach((o) => {
      if (o.status === 'Selected') ev.push({ date: o.dateApplied || o.deadline || '', text: `Selected for ${o.name} at ${o.org}`, icon: Trophy, tone: 'text-emerald-500 bg-emerald-500/10' });
      else if (o.status === 'Interview') ev.push({ date: o.dateApplied || '', text: `Interview stage: ${o.name}`, icon: Sparkles, tone: 'text-orange-500 bg-orange-500/10' });
      else if (o.dateApplied) ev.push({ date: o.dateApplied, text: `Applied to ${o.name}`, icon: Briefcase, tone: 'text-blue-500 bg-blue-500/10' });
    });
    d.learning.filter((l) => l.status === 'Completed').forEach((l) => ev.push({ date: l.targetDate, text: `Completed ${l.name}`, icon: Award, tone: 'text-violet-500 bg-violet-500/10' }));
    d.plans.filter((p) => p.status === 'Completed').forEach((p) => ev.push({ date: p.completedAt, text: `Achieved: ${p.title}`, icon: CheckCircle2, tone: 'text-emerald-500 bg-emerald-500/10' }));
    d.goals.forEach((g) => {
      const n = g.milestones.filter((m) => m.done).length;
      if (n) ev.push({ date: '', text: `${n}/${g.milestones.length} milestones done — ${g.title}`, icon: Target, tone: 'text-accent bg-soft' });
    });
    return ev.sort((a, b) => (b.date || '0').localeCompare(a.date || '0')).slice(0, 6);
  }, [d]);

  if (d.loading) return <PageSkeleton />;

  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const total = d.opportunities.length + d.learning.length + d.goals.length + d.plans.length;

  if (total === 0)
    return (
      <>
        <PageHeader title={`${greet}, ${user?.name.split(' ')[0]}`} subtitle="Let's set up your command center." />
        <EmptyState icon={Sparkles} title="A blank slate" hint="Add your first opportunity, course or goal — or explore with realistic sample data." action={<div className="flex gap-2"><button className="btn-primary" onClick={() => openQuickAdd()}><Plus size={16} /> Quick add</button><button className="btn-outline" onClick={d.loadDemo}>Load demo data</button></div>} />
      </>
    );

  return (
    <>
      <PageHeader
        title={`${greet}, ${user?.name.split(' ')[0]} 👋`}
        subtitle={actions.length ? `You have ${actions.length} step${actions.length === 1 ? '' : 's'} worth tackling next.` : "You're all caught up. Nice work."}
        actions={<button className="btn-primary" onClick={() => openQuickAdd()}><Plus size={16} /> Quick add</button>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {metrics.map((m) => (
          <button key={m.label} onClick={() => nav(m.to)} className="card group p-4 text-left transition hover:-translate-y-0.5 hover:shadow-pop">
            <div className="flex items-center justify-between">
              <span className={cn('flex h-9 w-9 items-center justify-center rounded-xl', m.tone)}><m.icon size={18} /></span>
              <ArrowUpRight size={16} className="text-muted opacity-0 transition group-hover:opacity-100" />
            </div>
            <p className="mt-4 text-3xl font-extrabold tracking-tight">{m.value}</p>
            <p className="text-xs font-semibold text-muted">{m.label}</p>
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wide text-muted">Action needed</h2>
            <span className="chip bg-soft text-accent">{actions.length} open</span>
          </div>
          {visible.length === 0 ? (
            <EmptyState icon={CheckCircle2} title="Nothing urgent" hint="Everything with a near deadline is handled. Enjoy the calm." />
          ) : (
            <div className="space-y-0.5">
              {visible.map((a) => {
                const Icon = kindIcon[a.kind];
                const done = !!justDone[a.key];
                const overdue = a.days !== null && a.days < 0;
                return (
                  <div key={a.key} className={cn('row-fade', leaving[a.key] && 'leaving')}>
                    <CheckRow
                      done={done}
                      title={a.title}
                      onToggle={() => tick(a)}
                      right={
                        <>
                          <span className="hidden items-center gap-1 truncate text-xs text-muted sm:flex"><Icon size={12} />{a.subtitle}</span>
                          {a.due && <span className={cn('chip shrink-0', overdue ? 'bg-rose-500/10 text-rose-500' : (a.days ?? 99) <= 3 ? 'bg-amber-500/10 text-amber-600 dark:text-amber-300' : 'bg-ink/[0.06] text-muted')}>{relDue(a.due)}</span>}
                        </>
                      }
                    />
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="card p-5">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-wide text-muted">Application funnel</h2>
          <div className="space-y-2.5">
            {funnel.counts.map(({ s, n }) => (
              <div key={s} className="flex items-center gap-3">
                <span className="w-[76px] shrink-0 text-xs font-semibold text-muted">{s}</span>
                <div className="h-6 flex-1 overflow-hidden rounded-md bg-ink/[0.05]">
                  <div className={cn('flex h-full items-center rounded-md px-2 text-xs font-bold transition-all duration-700', statusStyle[s])} style={{ width: `${Math.max(n ? 14 : 0, (n / funnel.max) * 100)}%` }}>{n || ''}</div>
                </div>
              </div>
            ))}
          </div>
          <button className="btn-ghost mt-4 w-full" onClick={() => nav('/opportunities')}>Open pipeline <ArrowUpRight size={14} /></button>
        </section>
      </div>

      <section className="card mt-4 p-5">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">Milestone feed</h2>
        {feed.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">Your wins will show up here.</p>
        ) : (
          <ul className="grid gap-x-8 gap-y-1 md:grid-cols-2">
            {feed.map((e, i) => (
              <li key={i} className="flex items-center gap-3 rounded-lg px-1 py-2">
                <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', e.tone)}><e.icon size={15} /></span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{e.text}</span>
                {e.date && <span className="shrink-0 text-xs text-muted">{fmtDate(e.date)}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
