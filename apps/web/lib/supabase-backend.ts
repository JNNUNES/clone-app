'use client';
// Banco real. Quem garante o acesso sao as regras em supabase/migrations, nao este arquivo.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Backend } from './backend';
import { notify } from './changes';
import { checkBody, checkMeasurement, checkPlan, DbError, emptyDb, type Db, type Item, type Role } from './store';

let client: SupabaseClient | null = null;
export const supabase = () =>
  (client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!));

/* eslint-disable @typescript-eslint/no-explicit-any */
export function ok<T = any>(res: { data: any; error: { message: string; code?: string } | null }): T {
  if (res.error) throw new DbError(res.error.code === 'P0001' ? res.error.message : `Não foi possível concluir (${res.error.message}).`);
  return res.data as T;
}
const rpc = async <T = void>(fn: string, args: object) => { const out = ok<T>(await supabase().rpc(fn, args)); notify(); return out; };
const kg = (grams: number | null) => (grams === null ? null : grams / 1000);
const grams = (n: number | null) => (n === null ? null : Math.round(n * 1000));
const byPosition = (a: any, b: any) => a.position - b.position;

async function userId() {
  const { data } = await supabase().auth.getSession();
  return data.session?.user.id ?? null;
}

async function load() {
  const empty = emptyDb();
  const me = await userId();
  if (!me) return { db: empty, actor: null };
  const q = supabase();
  const [members, profiles, links, invites, exercises, plans, sessions, notes, favorites, measurements, bodies] = (await Promise.all([
    q.from('memberships').select('user_id, role'),
    q.from('profiles').select('id, name'),
    q.from('trainer_students').select('trainer_id, student_id').eq('status', 'active'),
    q.from('invites').select('trainer_id, name, email').is('accepted_at', null).gt('expires_at', new Date().toISOString()),
    q.from('exercises').select('id, name, muscles, equipment, instructions').order('name'),
    q.from('plans').select('id, student_id, created_by, name, status, plan_days(id, name, position, weekday, plan_items(exercise_id, position, sets, reps, load_grams, rest_seconds))')
      .not('student_id', 'is', null).neq('status', 'archived').order('updated_at', { ascending: false }),
    q.from('sessions').select('id, student_id, day_id, day_name, items, started_at, finished_at, comment, set_logs(exercise_id, set_number, reps, load_grams, status)')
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
    users: profiles.flatMap((p) => { const role = roleOf(p.id); return role ? [{ id: p.id, name: p.name, email: '', role }] : []; }),
    links: links.map((l) => ({ trainerId: l.trainer_id, studentId: l.student_id })),
    invites: invites.map((i) => ({ token: '', trainerId: i.trainer_id, name: i.name, email: i.email, acceptedAt: null })),
    exercises: exercises.map((e) => ({ id: e.id, name: e.name, muscles: e.muscles, equipment: e.equipment, instructions: e.instructions })),
    plans: plans.map((p) => ({
      id: p.id, studentId: p.student_id, name: p.name, status: p.status, own: p.created_by === p.student_id,
      days: [...p.plan_days].sort(byPosition).map((d: any) => ({
        id: d.id, name: d.name, weekday: d.weekday,
        items: [...d.plan_items].sort(byPosition).map((i: any): Item => ({ exerciseId: i.exercise_id, sets: i.sets, reps: i.reps, loadKg: kg(i.load_grams), restSeconds: i.rest_seconds ?? 0 })),
      })),
    })),
    sessions: sessions.map((s) => ({
      id: s.id, studentId: s.student_id, dayId: s.day_id ?? '', dayName: s.day_name, items: s.items,
      startedAt: s.started_at, finishedAt: s.finished_at, comment: s.comment ?? '',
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
  return { db, actor: me };
}

export const remote: Backend = {
  load,
  invite: (name, email) => rpc<string>('create_invite', { student_name: name, student_email: email }),
  async savePlan(plan) { checkPlan(plan); await rpc('save_plan', { plan }); },
  async deleteRoutine(id) { ok(await supabase().from('plans').delete().eq('id', id)); notify(); },
  startSession: (day) => rpc<string>('start_session', { day }),
  startQuick: (list) => rpc<string>('start_quick_session', { list }),
  swapExercise: (session, old_id, new_item) => rpc('swap_exercise', { session, old_id, new_item }),
  async discardSession(id) { ok(await supabase().from('sessions').delete().eq('id', id).is('finished_at', null)); notify(); },
  async logSet(sessionId, log) {
    ok(await supabase().from('set_logs').upsert({
      id: crypto.randomUUID(), session_id: sessionId, exercise_id: log.exerciseId, set_number: log.setNumber,
      reps: log.reps, load_grams: grams(log.loadKg), status: log.status,
    }, { onConflict: 'session_id,exercise_id,set_number' }));
    notify();
  },
  finishSession: (session) => rpc('finish_session', { session }),
  async setComment(id, comment) {
    ok(await supabase().from('sessions').update({ comment: comment.slice(0, 500) }).eq('id', id));
    notify();
  },
  async addNote(studentId, body) {
    const me = await userId();
    const link = ok<{ org_id: string }>(await supabase().from('trainer_students').select('org_id').eq('trainer_id', me).eq('student_id', studentId).limit(1).single());
    ok(await supabase().from('trainer_notes').insert({ org_id: link.org_id, trainer_id: me, student_id: studentId, body: body.trim() }));
    notify();
  },
  async setFavorite(exerciseId, on) {
    const row = { user_id: await userId(), exercise_id: exerciseId };
    ok(on ? await supabase().from('exercise_favorites').upsert(row, { ignoreDuplicates: true }) : await supabase().from('exercise_favorites').delete().match(row));
    notify();
  },
  async saveMeasurement(m) {
    checkMeasurement(m);
    ok(await supabase().from('measurements').upsert({
      student_id: m.studentId, measured_on: m.date, weight_grams: grams(m.weightKg), body_fat_pct: m.bodyFatPct,
      girths_mm: Object.fromEntries(Object.entries(m.girthsCm).map(([k, v]) => [k, Math.round(v * 10)])),
    }, { onConflict: 'student_id,measured_on' }));
    notify();
  },
  async deleteMeasurement(id) { ok(await supabase().from('measurements').delete().eq('id', id)); notify(); },
  async saveBody(b) {
    checkBody(b);
    ok(await supabase().from('student_profiles').upsert({ user_id: b.userId, height_mm: b.heightCm === null ? null : Math.round(b.heightCm * 10), weight_goal_grams: grams(b.weightGoalKg) }));
    notify();
  },
  async signOut() { await supabase().auth.signOut(); notify(); },
};
