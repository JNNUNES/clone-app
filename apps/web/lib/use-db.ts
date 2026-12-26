'use client';
import { useCallback, useEffect, useState } from 'react';
import { type Db, seed } from './store';

const KEY = 'demo-db', ACTOR = 'demo-actor', EVENT = 'demo-change';

export function read(): Db {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw) as Db; } catch {}
  return seed();
}
export function mutate<T>(fn: (db: Db) => T): T {
  const db = read();
  const out = fn(db);
  localStorage.setItem(KEY, JSON.stringify(db));
  window.dispatchEvent(new Event(EVENT));
  return out;
}
export function setActor(id: string | null) {
  if (id) sessionStorage.setItem(ACTOR, id); else sessionStorage.removeItem(ACTOR);
  window.dispatchEvent(new Event(EVENT));
}
export function resetDemo() { localStorage.removeItem(KEY); setActor(null); }

/** null enquanto carrega (o HTML do servidor nao conhece o navegador). */
export function useDb() {
  const [state, setState] = useState<{ db: Db; actor: string | null } | null>(null);
  const load = useCallback(() => setState({ db: read(), actor: sessionStorage.getItem(ACTOR) }), []);
  useEffect(() => {
    load();
    window.addEventListener(EVENT, load);
    window.addEventListener('storage', load);
    return () => { window.removeEventListener(EVENT, load); window.removeEventListener('storage', load); };
  }, [load]);
  return state;
}
