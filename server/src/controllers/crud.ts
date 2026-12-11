import { Response } from 'express';
import { Model } from 'mongoose';
import { AuthedRequest } from '../middleware/auth';

const PROTECTED = ['_id', 'uid', '__v', 'createdAt', 'updatedAt'];

function sanitize(body: Record<string, unknown>) {
  const out: Record<string, unknown> = { ...body };
  PROTECTED.forEach((k) => delete out[k]);
  return out;
}

function fail(res: Response, err: any) {
  if (err?.name === 'ValidationError' || err?.name === 'CastError') {
    return res.status(400).json({ message: err.message });
  }
  console.error(err);
  return res.status(500).json({ message: 'Server error' });
}

/** Generic, strictly user-scoped CRUD controller. Every query includes `{ uid }`. */
export function crudController(Model: Model<any>) {
  return {
    list: async (req: any, res: Response) => {
      try {
        const { uid } = req as AuthedRequest;
        res.json(await Model.find({ uid }).sort({ createdAt: -1 }).lean());
      } catch (e) {
        fail(res, e);
      }
    },
    create: async (req: any, res: Response) => {
      try {
        const { uid } = req as AuthedRequest;
        const doc = await Model.create({ ...sanitize(req.body), uid });
        res.status(201).json(doc);
      } catch (e) {
        fail(res, e);
      }
    },
    update: async (req: any, res: Response) => {
      try {
        const { uid } = req as AuthedRequest;
        const doc = await Model.findOneAndUpdate({ _id: req.params.id, uid }, sanitize(req.body), {
          new: true,
          runValidators: true,
        });
        if (!doc) return res.status(404).json({ message: 'Not found' });
        res.json(doc);
      } catch (e) {
        fail(res, e);
      }
    },
    remove: async (req: any, res: Response) => {
      try {
        const { uid } = req as AuthedRequest;
        const doc = await Model.findOneAndDelete({ _id: req.params.id, uid });
        if (!doc) return res.status(404).json({ message: 'Not found' });
        res.json({ ok: true });
      } catch (e) {
        fail(res, e);
      }
    },
  };
}
