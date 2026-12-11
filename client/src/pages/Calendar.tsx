import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, CalendarDays, ChevronLeft, ChevronRight, ExternalLink, GraduationCap, Target, Bell } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useToggles } from '../hooks/useToggles';
import { cn, fmtDate, pct, relDue, statusStyle, toISO, today } from '../lib/utils';
import { Checkbox, Modal, PageHeader, PageSkeleton, ProgressBar } from '../components/ui';

type Kind = 'opportunity' | 'learning' | 'goal' | 'reminder';
interface Ev {
  id: string;
  date: string;
  title: string;
  kind: Kind;
  refId: string;
  done: boolean;
  tag: string;
}

const kindStyle: Record<Kind, { chip: string; dot: string; icon: typeof Briefcase; label: string }> = {
  opportunity: { chip: 'bg-blue-500/10 text-blue-600 dark:text-blue-300', dot: 'bg-blue-500', icon: Briefcase, label: 'Opportunity' },
  learning: { chip: 'bg-violet-500/10 text-violet-600 dark:text-violet-300', dot: 'bg-violet-500', icon: GraduationCap, label: 'Learning' },
  goal: { chip: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300', dot: 'bg-emerald-500', icon: Target, label: 'Goal' },
  reminder: { chip: 'bg-amber-500/10 text-amber-600 dark:text-amber-300', dot: 'bg-amber-500', icon: Bell, label: 'Reminder' },
};

export default function CalendarPage() {
  const d = useData();
  const nav = useNavigate();
  const { completeEntity } = useToggles();
  const [cursor, setCursor] = useState(() => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), 1); });
  const [selected, setSelected] = useState<string | null>(null);

  const events = useMemo<Ev[]>(() => {
    const ev: Ev[] = [];
    d.opportunities.forEach((o) => {
      if (!o.deadline) return;
      const live = o.status === 'Interview' || o.status === 'Assessment';
      ev.push({ id: `o-${o._id}`, date: o.deadline, title: live ? `${o.status}: ${o.name}` : o.name, kind: 'opportunity', refId: o._id, done: o.status !== 'Interested' || (o.tasks.length > 0 && o.tasks.every((t) => t.done)), tag: live ? o.status : 'Deadline' });
    });
    d.learning.forEach((l) => l.targetDate && ev.push({ id: `l-${l._id}`, date: l.targetDate, title: l.name, kind: 'learning', refId: l._id, done: l.status === 'Completed', tag: 'Target date' }));
    d.goals.forEach((g) => g.targetDate && ev.push({ id: `g-${g._id}`, date: g.targetDate, title: g.title, kind: 'goal', refId: g._id, done: g.status === 'Completed', tag: 'Goal date' }));
    d.reminders.forEach((r) => r.date && ev.push({ id: `r-${r._id}`, date: r.date, title: r.title, kind: 'reminder', refId: r._id, done: r.done, tag: 'Reminder' }));
    return ev;
  }, [d.opportunities, d.learning, d.goals, d.reminders]);

  const byDate = useMemo(() => {
    const m: Record<string, Ev[]> = {};
    events.forEach((e) => (m[e.date] = [...(m[e.date] || []), e]));
    return m;
  }, [events]);

  const cells = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const start = new Date(first);
    start.setDate(1 - first.getDay());
    return Array.from({ length: 42 }, (_, i) => { const x = new Date(start); x.setDate(start.getDate() + i); return x; });
  }, [cursor]);

  const upcoming = useMemo(() => events.filter((e) => !e.done && e.date >= today()).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8), [events]);
  const sel = events.find((e) => e.id === selected) || null;

  if (d.loading) return <PageSkeleton />;
  const t = today();
  const move = (n: number) => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + n, 1));

  return (
    <>
      <PageHeader
        title="Calendar"
        subtitle="Every deadline, interview and target date in one place"
        actions={
          <>
            <button className="btn-outline" onClick={() => { const n = new Date(); setCursor(new Date(n.getFullYear(), n.getMonth(), 1)); }}>Today</button>
            <div className="flex items-center rounded-lg border border-line bg-card">
              <button className="btn-ghost !px-2" onClick={() => move(-1)} aria-label="Previous month"><ChevronLeft size={16} /></button>
              <span className="w-36 text-center text-sm font-bold">{cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</span>
              <button className="btn-ghost !px-2" onClick={() => move(1)} aria-label="Next month"><ChevronRight size={16} /></button>
            </div>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_300px]">
        <div className="card overflow-hidden">
          <div className="grid grid-cols-7 border-b border-line bg-ink/[0.025] text-center text-[11px] font-bold uppercase tracking-wide text-muted">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((w) => <div key={w} className="py-2">{w}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {cells.map((c, i) => {
              const iso = toISO(c);
              const inMonth = c.getMonth() === cursor.getMonth();
              const list = byDate[iso] || [];
              return (
                <div key={iso} className={cn('min-h-[92px] border-b border-r border-line/70 p-1.5 [&:nth-child(7n)]:border-r-0', !inMonth && 'bg-ink/[0.025]', i >= 35 && 'border-b-0')}>
                  <span className={cn('mb-1 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold', iso === t ? 'bg-accent text-white' : inMonth ? 'text-ink' : 'text-muted/50')}>{c.getDate()}</span>
                  <div className="space-y-0.5">
                    {list.slice(0, 3).map((e) => (
                      <button key={e.id} onClick={() => setSelected(e.id)} className={cn('block w-full truncate rounded px-1.5 py-0.5 text-left text-[11px] font-semibold transition hover:brightness-95', kindStyle[e.kind].chip, e.done && 'line-through opacity-50')}>
                        {e.title}
                      </button>
                    ))}
                    {list.length > 3 && <p className="px-1 text-[10px] font-bold text-muted">+{list.length - 3} more</p>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <aside className="space-y-4">
          <div className="card p-4">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">Coming up</h2>
            {upcoming.length === 0 && <p className="py-4 text-center text-sm text-muted">Nothing scheduled. 🎉</p>}
            <ul className="space-y-1">
              {upcoming.map((e) => (
                <li key={e.id}>
                  <button onClick={() => setSelected(e.id)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-ink/5">
                    <span className={cn('h-2 w-2 shrink-0 rounded-full', kindStyle[e.kind].dot)} />
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{e.title}</span><span className="text-xs text-muted">{e.tag}</span></span>
                    <span className="shrink-0 text-xs font-semibold text-muted">{relDue(e.date)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-4">
            <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-muted">Legend</h2>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(kindStyle) as Kind[]).map((k) => <span key={k} className="flex items-center gap-2 text-xs font-semibold text-muted"><span className={cn('h-2 w-2 rounded-full', kindStyle[k].dot)} />{kindStyle[k].label}</span>)}
            </div>
          </div>
        </aside>
      </div>

      <EventModal ev={sel} onClose={() => setSelected(null)} onComplete={(e) => completeEntity(e.kind, e.refId)} onOpen={(e) => nav(e.kind === 'opportunity' ? '/opportunities' : e.kind === 'learning' ? '/learning' : e.kind === 'goal' ? '/plans' : '/', { state: e.kind === 'goal' ? { tab: 'goals' } : { openId: e.refId } })} />
    </>
  );
}

function EventModal({ ev, onClose, onComplete, onOpen }: { ev: Ev | null; onClose: () => void; onComplete: (e: Ev) => void; onOpen: (e: Ev) => void }) {
  const d = useData();
  if (!ev) return null;
  const style = kindStyle[ev.kind];
  const Icon = style.icon;

  let detail: React.ReactNode = null;
  let progress: number | null = null;
  if (ev.kind === 'opportunity') {
    const o = d.opportunities.find((x) => x._id === ev.refId);
    if (o) { progress = pct(o.tasks); detail = <div className="flex flex-wrap items-center gap-2 text-sm"><span className={cn('chip', statusStyle[o.status])}>{o.status}</span><span className="text-muted">{o.org} · {o.type}</span>{o.url && <a className="inline-flex items-center gap-1 font-semibold text-accent hover:underline" href={o.url} target="_blank" rel="noreferrer">Apply <ExternalLink size={12} /></a>}</div>; }
  } else if (ev.kind === 'learning') {
    const l = d.learning.find((x) => x._id === ev.refId);
    if (l) { progress = l.progress; detail = <p className="text-sm text-muted">{l.provider} · {l.type} · {l.modules.filter((m) => m.done).length}/{l.modules.length} modules</p>; }
  } else if (ev.kind === 'goal') {
    const g = d.goals.find((x) => x._id === ev.refId);
    if (g) { progress = pct(g.milestones); detail = <p className="text-sm text-muted">{g.milestones.filter((m) => m.done).length}/{g.milestones.length} milestones{g.description ? ` · ${g.description}` : ''}</p>; }
  }

  const locked = ev.done && ev.kind !== 'reminder';
  return (
    <Modal open onClose={onClose} width="max-w-md" footer={<><button className="btn-ghost" onClick={onClose}>Close</button><button className="btn-outline" onClick={() => { onClose(); onOpen(ev); }}>Open</button></>}>
      <div className="flex items-start gap-3">
        <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', style.chip)}><Icon size={18} /></span>
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide text-muted">{style.label} · {ev.tag}</p>
          <h3 className="text-lg font-bold leading-snug">{ev.title}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted"><CalendarDays size={14} />{fmtDate(ev.date)} · {relDue(ev.date)}</p>
        </div>
      </div>
      {detail && <div className="mt-4">{detail}</div>}
      {progress !== null && <div className="mt-3 flex items-center gap-3"><ProgressBar value={progress} className="flex-1" /><span className="text-xs font-bold text-muted">{progress}%</span></div>}
      <div className={cn('mt-5 flex items-center gap-3 rounded-xl border border-line px-4 py-3', locked && 'bg-emerald-500/5')}>
        <Checkbox checked={ev.done} onChange={() => !locked && onComplete(ev)} size={22} label="Mark complete" />
        <div className="flex-1">
          <p className={cn('strike text-sm font-semibold', ev.done && 'done')}>{ev.kind === 'reminder' ? 'Mark as done' : ev.kind === 'opportunity' ? 'Mark all steps complete' : ev.kind === 'learning' ? 'Mark course complete' : 'Mark goal complete'}</p>
          {!ev.done && ev.kind !== 'reminder' && <p className="text-xs text-muted">Ticks every checklist item for you.</p>}
        </div>
      </div>
    </Modal>
  );
}
