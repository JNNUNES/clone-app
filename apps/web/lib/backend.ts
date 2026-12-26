'use client';
import type { Body, Db, Item, Measurement, Plan, SetLog } from './store';
import { demo } from './demo-backend';
import { remote } from './supabase-backend';

export type Snapshot = { db: Db; actor: string | null };
export type Backend = {
  load(): Promise<Snapshot>;
  invite(name: string, email: string): Promise<string>;
  savePlan(plan: Plan): Promise<void>;
  deleteRoutine(id: string): Promise<void>;
  startSession(dayId: string): Promise<string>;
  startQuick(items: Item[]): Promise<string>;
  swapExercise(sessionId: string, oldId: string, to: Item): Promise<void>;
  discardSession(sessionId: string): Promise<void>;
  logSet(sessionId: string, log: SetLog): Promise<void>;
  finishSession(sessionId: string): Promise<void>;
  setComment(sessionId: string, comment: string): Promise<void>;
  addNote(studentId: string, body: string): Promise<void>;
  setFavorite(exerciseId: string, on: boolean): Promise<void>;
  saveMeasurement(m: Measurement): Promise<void>;
  deleteMeasurement(id: string): Promise<void>;
  saveBody(b: Body): Promise<void>;
  signOut(): Promise<void>;
};

export const isDemo = !process.env.NEXT_PUBLIC_SUPABASE_URL;
export const backend: Backend = isDemo ? demo : remote;
