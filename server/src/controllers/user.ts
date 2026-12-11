import { Response } from 'express';
import { AuthedRequest } from '../middleware/auth';
import { User } from '../models';

/** Upserts the signed-in user's profile and returns it. */
export async function me(req: any, res: Response) {
  const { uid, authUser } = req as AuthedRequest;
  const user = await User.findOneAndUpdate(
    { uid },
    { $set: { email: authUser?.email, displayName: authUser?.name, photoURL: authUser?.picture }, $setOnInsert: { uid } },
    { new: true, upsert: true }
  );
  res.json(user);
}
