'use client';
import type { Body, Db, Exercise, Item, Measurement, Plan, SetLog, Stats } from './store';
import { demo } from './demo-backend';
import { remote } from './supabase-backend';

/** `pending`: treinos guardados so neste aparelho. `offline`: a ultima tentativa de conexao falhou. */
export type Snapshot = { db: Db; actor: string | null; pending?: number; offline?: boolean; syncError?: string };
export type Backend = {
  /** `early` recebe a copia do aparelho, se houver, antes da resposta do servidor. */
  load(early?: (s: Snapshot) => void): Promise<Snapshot>;
  /** Tenta enviar os treinos guardados; devolve quantos faltam. */
  flush(): Promise<number>;
  invite(name: string, email: string): Promise<string>;
  cancelInvite(id: string): Promise<void>;
  // administracao
  inviteTrainer(name: string, email: string): Promise<string>;
  setTrainer(studentId: string, trainerId: string | null): Promise<void>;
  setAdmin(id: string, on: boolean): Promise<void>;
  removeTrainer(id: string): Promise<void>;
  renameOrg(name: string): Promise<void>;
  saveExercise(e: Exercise): Promise<void>;
  stats(): Promise<Stats>;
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
