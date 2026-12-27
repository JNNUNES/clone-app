'use client';
// Banco real. Quem garante o acesso sao as regras em supabase/migrations, nao este arquivo.
import { createClient, isAuthRetryableFetchError, type SupabaseClient } from '@supabase/supabase-js';
import type { Backend, Snapshot } from './backend';
import { notify } from './changes';
import * as offline from './offline';
import * as store from './store';
import { checkBody, checkExercise, checkMeasurement, checkOrgName, checkPlan, DbError, emptyDb, type Db, type Item, type Role } from './store';

let client: SupabaseClient | null = null;
export const supabase = () =>
  (client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!));

class OfflineError extends DbError {}
const NO_NET = 'Sem internet. Tente de novo quando a conexão voltar.';
/** So as mensagens escritas por nos (P0001) aparecem; as do banco mostram detalhes internos. */
const message = (e: { message: string; code?: string }) => (e.code === 'P0001' ? e.message
  : e.code === '23514' || e.code === '22001' ? 'Algum campo está grande demais ou inválido. Confira e tente de novo.'
  : `Não foi possível concluir. Tente de novo${e.code ? ` (código ${e.code})` : ''}.`);
/* eslint-disable @typescript-eslint/no-explicit-any */
export function ok<T = any>(res: { data: any; error: { message: string; code?: string } | null; status?: number }): T {
  if (res.error && (res.status === 0 || res.status! >= 502)) throw new OfflineError(NO_NET);
  if (res.error) throw new DbError(message(res.error));
  return res.data as T;
}
const within = <T>(ms: number, work: Promise<T>) =>
  Promise.race([work, new Promise<never>((_, no) => setTimeout(() => no(new OfflineError(NO_NET)), ms))]);

let stale = true; // a proxima leitura vai ao servidor
/** Depois de gravar algo direto no servidor. */
export const refresh = () => { stale = true; notify(); };
const rpc = async <T = void>(fn: string, args: object) => { const out = ok<T>(await supabase().rpc(fn, args)); refresh(); return out; };
const kg = (grams: number | null) => (grams === null ? null : grams / 1000);
const grams = (n: number | null) => (n === null ? null : Math.round(n * 1000));
const byPosition = (a: any, b: any) => a.position - b.position;

async function userId() {
  const { data, error } = await within(8000, supabase().auth.getSession());
  if (!data.session && error && isAuthRetryableFetchError(error)) throw new OfflineError(NO_NET); // token vencido, sem conexao para renovar
  return data.session?.user.id ?? null;
}

async function fetchAll(me: string): Promise<Db> {
  const empty = emptyDb();
  const q = supabase();
  const [orgs, members, profiles, links, invites, exercises, plans, sessions, notes, favorites, measurements, bodies] = (await Promise.all([
    q.from('organizations').select('id, name').order('created_at').limit(1),
    q.from('memberships').select('user_id, role'),
    q.from('profiles').select('id, name'),
    q.from('trainer_students').select('trainer_id, student_id').eq('status', 'active'),
    q.from('invites').select('id, role, trainer_id, name, email').is('accepted_at', null).gt('expires_at', new Date().toISOString()),
    q.from('exercises').select('id, org_id, name, muscles, equipment, instructions, archived_at').order('name'),
    q.from('plans').select('id, student_id, created_by, name, status, plan_days(id, name, position, weekday, plan_items(exercise_id, position, sets, reps, load_grams, rest_seconds))')
      .not('student_id', 'is', null).neq('status', 'archived').order('updated_at', { ascending: false }),
    q.from('sessions').select('id, student_id, day_id, day_name, items, started_at, finished_at, comment, rev, set_logs(exercise_id, set_number, reps, load_grams, status)')
      .order('started_at', { ascending: false }).limit(200),
    q.from('trainer_notes').select('id, trainer_id, student_id, body, created_at').order('created_at'),
    q.from('exercise_favorites').select('user_id, exercise_id'),
    q.from('measurements').select('id, student_id, measured_on, weight_grams, body_fat_pct, girths_mm').order('measured_on', { ascending: false }).limit(500),
    q.from('student_profiles').select('user_id, height_mm, weight_goal_grams'),
  ])).map((r) => ok<any[]>(r));

  const roleOf = (id: string): Role | null => {
    const roles = members.filter((m) => m.user_id === id).map((m) => m.role);
    if (roles.includes('trainer')) return 'trainer';
    if (roles.includes('student') || links.some((l) => l.student_id === id)) return 'student';
    return links.some((l) => l.trainer_id === id) ? 'trainer' : null;
  };
  const db: Db = {
    ...empty,
    org: orgs[0] ?? null,
    users: profiles.flatMap((p) => { const role = roleOf(p.id); return role ? [{ id: p.id, name: p.name, email: '', role, ...(members.some((m) => m.user_id === p.id && m.role === 'admin') && { admin: true }) }] : []; }),
    links: links.map((l) => ({ trainerId: l.trainer_id, studentId: l.student_id })),
    invites: invites.map((i) => ({ id: i.id, token: '', role: i.role, trainerId: i.trainer_id, name: i.name, email: i.email, acceptedAt: null })),
    exercises: exercises.map((e) => ({ id: e.id, name: e.name, muscles: e.muscles, equipment: e.equipment, instructions: e.instructions, ...(e.org_id && { own: true }), ...(e.archived_at && { archived: true }) })),
    plans: plans.map((p) => ({
      id: p.id, studentId: p.student_id, name: p.name, status: p.status, own: p.created_by === p.student_id,
      days: [...p.plan_days].sort(byPosition).map((d: any) => ({
        id: d.id, name: d.name, weekday: d.weekday,
        items: [...d.plan_items].sort(byPosition).map((i: any): Item => ({ exerciseId: i.exercise_id, sets: i.sets, reps: i.reps, loadKg: kg(i.load_grams), restSeconds: i.rest_seconds ?? 0 })),
      })),
    })),
    sessions: sessions.map((s) => ({
      id: s.id, studentId: s.student_id, dayId: s.day_id ?? '', dayName: s.day_name, items: s.items,
      startedAt: s.started_at, finishedAt: s.finished_at, comment: s.comment ?? '', rev: s.rev,
      logs: s.set_logs
        .map((l: any) => ({ exerciseId: l.exercise_id, setNumber: l.set_number, reps: l.reps, loadKg: kg(l.load_grams), status: l.status }))
        .sort((a: any, b: any) => a.exerciseId.localeCompare(b.exerciseId) || a.setNumber - b.setNumber),
    })),
    notes: notes.map((n) => ({ id: n.id, trainerId: n.trainer_id, studentId: n.student_id, body: n.body, createdAt: n.created_at })),
    favorites: favorites.map((f) => ({ userId: f.user_id, exerciseId: f.exercise_id })),
    measurements: measurements.map((m) => ({
      id: m.id, studentId: m.student_id, date: m.measured_on, weightKg: kg(m.weight_grams), bodyFatPct: m.body_fat_pct,
      girthsCm: Object.fromEntries(Object.entries(m.girths_mm as Record<string, number>).map(([k, v]) => [k, v / 10])),
    })),
    bodies: bodies.map((b) => ({ userId: b.user_id, heightCm: b.height_mm === null ? null : b.height_mm / 10, weightGoalKg: kg(b.weight_goal_grams) })),
  };
  return db;
}

let unreachable = false;
const touched = new Map<string, number>(); // treino -> quando mudou ou foi enviado, nesta aba
const snapshot = (me: string, local: offline.Local): Snapshot => {
  const list = Object.values(local.pending);
  return { db: local.db, actor: me, pending: list.length, offline: unreachable, syncError: list.find((p) => p.error)?.error };
};

async function load(early?: (s: Snapshot) => void): Promise<Snapshot> {
  const last = offline.lastUser(localStorage), copy = offline.read(localStorage, last);
  if (last && copy) {
    early?.(snapshot(last, copy));
    if (!stale && Date.now() - copy.at < 20_000) return snapshot(last, copy);
  }
  const start = performance.now();
  try {
    const me = await userId();
    if (last && last !== me) offline.lock(localStorage); // saiu ou entrou outra pessoa neste navegador
    if (!me) return { db: emptyDb(), actor: null };
    const fresh = await within(12_000, fetchAll(me));
    unreachable = false; stale = false;
    if (store.userById(fresh, me)?.role !== 'student') return { db: fresh, actor: me };
    const now = offline.read(localStorage, me); // pode ter mudado durante a leitura
    const local = { db: offline.merge(now, fresh, [...touched].filter(([, t]) => t >= start).map(([id]) => id)), at: Date.now(), pending: now?.pending ?? {} };
    offline.write(localStorage, me, local);
    if (Object.keys(local.pending).length) void sync();
    return snapshot(me, local);
  } catch (e) {
    const now = e instanceof OfflineError ? offline.read(localStorage, last) : null;
    if (!last || !now) throw e;
    unreachable = true;
    return snapshot(last, now);
  }
}

let running: Promise<void> | null = null;
const sync = () => (running ??= push().finally(() => { running = null; }));
async function push() {
  const me = offline.lastUser(localStorage), tried = new Set<string>();
  const next = () => Object.entries(offline.read(localStorage, me)?.pending ?? {}).find(([id, p]) => !tried.has(`${id}:${p.n}`));
  if (!me || !next()) return;
  try {
    if ((await userId()) !== me) return;
    for (let item = next(); item; item = next()) {
      const [id, { n, gone }] = item;
      tried.add(`${id}:${n}`);
      const s = offline.read(localStorage, me)!.db.sessions.find((x) => x.id === id);
      const signal = AbortSignal.timeout(12_000);
      try {
        const rev = gone || !s
          ? (ok(await supabase().from('sessions').delete().eq('id', id).is('finished_at', null).abortSignal(signal)), 1)
          : ok<number>(await supabase().rpc('sync_session', { doc: offline.toDoc(s), base: s.rev ?? 0, dev: deviceId() }).abortSignal(signal));
        if (!rev) stale = true;
        touched.set(id, performance.now());
        offline.sent(localStorage, me, id, n, { rev });
      } catch (e) {
        if (e instanceof OfflineError) throw e;
        offline.sent(localStorage, me, id, n, { error: (e as Error).message });
      }
    }
    unreachable = false;
  } catch { unreachable = true; }
  notify();
}
function deviceId() {
  let id = localStorage.getItem('if-app:aparelho');
  if (!id) localStorage.setItem('if-app:aparelho', (id = crypto.randomUUID()));
  return id;
}
/** Acao de treino: grava no aparelho, atualiza a tela e envia em segundo plano. */
function local(fn: (db: Db, me: string) => string): string {
  const me = offline.lastUser(localStorage);
  if (!me) throw new DbError('Entre de novo para continuar.');
  const id = offline.change(localStorage, me, (db) => fn(db, me));
  touched.set(id, performance.now());
  notify();
  void sync();
  return id;
}
if (typeof window !== 'undefined') {
  window.addEventListener('online', refresh);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); });
  setInterval(() => { if (document.visibilityState !== 'visible') return; if (unreachable) refresh(); else void sync(); }, 20_000);
}

const adminOrg = async () =>
  ok<{ org_id: string }>(await supabase().from('memberships').select('org_id').eq('user_id', await userId()).eq('role', 'admin').limit(1).single()).org_id;

export const remote: Backend = {
  load,
  invite: (name, email) => rpc<string>('create_invite', { student_name: name, student_email: email }),
  cancelInvite: (id) => rpc('cancel_invite', { invite: id }),
  inviteTrainer: (name, email) => rpc<string>('invite_trainer', { person_name: name, person_email: email }),
  setTrainer: (student, trainer) => rpc('set_trainer', { student, trainer }),
  setAdmin: (person, allow) => rpc('set_admin', { person, allow }),
  removeTrainer: (person) => rpc('remove_trainer', { person }),
  async renameOrg(name) {
    checkOrgName(name);
    ok(await supabase().from('organizations').update({ name: name.trim() }).eq('id', await adminOrg()));
    refresh();
  },
  async saveExercise(e) {
    const list = ok<any[]>(await supabase().from('exercises').select('id, name'));
    checkExercise({ ...emptyDb(), exercises: list as store.Exercise[] }, e);
    ok(await supabase().from('exercises').upsert({
      id: e.id, org_id: await adminOrg(), name: e.name.trim(), muscles: e.muscles, equipment: e.equipment, instructions: e.instructions.trim(),
      archived_at: e.archived ? new Date().toISOString() : null,
    }));
    refresh();
  },
  stats: async () => ok<store.Stats>(await supabase().rpc('org_stats')),
  async savePlan(plan) { checkPlan(plan); await rpc('save_plan', { plan }); },
  async deleteRoutine(id) { ok(await supabase().from('plans').delete().eq('id', id)); refresh(); },
  startSession: async (day) => local((db, me) => store.startSession(db, me, day)),
  startQuick: async (items) => local((db, me) => store.startQuick(db, me, items)),
  swapExercise: async (id, old, to) => { local((db, me) => { store.swapExercise(db, me, id, old, to); return id; }); },
  discardSession: async (id) => { local((db, me) => { store.discardSession(db, me, id); return id; }); },
  logSet: async (id, log) => { local((db, me) => { store.logSet(db, me, id, log); return id; }); },
  finishSession: async (id) => { local((db, me) => { store.finishSession(db, me, id); return id; }); },
  setComment: async (id, text) => { local((db, me) => { store.setComment(db, me, id, text); return id; }); },
  async flush() {
    await sync();
    return Object.keys(offline.read(localStorage, offline.lastUser(localStorage))?.pending ?? {}).length;
  },
  async addNote(studentId, body) {
    const me = await userId();
    const link = ok<{ org_id: string }>(await supabase().from('trainer_students').select('org_id').eq('trainer_id', me).eq('student_id', studentId).limit(1).single());
    ok(await supabase().from('trainer_notes').insert({ org_id: link.org_id, trainer_id: me, student_id: studentId, body: body.trim() }));
    refresh();
  },
  async setFavorite(exerciseId, on) {
    const row = { user_id: await userId(), exercise_id: exerciseId };
    ok(on ? await supabase().from('exercise_favorites').upsert(row, { ignoreDuplicates: true }) : await supabase().from('exercise_favorites').delete().match(row));
    refresh();
  },
  async saveMeasurement(m) {
    checkMeasurement(m);
    ok(await supabase().from('measurements').upsert({
      student_id: m.studentId, measured_on: m.date, weight_grams: grams(m.weightKg), body_fat_pct: m.bodyFatPct,
      girths_mm: Object.fromEntries(Object.entries(m.girthsCm).map(([k, v]) => [k, Math.round(v * 10)])),
    }, { onConflict: 'student_id,measured_on' }));
    refresh();
  },
  async deleteMeasurement(id) { ok(await supabase().from('measurements').delete().eq('id', id)); refresh(); },
  async saveBody(b) {
    checkBody(b);
    ok(await supabase().from('student_profiles').upsert({ user_id: b.userId, height_mm: b.heightCm === null ? null : Math.round(b.heightCm * 10), weight_goal_grams: grams(b.weightGoalKg) }));
    refresh();
  },
  async signOut() {
    const last = offline.lastUser(localStorage);
    if (last) offline.forget(localStorage, last);
    const { error } = await supabase().auth.signOut();
    if (error) await supabase().auth.signOut({ scope: 'local' }); // sem internet
    unreachable = false;
    refresh();
  },
};
