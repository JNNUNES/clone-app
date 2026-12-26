'use client';
import type { Backend } from './backend';
import { notify } from './changes';
import * as s from './store';

const KEY = 'demo-db', ACTOR = 'demo-actor';

function read(): s.Db {
  try { const raw = localStorage.getItem(KEY); if (raw) return { ...s.seed(), ...(JSON.parse(raw) as s.Db), exercises: s.seed().exercises }; } catch {}
  return s.seed();
}
export function mutate<T>(fn: (db: s.Db, actor: string) => T): T {
  const db = read();
  const out = fn(db, sessionStorage.getItem(ACTOR) ?? '');
  localStorage.setItem(KEY, JSON.stringify(db));
  notify();
  return out;
}
export function setActor(id: string | null) {
  if (id) sessionStorage.setItem(ACTOR, id); else sessionStorage.removeItem(ACTOR);
  notify();
}
export function resetDemo() { localStorage.removeItem(KEY); setActor(null); }

export const demo: Backend = {
  load: async () => ({ db: read(), actor: sessionStorage.getItem(ACTOR) }),
  flush: async () => 0,
  invite: async (name, email) => mutate((db, me) => s.invite(db, me, name, email)),
  savePlan: async (plan) => mutate((db, me) => s.savePlan(db, me, plan)),
  deleteRoutine: async (id) => mutate((db, me) => s.deleteRoutine(db, me, id)),
  startSession: async (dayId) => mutate((db, me) => s.startSession(db, me, dayId)),
  startQuick: async (items) => mutate((db, me) => s.startQuick(db, me, items)),
  swapExercise: async (id, old, to) => mutate((db, me) => s.swapExercise(db, me, id, old, to)),
  discardSession: async (id) => mutate((db, me) => s.discardSession(db, me, id)),
  logSet: async (id, log) => mutate((db, me) => s.logSet(db, me, id, log)),
  finishSession: async (id) => mutate((db, me) => s.finishSession(db, me, id)),
  setComment: async (id, text) => mutate((db, me) => s.setComment(db, me, id, text)),
  addNote: async (student, body) => mutate((db, me) => s.addNote(db, me, student, body)),
  setFavorite: async (id, on) => mutate((db, me) => s.setFavorite(db, me, id, on)),
  saveMeasurement: async (m) => mutate((db, me) => s.saveMeasurement(db, me, m)),
  deleteMeasurement: async (id) => mutate((db, me) => s.deleteMeasurement(db, me, id)),
  saveBody: async (b) => mutate((db, me) => s.saveBody(db, me, b)),
  signOut: async () => setActor(null),
};
