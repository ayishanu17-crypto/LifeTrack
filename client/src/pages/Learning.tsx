import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Award, ChevronDown, ExternalLink, GraduationCap, Pencil, Plus, Trash2 } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { useUI } from '../context/UIContext';
import { useToggles } from '../hooks/useToggles';
import { LEARNING_TYPES, type Learning } from '../lib/types';
import { cn, daysUntil, fmtDate, isUrl, pct, relDue, uid } from '../lib/utils';
import { CheckRow, Drawer, EmptyState, Field, PageHeader, PageSkeleton, ProgressBar } from '../components/ui';

const FILTERS = ['All', 'In Progress', 'Not Started', 'Completed'] as const;
const statusTone: Record<string, string> = {
  'Not Started': 'bg-ink/[0.06] text-muted',
  'In Progress': 'bg-blue-500/10 text-blue-600 dark:text-blue-300',
  Completed: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
};

export default function LearningPage() {
  const { learning, loading, update } = useData();
  const { openQuickAdd } = useUI();
  const { toggleModule } = useToggles();
  const loc = useLocation();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [editId, setEditId] = useState<string | null>(null);

  useEffect(() => {
    const id = (loc.state as any)?.openId;
    if (id) setExpanded((e) => ({ ...e, [id]: true }));
  }, [loc.state]);

  if (loading) return <PageSkeleton />;
  const list = learning.filter((l) => filter === 'All' || l.status === filter);
  const avg = learning.length ? Math.round(learning.reduce((s, l) => s + l.progress, 0) / learning.length) : 0;

  return (
    <>
      <PageHeader
        title="Learning"
        subtitle={learning.length ? `${learning.filter((l) => l.status === 'Completed').length} of ${learning.length} completed · ${avg}% average progress` : 'Courses, certifications, bootcamps and workshops'}
        actions={<button className="btn-primary" onClick={() => openQuickAdd('learning')}><Plus size={16} /> New course</button>}
      />

      <div className="mb-4 flex gap-1 overflow-x-auto">
        {FILTERS.map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={cn('shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold transition', filter === f ? 'bg-soft text-accent' : 'text-muted hover:bg-ink/5 hover:text-ink')}>
            {f} <span className="ml-1 opacity-60">{f === 'All' ? learning.length : learning.filter((l) => l.status === f).length}</span>
          </button>
        ))}
      </div>

      {learning.length === 0 ? (
        <EmptyState icon={GraduationCap} title="Nothing in your learning queue" hint="Add a course and break it into modules — progress updates as you tick them off." action={<button className="btn-primary" onClick={() => openQuickAdd('learning')}><Plus size={16} /> Add course</button>} />
      ) : list.length === 0 ? (
        <EmptyState icon={GraduationCap} title={`No ${filter.toLowerCase()} courses`} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((l) => {
            const open = !!expanded[l._id];
            const days = daysUntil(l.targetDate);
            const done = l.modules.filter((m) => m.done).length;
            return (
              <article key={l._id} className="card p-5 transition hover:shadow-pop">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="chip bg-soft text-accent">{l.type}</span>
                      <span className={cn('chip', statusTone[l.status])}>{l.status}</span>
                    </div>
                    <h3 className="truncate text-base font-bold">{l.name}</h3>
                    <p className="text-sm text-muted">{l.provider}</p>
                  </div>
                  <div className="flex shrink-0 gap-0.5">
                    {l.certificateLink && <a href={l.certificateLink} target="_blank" rel="noreferrer" className="btn-ghost !p-2 text-emerald-500" title="Certificate"><Award size={16} /></a>}
                    {l.link && <a href={l.link} target="_blank" rel="noreferrer" className="btn-ghost !p-2" title="Open course"><ExternalLink size={16} /></a>}
                    <button className="btn-ghost !p-2" onClick={() => setEditId(l._id)} aria-label="Edit"><Pencil size={16} /></button>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-3">
                  <ProgressBar value={l.progress} className="h-2 flex-1" />
                  <span className="w-10 text-right text-sm font-extrabold tabular-nums">{l.progress}%</span>
                </div>
                <div className="mt-1.5 flex justify-between text-xs text-muted">
                  <span>{done}/{l.modules.length} modules</span>
                  {l.targetDate && l.status !== 'Completed' && <span className={cn(days !== null && days < 0 && 'font-semibold text-rose-500')}>Target {relDue(l.targetDate)}</span>}
                </div>

                <button onClick={() => setExpanded((e) => ({ ...e, [l._id]: !open }))} className="mt-3 flex w-full items-center justify-between rounded-lg px-1 py-1.5 text-xs font-bold uppercase tracking-wide text-muted transition hover:bg-ink/5">
                  Syllabus <ChevronDown size={15} className={cn('transition', open && 'rotate-180')} />
                </button>
                {open && (
                  <div className="mt-1 animate-fadeIn">
                    {l.modules.length === 0 && <p className="py-2 text-sm text-muted">No modules yet. Edit the course to add some.</p>}
                    {l.modules.map((m) => <CheckRow key={m._id} done={m.done} title={m.title} onToggle={() => toggleModule(l._id, m._id)} />)}
                  </div>
                )}
                {!open && l.modules.find((m) => !m.done) && (
                  <p className="mt-1 truncate px-1 text-xs text-muted">Up next: <span className="font-semibold text-ink">{l.modules.find((m) => !m.done)!.title}</span></p>
                )}
              </article>
            );
          })}
        </div>
      )}

      <LearningDrawer id={editId} onClose={() => setEditId(null)} />
    </>
  );
}

function LearningDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { learning, update, remove } = useData();
  const toast = useToast();
  const l = learning.find((x) => x._id === id);
  const [d, setD] = useState<Learning | null>(null);
  const [newMod, setNewMod] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmDel, setConfirmDel] = useState(false);

  useEffect(() => {
    if (l && (!d || d._id !== l._id)) {
      setD(l);
      setErrors({});
      setConfirmDel(false);
    }
  }, [l?._id]);
  useEffect(() => {
    if (l) setD((s) => (s && s._id === l._id ? { ...s, status: l.status, progress: l.progress } : s));
  }, [l?.status, l?.progress]);

  if (!id || !l || !d) return null;
  const set = <K extends keyof Learning>(k: K, v: Learning[K]) => setD((s) => (s ? { ...s, [k]: v } : s));

  const save = () => {
    const e: Record<string, string> = {};
    if (!d.name.trim()) e.name = 'Name is required';
    if (d.link && !isUrl(d.link)) e.link = 'Enter a valid http(s) link';
    if (d.certificateLink && !isUrl(d.certificateLink)) e.cert = 'Enter a valid http(s) link';
    setErrors(e);
    if (Object.keys(e).length) return;
    const { modules: _m, _id, createdAt, progress: _p, ...fields } = d;
    update('learning', l._id, { ...fields, name: d.name.trim() });
    toast('Course saved');
    onClose();
  };

  const syncModules = (modules: Learning['modules']) => {
    const progress = pct(modules);
    update('learning', l._id, { modules, progress, status: progress === 100 ? 'Completed' : progress > 0 ? 'In Progress' : l.status === 'Completed' ? 'In Progress' : l.status });
  };
  const addMod = () => {
    const title = newMod.trim();
    if (!title) return;
    syncModules([...l.modules, { _id: uid(), title, done: false }]);
    setNewMod('');
  };

  return (
    <Drawer
      open
      onClose={onClose}
      title="Edit course"
      footer={
        <>
          {confirmDel ? (
            <span className="flex items-center gap-2 text-sm">Delete course?
              <button className="btn !bg-rose-500 !text-white" onClick={() => { remove('learning', l._id); toast('Course deleted', 'info'); onClose(); }}>Delete</button>
              <button className="btn-ghost" onClick={() => setConfirmDel(false)}>Keep</button>
            </span>
          ) : (
            <button className="btn-ghost hover:!text-rose-500" onClick={() => setConfirmDel(true)}><Trash2 size={15} /> Delete</button>
          )}
          <div className="flex gap-2"><button className="btn-ghost" onClick={onClose}>Close</button><button className="btn-primary" onClick={save}>Save changes</button></div>
        </>
      }
    >
      <div className="space-y-6">
        <section>
          <div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-bold">Modules</h3><span className="text-xs font-bold text-muted">{l.progress}%</span></div>
          <ProgressBar value={l.progress} className="mb-3" />
          {l.modules.map((m) => (
            <CheckRow key={m._id} done={m.done} title={m.title} onToggle={() => syncModules(l.modules.map((x) => (x._id === m._id ? { ...x, done: !x.done } : x)))} onRemove={() => syncModules(l.modules.filter((x) => x._id !== m._id))} />
          ))}
          <div className="mt-2 flex gap-2">
            <input className="input" placeholder="Add a module… (Enter)" value={newMod} onChange={(e) => setNewMod(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addMod()} />
            <button className="btn-outline" onClick={addMod}><Plus size={15} /></button>
          </div>
        </section>
        <section className="grid grid-cols-2 gap-3.5">
          <Field label="Name" error={errors.name} className="col-span-2"><input className="input" value={d.name} onChange={(e) => set('name', e.target.value)} /></Field>
          <Field label="Provider"><input className="input" value={d.provider} onChange={(e) => set('provider', e.target.value)} /></Field>
          <Field label="Type"><select className="input" value={d.type} onChange={(e) => set('type', e.target.value)}>{LEARNING_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Target completion"><input type="date" className="input" value={d.targetDate} onChange={(e) => set('targetDate', e.target.value)} /></Field>
          <Field label="Status"><input className="input opacity-70" value={l.status} readOnly title="Updates automatically from your modules" /></Field>
          <Field label="Course link" error={errors.link} className="col-span-2"><input className="input" placeholder="https://" value={d.link} onChange={(e) => set('link', e.target.value)} /></Field>
          <Field label="Certificate link" error={errors.cert} className="col-span-2"><input className="input" placeholder="https://" value={d.certificateLink} onChange={(e) => set('certificateLink', e.target.value)} /></Field>
          <Field label="Notes" className="col-span-2"><textarea rows={4} className="input resize-none" value={d.notes} onChange={(e) => set('notes', e.target.value)} /></Field>
        </section>
      </div>
    </Drawer>
  );
}
