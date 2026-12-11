import { useCallback } from 'react';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { goalAfterToggle, learningAfterToggle, oppAfterToggle, today } from '../lib/utils';
import type { ActionItem } from '../lib/actions';

/** All checkbox side-effects live here so Dashboard, modules and Calendar behave identically. */
export function useToggles() {
  const { opportunities, learning, goals, reminders, update } = useData();
  const toast = useToast();

  const toggleOppTask = useCallback(
    (id: string, taskId: string) => {
      const o = opportunities.find((x) => x._id === id);
      if (!o) return;
      const { patch, note } = oppAfterToggle(o, taskId);
      update('opportunities', id, patch);
      if (note) toast(note);
    },
    [opportunities, update, toast]
  );

  const toggleModule = useCallback(
    (id: string, moduleId: string) => {
      const l = learning.find((x) => x._id === id);
      if (!l) return;
      const { patch, note } = learningAfterToggle(l, moduleId);
      update('learning', id, patch);
      if (note) toast(note);
    },
    [learning, update, toast]
  );

  const toggleMilestone = useCallback(
    (id: string, mid: string) => {
      const g = goals.find((x) => x._id === id);
      if (!g) return;
      const { patch, note } = goalAfterToggle(g, mid);
      update('goals', id, patch);
      if (note) toast(note);
    },
    [goals, update, toast]
  );

  const toggleReminder = useCallback(
    (id: string) => {
      const r = reminders.find((x) => x._id === id);
      if (r) update('reminders', id, { done: !r.done });
    },
    [reminders, update]
  );

  const completeAction = useCallback(
    (a: ActionItem) => {
      if (a.kind === 'opportunity') toggleOppTask(a.refId, a.itemId!);
      else if (a.kind === 'learning') toggleModule(a.refId, a.itemId!);
      else if (a.kind === 'goal') toggleMilestone(a.refId, a.itemId!);
      else toggleReminder(a.refId);
    },
    [toggleOppTask, toggleModule, toggleMilestone, toggleReminder]
  );

  /** One-click "mark complete" used by the calendar modal. */
  const completeEntity = useCallback(
    (kind: 'opportunity' | 'learning' | 'goal' | 'reminder', id: string) => {
      if (kind === 'opportunity') {
        const o = opportunities.find((x) => x._id === id);
        if (!o) return;
        update('opportunities', id, {
          tasks: o.tasks.map((t) => ({ ...t, done: true })),
          ...(o.status === 'Interested' ? { status: 'Applied' as const, dateApplied: o.dateApplied || today() } : {}),
        });
        toast(`"${o.name}" marked as done`);
      } else if (kind === 'learning') {
        const l = learning.find((x) => x._id === id);
        if (!l) return;
        update('learning', id, { modules: l.modules.map((m) => ({ ...m, done: true })), progress: 100, status: 'Completed' });
        toast(`${l.name} completed 🎓`);
      } else if (kind === 'goal') {
        const g = goals.find((x) => x._id === id);
        if (!g) return;
        update('goals', id, { milestones: g.milestones.map((m) => ({ ...m, done: true })), status: 'Completed' });
        toast(`Goal achieved: ${g.title} 🏆`);
      } else {
        toggleReminder(id);
      }
    },
    [opportunities, learning, goals, update, toast, toggleReminder]
  );

  return { toggleOppTask, toggleModule, toggleMilestone, toggleReminder, completeAction, completeEntity };
}
