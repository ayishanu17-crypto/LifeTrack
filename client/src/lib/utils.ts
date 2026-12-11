import type { CheckItem, Goal, Learning, Opportunity, OppStatus } from './types';

export const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/* ------------------------------- date helpers ------------------------------ */
const pad = (n: number) => String(n).padStart(2, '0');
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => toISO(new Date());
export const addDays = (n: number, from = new Date()) => {
  const d = new Date(from);
  d.setDate(d.getDate() + n);
  return toISO(d);
};
export const parseISO = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
export const daysUntil = (s?: string) => {
  if (!s) return null;
  const a = parseISO(today());
  const b = parseISO(s.length === 7 ? `${s}-01` : s);
  return Math.round((b.getTime() - a.getTime()) / 86400000);
};
export const fmtDate = (s?: string) =>
  s ? parseISO(s).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: parseISO(s).getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined }) : '—';
export const fmtMonth = (s: string) => parseISO(`${s}-01`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
export const relDue = (s?: string) => {
  const d = daysUntil(s);
  if (d === null) return '';
  if (d < 0) return `${Math.abs(d)}d overdue`;
  if (d === 0) return 'Today';
  if (d === 1) return 'Tomorrow';
  if (d <= 14) return `in ${d}d`;
  return fmtDate(s);
};

/* ------------------------------ checklist logic ----------------------------- */
export const pct = (items: CheckItem[]) => (items.length ? Math.round((items.filter((i) => i.done).length / items.length) * 100) : 0);
export const toggleItem = (items: CheckItem[], id: string) => items.map((i) => (i._id === id ? { ...i, done: !i.done } : i));
export const parseLines = (text: string): CheckItem[] =>
  text
    .split('\n')
    .map((l) => l.replace(/^\s*(?:[-*•]|\[[ xX]?\])\s*/, '').trim())
    .filter(Boolean)
    .map((title) => ({ _id: uid(), title, done: false }));

/** Patch for an opportunity after a task is toggled. Finishing every task on an
 *  "Interested" opportunity promotes it to "Applied" and stamps the date. */
export function oppAfterToggle(o: Opportunity, taskId: string): { patch: Partial<Opportunity>; note?: string } {
  const tasks = toggleItem(o.tasks, taskId);
  const patch: Partial<Opportunity> = { tasks };
  let note: string | undefined;
  if (tasks.length && tasks.every((t) => t.done) && o.status === 'Interested') {
    patch.status = 'Applied';
    patch.dateApplied = o.dateApplied || today();
    note = `All steps done — "${o.name}" moved to Applied 🎉`;
  }
  // Un-ticking never demotes a status automatically: the user stays in control of the pipeline.
  return { patch, note };
}

export function learningAfterToggle(l: Learning, moduleId: string): { patch: Partial<Learning>; note?: string } {
  const modules = toggleItem(l.modules, moduleId);
  const progress = pct(modules);
  const status = progress === 100 ? 'Completed' : progress === 0 ? (l.status === 'Completed' ? 'In Progress' : l.status === 'In Progress' ? 'In Progress' : 'Not Started') : 'In Progress';
  return { patch: { modules, progress, status }, note: progress === 100 && l.status !== 'Completed' ? `Course complete: ${l.name} 🎓` : undefined };
}

export function goalAfterToggle(g: Goal, id: string): { patch: Partial<Goal>; note?: string } {
  const milestones = toggleItem(g.milestones, id);
  const all = milestones.length > 0 && milestones.every((m) => m.done);
  return { patch: { milestones, status: all ? 'Completed' : 'Active' }, note: all && g.status !== 'Completed' ? `Goal achieved: ${g.title} 🏆` : undefined };
}

export const ACTIVE_OPP: OppStatus[] = ['Interested', 'Applied', 'Shortlisted', 'Assessment', 'Interview'];

export const statusStyle: Record<string, string> = {
  Interested: 'bg-ink/[0.06] text-muted',
  Applied: 'bg-blue-500/10 text-blue-600 dark:text-blue-300',
  Shortlisted: 'bg-violet-500/10 text-violet-600 dark:text-violet-300',
  Assessment: 'bg-amber-500/10 text-amber-600 dark:text-amber-300',
  Interview: 'bg-orange-500/10 text-orange-600 dark:text-orange-300',
  Selected: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
  Rejected: 'bg-rose-500/10 text-rose-600 dark:text-rose-300',
};
export const priorityDot: Record<string, string> = { High: 'bg-rose-500', Medium: 'bg-amber-500', Low: 'bg-emerald-500' };

export const isUrl = (s: string) => {
  try {
    const u = new URL(s);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};
