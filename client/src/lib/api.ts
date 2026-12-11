import axios from 'axios';
import { auth, isDemo } from './firebase';
import { buildDemoData } from './demoData';
import { COLLECTION_NAMES, type CollectionName, type Collections } from './types';
import { uid } from './utils';

/* ------------------------------ real REST API ------------------------------ */
const http = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });
http.interceptors.request.use(async (config) => {
  const token = await auth?.currentUser?.getIdToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/* ------------------------------- demo storage ------------------------------ */
const key = (name: string) => `lifetrack:demo:${name}`;
const read = <T,>(name: CollectionName): T[] => {
  try {
    return JSON.parse(localStorage.getItem(key(name)) || '[]');
  } catch {
    return [];
  }
};
const write = (name: CollectionName, rows: unknown[]) => localStorage.setItem(key(name), JSON.stringify(rows));
const delay = <T,>(v: T, ms = 220) => new Promise<T>((r) => setTimeout(() => r(v), ms));

function seedDemoIfNeeded() {
  if (localStorage.getItem('lifetrack:demo:seeded')) return;
  const data = buildDemoData();
  COLLECTION_NAMES.forEach((n) => write(n, (data[n] as any[]).map((r) => ({ ...r, _id: uid(), createdAt: new Date().toISOString() }))));
  localStorage.setItem('lifetrack:demo:seeded', '1');
}

export function resetDemo() {
  COLLECTION_NAMES.forEach((n) => localStorage.removeItem(key(n)));
  localStorage.removeItem('lifetrack:demo:seeded');
}

/* ------------------------------ unified client ----------------------------- */
export const api = {
  async list<K extends CollectionName>(name: K): Promise<Collections[K][]> {
    if (isDemo) {
      seedDemoIfNeeded();
      return delay(read<Collections[K]>(name));
    }
    return (await http.get(`/${name}`)).data;
  },
  async create<K extends CollectionName>(name: K, body: Omit<Collections[K], '_id'>): Promise<Collections[K]> {
    if (isDemo) {
      const row = { ...body, _id: uid(), createdAt: new Date().toISOString() } as Collections[K];
      write(name, [row, ...read(name)]);
      return delay(row, 80);
    }
    return (await http.post(`/${name}`, body)).data;
  },
  async update<K extends CollectionName>(name: K, id: string, patch: Partial<Collections[K]>): Promise<Collections[K]> {
    if (isDemo) {
      let updated: any;
      write(name, read<any>(name).map((r) => (r._id === id ? (updated = { ...r, ...patch }) : r)));
      return delay(updated, 40);
    }
    return (await http.put(`/${name}/${id}`, patch)).data;
  },
  async remove(name: CollectionName, id: string): Promise<void> {
    if (isDemo) {
      write(name, read<any>(name).filter((r) => r._id !== id));
      return delay(undefined, 40);
    }
    await http.delete(`/${name}/${id}`);
  },
  async me() {
    if (!isDemo) await http.get('/me').catch(() => undefined);
  },
};
