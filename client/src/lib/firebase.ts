import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const env = import.meta.env;

/** Demo mode = no Firebase config (or forced). Data lives in localStorage and any login works. */
export const isDemo = !env.VITE_FIREBASE_API_KEY || env.VITE_DEMO_MODE === 'true';

export const firebaseApp = isDemo
  ? null
  : getApps()[0] ??
    initializeApp({
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      appId: env.VITE_FIREBASE_APP_ID,
    });

export const auth = firebaseApp ? getAuth(firebaseApp) : null;
