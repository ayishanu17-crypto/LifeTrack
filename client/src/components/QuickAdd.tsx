import { useEffect, useState } from 'react';
import { Briefcase, GraduationCap, Map, Target } from 'lucide-react';
import { Field, Modal } from './ui';
import { useUI, AddKind } from '../context/UIContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { LEARNING_TYPES, OPP_TYPES, PLAN_CATEGORIES } from '../lib/types';
import { cn, isUrl, parseLines, today } from '../lib/utils';

const TABS: { kind: AddKind; label: string; icon: typeof Map }[] = [
  { kind: 'opportunity', label: 'Opportunity', icon: Briefcase },
  { kind: 'learning', label: 'Course', icon: GraduationCap },
  { kind: 'goal', label: 'Goal', icon: Target },
  { kind: 'plan', label: 'Future plan', icon: Map },
];

const blank = { name: '', org: '', type: '', url: '', date: '', checklist: '', category: 'Career', description: '' };

export default function QuickAdd() {
  const { quickAdd, closeQuickAdd } = useUI();
  const { add } = useData();
  const toast = useToast();
  const [kind, setKind] = useState<AddKind>('opportunity');
  const [f, setF] = useState(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (quickAdd.open) {
      setKind(quickAdd.kind);
      setF(blank);
      setErrors({});
    }
  }, [quickAdd.open, quickAdd.kind]);

  const set = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!f.name.trim()) e.name = kind === 'goal' || kind === 'plan' ? 'Give it a title' : 'Name is required';
    if ((kind === 'opportunity' || kind === 'learning') && f.url && !isUrl(f.url)) e.url = 'Enter a valid http(s) link';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async () => {
    if (!validate()) return;
    setBusy(true);
    const name = f.name.trim();
    const items = parseLines(f.checklist);
    if (kind === 'opportunity') {
      await add('opportunities', { name, org: f.org.trim(), type: f.type || OPP_TYPES[0], url: f.url.trim(), deadline: f.date, dateApplied: '', status: 'Interested', priority: 'Medium', tasks: items, notes: '', tags: [] });
    } else if (kind === 'learning') {
      await add('learning', { name, provider: f.org.trim(), type: f.type || LEARNING_TYPES[0], link: f.url.trim(), modules: items, targetDate: f.date, progress: 0, status: 'Not Started', certificateLink: '', notes: '' });
    } else if (kind === 'goal') {
      await add('goals', { title: name, description: f.description.trim(), targetDate: f.date, milestones: items, status: 'Active' });
    } else {
      await add('plans', { title: name, description: f.description.trim(), targetMonth: f.date ? f.date.slice(0, 7) : '', category: f.category, status: f.date ? 'Planned' : 'Someday', completedAt: '' });
    }
    setBusy(false);
    toast(`${TABS.find((t) => t.kind === kind)!.label} added`);
    closeQuickAdd();
  };

  const checklistLabel = kind === 'opportunity' ? 'Checklist (one step per line)' : kind === 'learning' ? 'Modules (one per line)' : 'Milestones (one per line)';

  return (
    <Modal
      open={quickAdd.open}
      onClose={closeQuickAdd}
      title="Quick add"
      footer={
        <>
          <button className="btn-ghost" onClick={closeQuickAdd}>Cancel</button>
          <button className="btn-primary" onClick={submit} disabled={busy}>Add {TABS.find((t) => t.kind === kind)!.label.toLowerCase()}</button>
        </>
      }
    >
      <div className="mb-4 grid grid-cols-4 gap-1 rounded-xl bg-ink/[0.05] p-1">
        {TABS.map((t) => (
          <button key={t.kind} onClick={() => { setKind(t.kind); setErrors({}); }} className={cn('flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition', kind === t.kind ? 'bg-card text-accent shadow-card' : 'text-muted hover:text-ink')}>
            <t.icon size={14} /> <span className="hidden sm:inline">{t.label}</span>
          </button>
        ))}
      </div>

      <div className="space-y-3.5" onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT' && submit()}>
        <Field label={kind === 'goal' || kind === 'plan' ? 'Title' : 'Name'} error={errors.name}>
          <input autoFocus className="input" value={f.name} onChange={set('name')} placeholder={kind === 'opportunity' ? 'e.g. Software Engineering Intern' : kind === 'learning' ? 'e.g. Advanced React' : kind === 'goal' ? 'e.g. Land a summer internship' : 'e.g. Launch my portfolio'} />
        </Field>

        {(kind === 'opportunity' || kind === 'learning') && (
          <div className="grid grid-cols-2 gap-3">
            <Field label={kind === 'opportunity' ? 'Organization' : 'Provider'}>
              <input className="input" value={f.org} onChange={set('org')} />
            </Field>
            <Field label="Type">
              <select className="input" value={f.type || (kind === 'opportunity' ? OPP_TYPES[0] : LEARNING_TYPES[0])} onChange={set('type')}>
                {(kind === 'opportunity' ? OPP_TYPES : LEARNING_TYPES).map((t) => <option key={t}>{t}</option>)}
              </select>
            </Field>
          </div>
        )}

        {(kind === 'opportunity' || kind === 'learning') && (
          <Field label={kind === 'opportunity' ? 'Application URL' : 'Link'} error={errors.url}>
            <input className="input" value={f.url} onChange={set('url')} placeholder="https://" />
          </Field>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label={kind === 'opportunity' ? 'Deadline' : kind === 'plan' ? 'Target month' : 'Target date'}>
            <input type="date" className="input" min={kind === 'opportunity' ? undefined : today()} value={f.date} onChange={set('date')} />
          </Field>
          {kind === 'plan' && (
            <Field label="Category">
              <select className="input" value={f.category} onChange={set('category')}>
                {PLAN_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
          )}
        </div>

        {(kind === 'goal' || kind === 'plan') && (
          <Field label="Description">
            <textarea rows={2} className="input resize-none" value={f.description} onChange={set('description')} />
          </Field>
        )}

        {kind !== 'plan' && (
          <Field label={checklistLabel}>
            <textarea rows={4} className="input resize-none font-mono text-[13px]" value={f.checklist} onChange={set('checklist')} placeholder={kind === 'opportunity' ? 'Tailor resume\nPrepare cover letter\nSubmit portal form\nFollow up' : kind === 'learning' ? 'Section 1: Setup\nSection 2: Core concepts' : 'Apply to 10 companies\nPractice 15 problems'} />
          </Field>
        )}
        {kind === 'plan' && <p className="text-xs text-muted">Leave the month empty to park it under “Someday”.</p>}
      </div>
    </Modal>
  );
}
