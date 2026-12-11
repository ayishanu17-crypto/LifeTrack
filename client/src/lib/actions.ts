import type { Goal, Learning, Opportunity, Reminder } from './types';
import { daysUntil } from './utils';

export interface ActionItem {
  key: string;
  kind: 'opportunity' | 'learning' | 'goal' | 'reminder';
  refId: string;
  itemId?: string; // checklist item id
  title: string;
  subtitle: string;
  due?: string;
  days: number | null;
}

const LIVE = ['Interested', 'Applied', 'Shortlisted', 'Assessment', 'Interview'];

/** Auto-surfaces the next concrete step from every module, most urgent first. */
export function buildActions(d: { opportunities: Opportunity[]; learning: Learning[]; goals: Goal[]; reminders: Reminder[] }): ActionItem[] {
  const out: ActionItem[] = [];

  for (const o of d.opportunities) {
    if (!LIVE.includes(o.status)) continue;
    const next = o.tasks.find((t) => !t.done);
    if (!next) continue;
    const days = daysUntil(o.deadline);
    const hot = o.status === 'Assessment' || o.status === 'Interview';
    if (hot || o.priority === 'High' || (days !== null && days <= 14)) {
      out.push({ key: `o-${o._id}-${next._id}`, kind: 'opportunity', refId: o._id, itemId: next._id, title: `${next.title} — ${o.org || o.name}`, subtitle: o.name, due: o.deadline, days: hot && (days === null || days < 0) ? 0 : days });
    }
  }

  for (const l of d.learning) {
    if (l.status === 'Completed') continue;
    const next = l.modules.find((m) => !m.done);
    if (!next) continue;
    const days = daysUntil(l.targetDate);
    if (days === null || days <= 21 || l.status === 'In Progress') {
      out.push({ key: `l-${l._id}-${next._id}`, kind: 'learning', refId: l._id, itemId: next._id, title: next.title, subtitle: l.name, due: l.targetDate, days });
    }
  }

  for (const g of d.goals) {
    if (g.status === 'Completed') continue;
    const next = g.milestones.find((m) => !m.done);
    if (!next) continue;
    const days = daysUntil(g.targetDate);
    if (days === null || days <= 45) {
      out.push({ key: `g-${g._id}-${next._id}`, kind: 'goal', refId: g._id, itemId: next._id, title: next.title, subtitle: `Goal · ${g.title}`, due: g.targetDate, days });
    }
  }

  for (const r of d.reminders) {
    if (r.done) continue;
    const days = daysUntil(r.date);
    if (days === null || days <= 7) out.push({ key: `r-${r._id}`, kind: 'reminder', refId: r._id, title: r.title, subtitle: 'Reminder', due: r.date, days });
  }

  return out.sort((a, b) => (a.days ?? 999) - (b.days ?? 999));
}
