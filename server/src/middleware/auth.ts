import { Request, Response, NextFunction } from 'express';
import admin from 'firebase-admin';

export interface AuthedRequest extends Request {
  uid: string;
  authUser?: { email?: string; name?: string; picture?: string };
}

let initialised = false;
function init() {
  if (initialised || admin.apps.length) return;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (raw) {
    admin.initializeApp({ credential: admin.credential.cert(JSON.parse(raw)) });
  } else {
    admin.initializeApp(); // application default credentials
  }
  initialised = true;
}

/** Verifies the Firebase ID token and attaches `req.uid`. Every query downstream is scoped to this uid. */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const r = req as AuthedRequest;
  if (process.env.AUTH_DISABLED === 'true') {
    r.uid = 'dev-user';
    r.authUser = { email: 'dev@lifetrack.local', name: 'Dev User' };
    return next();
  }
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return res.status(401).json({ message: 'Missing auth token' });
  try {
    init();
    const decoded = await admin.auth().verifyIdToken(token);
    r.uid = decoded.uid;
    r.authUser = { email: decoded.email, name: decoded.name, picture: decoded.picture };
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
}
