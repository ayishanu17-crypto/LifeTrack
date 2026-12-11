import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { crudController } from '../controllers/crud';
import { me } from '../controllers/user';
import { Opportunity, Learning, FuturePlan, Goal, Reminder } from '../models';

const router = Router();
router.get('/health', (_req, res) => res.json({ ok: true }));
router.use(requireAuth);
router.get('/me', me);

const resources: Record<string, any> = {
  opportunities: Opportunity,
  learning: Learning,
  plans: FuturePlan,
  goals: Goal,
  reminders: Reminder,
};

for (const [path, Model] of Object.entries(resources)) {
  const c = crudController(Model);
  router.get(`/${path}`, c.list);
  router.post(`/${path}`, c.create);
  router.put(`/${path}/:id`, c.update);
  router.delete(`/${path}/:id`, c.remove);
}

export default router;
