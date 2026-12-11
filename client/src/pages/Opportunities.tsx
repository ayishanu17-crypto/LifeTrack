import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowDown, ArrowUp, Briefcase, CalendarClock, ExternalLink, LayoutGrid, ListChecks, Plus, Rows3, Search, Trash2 } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { useUI } from '../context/UIContext';
import { useToggles } from '../hooks/useToggles';
import { OPP_STATUSES, OPP_TYPES, PRIORITIES, type OppStatus, type Opportunity } from '../lib/types';
import { cn, daysUntil, fmtDate, isUrl, pct, priorityDot, relDue, statusStyle, today, uid } from '../lib/utils';
import { CheckRow, Drawer, EmptyState, Field, PageHeader, PageSkeleton, ProgressBar } from '../components/ui';

type SortKey = 'name' | 'org' | 'type' | 'status' | 'priority' | 'deadline' | 'progress';
const prioRank = { High: 0, Medium: 1, Low: 2 } as const;

export default function Opportunities() {
  const { opportunities, loading, update } = useData();
  const { openQuickAdd } = useUI();
  const toast = useToast();
  const loc = useLocation();
  const [view, setView] = useState<'board' | 'table'>(() => (localStorage.getItem('lifetrack:oppview') as any) || 'board');
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [prio, setPrio] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'deadline', dir: 1 });
  const [openId, setOpenId] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<string | null>(null);

  useEffect(() => localStorage.setItem('lifetrack:oppview', view), [view]);
  useEffect(() => {
    const id = (loc.state as any)?.openId;
    if (id) setOpenId(id);
  }, [loc.state]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return opportunities.filter(
      (o) => (!type || o.type === type) && (!prio || o.priority === prio) && (!s || `${o.name} ${o.org} ${o.tags.join(' ')} ${o.notes}`.toLowerCase().includes(s))
    );
  }, [opportunities, q, type, prio]);

  const sorted = useMemo(() => {
    const val = (o: Opportunity): string | number => {
      switch (sort.key) {
        case 'priority': return prioRank[o.priority];
        case 'status': return OPP_STATUSES.indexOf(o.status);
        case 'progress': return pct(o.tasks);
        case 'deadline': return o.deadline || '9999-12-31';
        default: return (o[sort.key] || '').toString().toLowerCase();
      }
    };
    return [...filtered].sort((a, b) => (val(a) < val(b) ? -1 : val(a) > val(b) ? 1 : 0) * sort.dir);
  }, [filtered, sort]);

  const drop = (status: OppStatus) => {
    const o = opportunities.find((x) => x._id === dragId);
    setDragId(null);
    setOverCol(null);
    if (!o || o.status === status) return;
    update('opportunities', o._id, { status, ...(status !== 'Interested' && !o.dateApplied ? { dateApplied: today() } : {}) });
    toast(`Moved "${o.name}" to ${status}`, 'info');
  };

  if (loading) return <PageSkeleton />;

  const headerBtn = (key: SortKey, label: string) => (
    <button className="inline-flex items-center gap-1 font-bold uppercase tracking-wide" onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : 1 }))}>
      {label}
      {sort.key === key && (sort.dir === 1 ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
    </button>
  );

  return (
    <>
      <PageHeader
        title="Opportunities"
        subtitle={`${opportunities.length} tracked · ${opportunities.filter((o) => o.status === 'Selected').length} selected`}
        actions={
          <>
            <div className="flex rounded-lg border border-line bg-card p-0.5">
              {([['board', LayoutGrid, 'Board'], ['table', Rows3, 'Table']] as const).map(([v, Icon, label]) => (
                <button key={v} onClick={() => setView(v)} className={cn('flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-bold transition', view === v ? 'bg-soft text-accent' : 'text-muted hover:text-ink')}>
                  <Icon size={14} /> {label}
                </button>
              ))}
            </div>
            <button className="btn-primary" onClick={() => openQuickAdd('opportunity')}><Plus size={16} /> New</button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input !pl-9" placeholder="Search name, org, tag…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input !w-auto" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All types</option>
          {OPP_TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select className="input !w-auto" value={prio} onChange={(e) => setPrio(e.target.value)}>
          <option value="">Any priority</option>
          {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
        </select>
        {(q || type || prio) && <button className="btn-ghost" onClick={() => { setQ(''); setType(''); setPrio(''); }}>Clear</button>}
      </div>

      {opportunities.length === 0 ? (
        <EmptyState icon={Briefcase} title="No opportunities yet" hint="Track internships, fellowships, hackathons and more — each with its own checklist." action={<button className="btn-primary" onClick={() => openQuickAdd('opportunity')}><Plus size={16} /> Add opportunity</button>} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Search} title="No matches" hint="Try a different search or clear the filters." />
      ) : view === 'board' ? (
        <div className="-mx-4 overflow-x-auto px-4 pb-4 lg:-mx-8 lg:px-8">
          <div className="flex min-w-max gap-3">
            {OPP_STATUSES.map((status) => {
              const col = filtered.filter((o) => o.status === status);
              return (
                <div
                  key={status}
                  onDragOver={(e) => { e.preventDefault(); setOverCol(status); }}
                  onDragLeave={() => setOverCol((c) => (c === status ? null : c))}
                  onDrop={() => drop(status)}
                  className={cn('flex w-[268px] shrink-0 flex-col rounded-2xl border border-transparent bg-ink/[0.035] p-2 transition', overCol === status && 'border-accent/50 bg-soft')}
                >
                  <div className="mb-2 flex items-center justify-between px-2 pt-1">
                    <span className={cn('chip', statusStyle[status])}>{status}</span>
                    <span className="text-xs font-bold text-muted">{col.length}</span>
                  </div>
                  <div className="flex min-h-[80px] flex-col gap-2">
                    {col.map((o) => <OppCard key={o._id} o={o} dragging={dragId === o._id} onOpen={() => setOpenId(o._id)} onDragStart={() => setDragId(o._id)} onDragEnd={() => { setDragId(null); setOverCol(null); }} />)}
                    {col.length === 0 && <p className="rounded-xl border border-dashed border-line py-6 text-center text-xs text-muted">Drop here</p>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-line text-[11px] text-muted">
              <tr>
                {([['name', 'Name'], ['org', 'Organization'], ['type', 'Type'], ['status', 'Status'], ['priority', 'Priority'], ['deadline', 'Deadline'], ['progress', 'Checklist']] as const).map(([k, l]) => (
                  <th key={k} className="px-4 py-3">{headerBtn(k, l)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((o) => {
                const days = daysUntil(o.deadline);
                return (
                  <tr key={o._id} onClick={() => setOpenId(o._id)} className="cursor-pointer border-b border-line/60 transition last:border-0 hover:bg-ink/[0.03]">
                    <td className="px-4 py-3 font-semibold">{o.name}</td>
                    <td className="px-4 py-3 text-muted">{o.org || '—'}</td>
                    <td className="px-4 py-3 text-muted">{o.type}</td>
                    <td className="px-4 py-3"><span className={cn('chip', statusStyle[o.status])}>{o.status}</span></td>
                    <td className="px-4 py-3"><span className="inline-flex items-center gap-1.5 text-xs font-semibold"><span className={cn('h-2 w-2 rounded-full', priorityDot[o.priority])} />{o.priority}</span></td>
                    <td className={cn('px-4 py-3 text-xs font-semibold', days !== null && days < 0 && o.status === 'Interested' ? 'text-rose-500' : 'text-muted')}>{o.deadline ? fmtDate(o.deadline) : '—'}</td>
                    <td className="w-40 px-4 py-3"><div className="flex items-center gap-2"><ProgressBar value={pct(o.tasks)} className="flex-1" /><span className="w-8 text-right text-xs font-semibold text-muted">{o.tasks.filter((t) => t.done).length}/{o.tasks.length}</span></div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <OppDrawer id={openId} onClose={() => setOpenId(null)} />
    </>
  );
}

function OppCard({ o, onOpen, onDragStart, onDragEnd, dragging }: { o: Opportunity; onOpen: () => void; onDragStart: () => void; onDragEnd: () => void; dragging: boolean }) {
  const days = daysUntil(o.deadline);
  const late = days !== null && days < 0 && o.status === 'Interested';
  const p = pct(o.tasks);
  return (
    <div draggable onDragStart={onDragStart} onDragEnd={onDragEnd} onClick={onOpen} className={cn('card cursor-grab p-3 transition hover:-translate-y-0.5 hover:shadow-pop active:cursor-grabbing', dragging && 'opacity-40')}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-bold leading-snug">{o.name}</p>
        <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', priorityDot[o.priority])} title={`${o.priority} priority`} />
      </div>
      <p className="mt-0.5 text-xs text-muted">{o.org}</p>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <span className="chip bg-ink/[0.06] text-muted">{o.type}</span>
        {o.deadline && <span className={cn('chip', late ? 'bg-rose-500/10 text-rose-500' : (days ?? 99) <= 7 && (days ?? -1) >= 0 ? 'bg-amber-500/10 text-amber-600 dark:text-amber-300' : 'bg-ink/[0.06] text-muted')}><CalendarClock size={11} />{relDue(o.deadline)}</span>}
      </div>
      {o.tasks.length > 0 && (
        <div className="mt-3 flex items-center gap-2">
          <ProgressBar value={p} className="flex-1" />
          <span className="flex items-center gap-1 text-[11px] font-bold text-muted"><ListChecks size={12} />{o.tasks.filter((t) => t.done).length}/{o.tasks.length}</span>
        </div>
      )}
    </div>
  );
}

function OppDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { opportunities, update, remove } = useData();
  const { toggleOppTask } = useToggles();
  const toast = useToast();
  const o = opportunities.find((x) => x._id === id);
  const [d, setD] = useState<Opportunity | null>(null);
  const [tagText, setTagText] = useState('');
  const [newTask, setNewTask] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmDel, setConfirmDel] = useState(false);

  useEffect(() => {
    if (o && (!d || d._id !== o._id)) {
      setD(o);
      setTagText(o.tags.join(', '));
      setErrors({});
      setConfirmDel(false);
    }
  }, [o?._id]);

  // Checking tasks can auto-promote status; keep the draft in sync so Save never reverts it.
  useEffect(() => {
    if (o) setD((s) => (s && s._id === o._id ? { ...s, status: o.status, dateApplied: o.dateApplied } : s));
  }, [o?.status, o?.dateApplied]);

  if (!id || !o || !d) return null;
  const set =<K extends keyof Opportunity>(k: K, v: Opportunity[K]) => setD((s) => (s ? { ...s, [k]: v } : s));

  const save = () => {
    const e: Record<string, string> = {};
    if (!d.name.trim()) e.name = 'Name is required';
    if (d.url && !isUrl(d.url)) e.url = 'Enter a valid http(s) link';
    setErrors(e);
    if (Object.keys(e).length) return;
    const { tasks: _t, _id, createdAt, ...fields } = d;
    update('opportunities', o._id, { ...fields, name: d.name.trim(), tags: tagText.split(',').map((t) => t.trim()).filter(Boolean) });
    toast('Opportunity saved');
    onClose();
  };

  const addTask = () => {
    const title = newTask.trim();
    if (!title) return;
    update('opportunities', o._id, { tasks: [...o.tasks, { _id: uid(), title, done: false }] });
    setNewTask('');
  };

  const p = pct(o.tasks);

  return (
    <Drawer
      open
      onClose={onClose}
      title={o.name}
      footer={
        <>
          {confirmDel ? (
            <span className="flex items-center gap-2 text-sm">
              Delete this opportunity?
              <button className="btn !bg-rose-500 !text-white" onClick={() => { remove('opportunities', o._id); toast('Opportunity deleted', 'info'); onClose(); }}>Delete</button>
              <button className="btn-ghost" onClick={() => setConfirmDel(false)}>Keep</button>
            </span>
          ) : (
            <button className="btn-ghost hover:!text-rose-500" onClick={() => setConfirmDel(true)}><Trash2 size={15} /> Delete</button>
          )}
          <div className="flex gap-2">
            <button className="btn-ghost" onClick={onClose}>Close</button>
            <button className="btn-primary" onClick={save}>Save changes</button>
          </div>
        </>
      }
    >
      <div className="space-y-6">
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-bold">Action checklist</h3>
            <span className="text-xs font-bold text-muted">{p}%</span>
          </div>
          <ProgressBar value={p} className="mb-3" />
          {o.tasks.length === 0 && <p className="py-2 text-sm text-muted">No steps yet — add the first one below.</p>}
          {o.tasks.map((t) => (
            <CheckRow key={t._id} done={t.done} title={t.title} onToggle={() => toggleOppTask(o._id, t._id)} onRemove={() => update('opportunities', o._id, { tasks: o.tasks.filter((x) => x._id !== t._id) })} />
          ))}
          <div className="mt-2 flex gap-2">
            <input className="input" placeholder="Add a step… (Enter)" value={newTask} onChange={(e) => setNewTask(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addTask()} />
            <button className="btn-outline" onClick={addTask}><Plus size={15} /></button>
          </div>
          <p className="mt-2 text-xs text-muted">Finish every step on an “Interested” opportunity and it moves to <b>Applied</b> automatically.</p>
        </section>

        <section className="grid grid-cols-2 gap-3.5">
          <Field label="Name" error={errors.name} className="col-span-2"><input className="input" value={d.name} onChange={(e) => set('name', e.target.value)} /></Field>
          <Field label="Organization"><input className="input" value={d.org} onChange={(e) => set('org', e.target.value)} /></Field>
          <Field label="Type">
            <select className="input" value={d.type} onChange={(e) => set('type', e.target.value)}>{OPP_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
          </Field>
          <Field label="Status">
            <select className="input" value={d.status} onChange={(e) => set('status', e.target.value as OppStatus)}>{OPP_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
          </Field>
          <Field label="Priority">
            <select className="input" value={d.priority} onChange={(e) => set('priority', e.target.value as Opportunity['priority'])}>{PRIORITIES.map((s) => <option key={s}>{s}</option>)}</select>
          </Field>
          <Field label="Deadline"><input type="date" className="input" value={d.deadline} onChange={(e) => set('deadline', e.target.value)} /></Field>
          <Field label="Date applied"><input type="date" className="input" value={d.dateApplied} onChange={(e) => set('dateApplied', e.target.value)} /></Field>
          <Field label="Application URL" error={errors.url} className="col-span-2">
            <div className="flex gap-2">
              <input className="input" placeholder="https://" value={d.url} onChange={(e) => set('url', e.target.value)} />
              {d.url && isUrl(d.url) && <a href={d.url} target="_blank" rel="noreferrer" className="btn-outline" aria-label="Open link"><ExternalLink size={15} /></a>}
            </div>
          </Field>
          <Field label="Tags (comma separated)" className="col-span-2"><input className="input" value={tagText} onChange={(e) => setTagText(e.target.value)} placeholder="big-tech, summer" /></Field>
          <Field label="Notes" className="col-span-2"><textarea rows={4} className="input resize-none" value={d.notes} onChange={(e) => set('notes', e.target.value)} /></Field>
        </section>
      </div>
    </Drawer>
  );
}
