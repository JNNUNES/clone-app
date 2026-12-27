'use client';
import type { Backend } from './backend';
import { notify } from './changes';
import * as s from './store';

const KEY = 'demo-db-2', ACTOR = 'demo-actor';

function read(): s.Db {
  const fresh = s.seed();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const db = JSON.parse(raw) as s.Db;
      return { ...fresh, ...db, exercises: [...fresh.exercises, ...db.exercises.filter((e) => e.own)] };
    }
  } catch {}
  return fresh;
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
  cancelInvite: async (id) => mutate((db, me) => s.cancelInvite(db, me, id)),
  inviteTrainer: async (name, email) => mutate((db, me) => s.inviteTrainer(db, me, name, email)),
  setTrainer: async (student, trainer) => mutate((db, me) => s.setTrainer(db, me, student, trainer)),
  setAdmin: async (id, on) => mutate((db, me) => s.setAdmin(db, me, id, on)),
  removeTrainer: async (id) => mutate((db, me) => s.removeTrainer(db, me, id)),
  renameOrg: async (name) => mutate((db, me) => s.renameOrg(db, me, name)),
  saveExercise: async (e) => mutate((db, me) => s.saveExercise(db, me, e)),
  stats: async () => s.stats(read(), sessionStorage.getItem(ACTOR) ?? ''),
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
