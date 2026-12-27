// Tipos, consultas e regras. No modo demonstracao os dados ficam no navegador e estas
// funcoes repetem as regras do banco; NAO e seguranca real (a real esta em supabase/migrations).
import { CATALOG, EQUIPMENT, MUSCLES, type Exercise } from './catalog.ts';

export type { Exercise };
export type Role = 'trainer' | 'student';
export type User = { id: string; name: string; email: string; role: Role; /** So com role 'trainer'. */ admin?: boolean };
/** `swappedFrom`: so em treinos; exercicio que estava no lugar deste antes da troca. */
export type Item = { exerciseId: string; sets: number; reps: string; loadKg: number | null; restSeconds: number; swappedFrom?: string };
/** `weekday`: 0 = domingo. */
export type Day = { id: string; name: string; weekday?: number | null; items: Item[] };
/** `own`: rotina criada pelo aluno; o personal ve, mas nao edita. */
export type Plan = { id: string; studentId: string; name: string; status: 'draft' | 'published'; own?: boolean; days: Day[] };
export type SetLog = { exerciseId: string; setNumber: number; reps: number | null; loadKg: number | null; status: 'done' | 'skipped' };
export type Session = {
  id: string; studentId: string; dayId: string; dayName: string; items: Item[];
  startedAt: string; finishedAt: string | null; comment: string; logs: SetLog[];
  rev?: number; // versao no servidor
};
/** Um registro por dia. Medidas em cm; `date` no formato aaaa-mm-dd. */
export type Measurement = { id: string; studentId: string; date: string; weightKg: number | null; bodyFatPct: number | null; girthsCm: Record<string, number> };
export type Body = { userId: string; heightCm: number | null; weightGoalKg: number | null };
export type Invite = { id: string; token: string; trainerId: string | null; role: Role; name: string; email: string; acceptedAt: string | null };
/** `null` nos treinos: poucos alunos, o total mostraria o treino de alguem. */
export type Stats = { /** Ids dos alunos sem plano publicado. */ withoutPlan: string[]; workouts30: number | null; active7: number | null };
export type Db = {
  org: { id: string; name: string } | null;
  users: User[];
  links: { trainerId: string; studentId: string }[];
  invites: Invite[];
  consents: { userId: string; version: string; acceptedAt: string }[];
  exercises: Exercise[];
  plans: Plan[];
  sessions: Session[];
  notes: { id: string; trainerId: string; studentId: string; body: string; createdAt: string }[];
  favorites: { userId: string; exerciseId: string }[];
  measurements: Measurement[];
  bodies: Body[];
};

export const emptyDb = (): Db => ({
  org: null, users: [], links: [], invites: [], consents: [], exercises: [], plans: [], sessions: [], notes: [], favorites: [], measurements: [], bodies: [],
});
export const seed = (): Db => ({
  ...emptyDb(),
  org: { id: 'o1', name: 'Estúdio Demo' },
  users: [{ id: 't1', name: 'Personal Demo', email: 'personal@exemplo.test', role: 'trainer', admin: true }],
  exercises: structuredClone(CATALOG),
});

export const uid = () => (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36));
export class DbError extends Error {}
const need = (cond: unknown, msg: string): void => { if (!cond) throw new DbError(msg); };

export const trains = (db: Db, trainerId: string, studentId: string) =>
  db.links.some((l) => l.trainerId === trainerId && l.studentId === studentId);
const canSee = (db: Db, actor: string, studentId: string) => actor === studentId || trains(db, actor, studentId);

// Consultas
export const userById = (db: Db, id: string) => db.users.find((u) => u.id === id);
export const studentsOf = (db: Db, trainerId: string) => db.users.filter((u) => trains(db, trainerId, u.id));
export const pendingInvites = (db: Db, trainerId: string) => db.invites.filter((i) => i.trainerId === trainerId && !i.acceptedAt);
export const trainersOf = (db: Db) => db.users.filter((u) => u.role === 'trainer');
export const trainersOfStudent = (db: Db, studentId: string) => db.users.filter((u) => trains(db, u.id, studentId));
export const activeExercises = (db: Db) => db.exercises.filter((e) => !e.archived);
export function planFor(db: Db, actor: string, studentId: string): Plan | undefined {
  if (!canSee(db, actor, studentId)) return undefined;
  const plan = db.plans.find((p) => p.studentId === studentId && !p.own);
  return plan && actor === studentId && plan.status !== 'published' ? undefined : plan;
}
export const routinesOf = (db: Db, actor: string, studentId: string) =>
  canSee(db, actor, studentId) ? db.plans.filter((p) => p.studentId === studentId && p.own) : [];
export const sessionsOf = (db: Db, actor: string, studentId: string) =>
  canSee(db, actor, studentId)
    ? db.sessions.filter((s) => s.studentId === studentId).sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    : [];
export const sessionById = (db: Db, actor: string, id: string) =>
  db.sessions.find((s) => s.id === id && canSee(db, actor, s.studentId));
export const notesFor = (db: Db, actor: string, studentId: string) =>
  trains(db, actor, studentId) ? db.notes.filter((n) => n.trainerId === actor && n.studentId === studentId) : [];
export const favoritesOf = (db: Db, actor: string) => new Set(db.favorites.filter((f) => f.userId === actor).map((f) => f.exerciseId));
/** Da mais recente para a mais antiga. */
export const measurementsOf = (db: Db, actor: string, studentId: string) =>
  canSee(db, actor, studentId) ? db.measurements.filter((m) => m.studentId === studentId).sort((a, b) => b.date.localeCompare(a.date)) : [];
export const bodyOf = (db: Db, actor: string, studentId: string) =>
  canSee(db, actor, studentId) ? db.bodies.find((b) => b.userId === studentId) : undefined;

// Acoes: alteram o db recebido
export function invite(db: Db, actor: string, name: string, email: string): string {
  need(userById(db, actor)?.role === 'trainer', 'Só o personal pode convidar.');
  need(name.trim(), 'Informe o nome do aluno.');
  return newInvite(db, actor, 'student', name, email);
}
function newInvite(db: Db, trainerId: string | null, role: Role, name: string, email: string): string {
  const mail = email.trim().toLowerCase();
  need(/^\S+@\S+\.\S+$/.test(mail), 'Informe um e-mail válido.');
  need(!db.users.some((u) => u.email === mail) && !db.invites.some((i) => i.email === mail && !i.acceptedAt), 'Este e-mail já foi convidado.');
  const token = uid();
  db.invites.push({ id: token, token, trainerId, role, name: name.trim(), email: mail, acceptedAt: null });
  return token;
}
export function acceptInvite(db: Db, token: string, healthConsent: boolean): string {
  const inv = db.invites.find((i) => i.token === token && !i.acceptedAt);
  need(inv, 'Convite inválido ou já usado.');
  need(inv!.role === 'trainer' || healthConsent, 'Para continuar, aceite o uso dos dados de treino.');
  const id = uid();
  const now = new Date().toISOString();
  db.users.push({ id, name: inv!.name, email: inv!.email, role: inv!.role });
  if (inv!.role === 'student') {
    db.links.push({ trainerId: inv!.trainerId!, studentId: id });
    db.consents.push({ userId: id, version: '2', acceptedAt: now });
  }
  inv!.acceptedAt = now;
  return id;
}
export function checkPlan(plan: Plan): void {
  need(plan.name.trim(), 'Dê um nome ao plano.');
  if (plan.status === 'published') need(plan.days.length && plan.days.every((d) => d.items.length), 'Cada dia precisa de pelo menos um exercício.');
  for (const day of plan.days) {
    need(day.name.trim(), 'Todo dia precisa de um nome.');
    need(new Set(day.items.map((i) => i.exerciseId)).size === day.items.length, `Exercício repetido em "${day.name}".`);
    for (const i of day.items) {
      need(Number.isInteger(i.sets) && i.sets >= 1 && i.sets <= 20, 'Séries: de 1 a 20.');
      need(i.reps.trim(), 'Informe as repetições.');
      need(i.loadKg === null || i.loadKg >= 0, 'A carga não pode ser negativa.');
      need(i.restSeconds >= 0, 'O descanso não pode ser negativo.');
    }
  }
}
/** Aluno salva as proprias rotinas (varias); personal salva o plano do aluno (um). */
export function savePlan(db: Db, actor: string, plan: Plan): void {
  const own = actor === plan.studentId;
  need(own ? userById(db, actor)?.role === 'student' : trains(db, actor, plan.studentId), 'Este aluno não é seu.');
  const copy: Plan = { ...structuredClone(plan), own, status: own ? 'published' : plan.status };
  checkPlan(copy);
  need(!db.plans.some((p) => p.id === plan.id && (!!p.own !== own || p.studentId !== plan.studentId)), 'Plano não encontrado.');
  const at = db.plans.findIndex((p) => (own ? p.id === plan.id : p.studentId === plan.studentId && !p.own));
  if (at < 0) db.plans.push(copy); else db.plans[at] = copy;
}
export function deleteRoutine(db: Db, actor: string, id: string): void {
  db.plans = db.plans.filter((p) => p.id !== id || !p.own || p.studentId !== actor);
}
export function startSession(db: Db, actor: string, dayId: string): string {
  const day = db.plans.filter((p) => p.studentId === actor && p.status === 'published').flatMap((p) => p.days).find((d) => d.id === dayId);
  need(day, 'Treino indisponível.');
  const open = db.sessions.find((s) => s.studentId === actor && s.dayId === dayId && !s.finishedAt);
  if (open) return open.id;
  const id = uid();
  db.sessions.push({ id, studentId: actor, dayId, dayName: day!.name, items: structuredClone(day!.items), startedAt: new Date().toISOString(), finishedAt: null, comment: '', logs: [] });
  return id;
}
/** Treino sem plano, montado na hora. Um aberto por vez. */
export function startQuick(db: Db, actor: string, items: Item[]): string {
  need(userById(db, actor)?.role === 'student', 'Só o aluno treina.');
  need(!db.sessions.some((s) => s.studentId === actor && !s.dayId && !s.finishedAt), 'Você já tem um treino aberto. Encerre ou descarte antes de começar outro.');
  need(items.length >= 1 && items.length <= 20, 'O treino precisa de 1 a 20 exercícios.');
  need(new Set(items.map((i) => i.exerciseId)).size === items.length && items.every((i) => db.exercises.some((e) => e.id === i.exerciseId)), 'Exercício repetido ou não encontrado.');
  const id = uid();
  db.sessions.push({ id, studentId: actor, dayId: '', dayName: 'Treino imediato', items: structuredClone(items), startedAt: new Date().toISOString(), finishedAt: null, comment: '', logs: [] });
  return id;
}
export function discardSession(db: Db, actor: string, id: string): void {
  ownOpen(db, actor, id);
  db.sessions = db.sessions.filter((s) => s.id !== id);
}
/** Vale so para o treino aberto. Series feitas ficam no exercicio antigo; as que faltam passam para o novo.
 *  Trocar de volta para a origem junta as series. */
export function swapExercise(db: Db, actor: string, sessionId: string, oldId: string, to: Item): void {
  const s = ownOpen(db, actor, sessionId);
  const at = s.items.findIndex((i) => i.exerciseId === oldId);
  need(at >= 0, 'Exercício fora deste treino.');
  need(db.exercises.some((e) => e.id === to.exerciseId), 'Exercício não encontrado.');
  const old = s.items[at], back = s.items.find((i) => i.exerciseId === to.exerciseId);
  need(!back || (back !== old && old.swappedFrom === to.exerciseId), 'Este exercício já está no treino.');
  const did = s.logs.filter((l) => l.exerciseId === oldId && l.status === 'done').sort((a, b) => a.setNumber - b.setNumber);
  const missing = old.sets - did.length;
  need(missing >= 1, 'Todas as séries deste exercício já foram feitas.');
  did.forEach((l, n) => { l.setNumber = n + 1; });
  const origin = did.length ? oldId : old.swappedFrom ?? oldId;
  const fresh: Item = { exerciseId: to.exerciseId, sets: missing, reps: to.reps, loadKg: to.loadKg, restSeconds: to.restSeconds, ...(origin === to.exerciseId ? {} : { swappedFrom: origin }) };
  if (back) back.sets += missing;
  s.items.splice(at, 1, ...(did.length ? [{ ...old, sets: did.length }] : []), ...(back ? [] : [fresh]));
}
function ownOpen(db: Db, actor: string, id: string): Session {
  const s = db.sessions.find((x) => x.id === id && x.studentId === actor);
  need(s, 'Treino não encontrado.');
  need(!s!.finishedAt, 'Este treino já foi encerrado.');
  return s!;
}
export function logSet(db: Db, actor: string, sessionId: string, log: SetLog): void {
  const s = ownOpen(db, actor, sessionId);
  need(s.items.some((i) => i.exerciseId === log.exerciseId), 'Exercício fora deste treino.');
  need(log.reps === null || (Number.isInteger(log.reps) && log.reps >= 0), 'Repetições inválidas.');
  need(log.loadKg === null || log.loadKg >= 0, 'Carga inválida.');
  const at = s.logs.findIndex((l) => l.exerciseId === log.exerciseId && l.setNumber === log.setNumber);
  if (at < 0) s.logs.push(log); else s.logs[at] = log;
}
export function pendingSets(s: Session): number {
  return s.items.reduce((n, i) => n + i.sets, 0) - s.logs.filter((l) => l.status === 'done').length;
}
export function finishSession(db: Db, actor: string, sessionId: string): void {
  const s = ownOpen(db, actor, sessionId);
  for (const i of s.items)
    for (let n = 1; n <= i.sets; n++)
      if (!s.logs.some((l) => l.exerciseId === i.exerciseId && l.setNumber === n))
        s.logs.push({ exerciseId: i.exerciseId, setNumber: n, reps: null, loadKg: null, status: 'skipped' });
  s.finishedAt = new Date().toISOString();
}
export function setComment(db: Db, actor: string, sessionId: string, comment: string): void {
  const s = db.sessions.find((x) => x.id === sessionId && x.studentId === actor);
  need(s, 'Treino não encontrado.');
  s!.comment = comment.slice(0, 500);
}
export function addNote(db: Db, actor: string, studentId: string, body: string): void {
  need(trains(db, actor, studentId), 'Este aluno não é seu.');
  need(body.trim(), 'Escreva a anotação.');
  db.notes.push({ id: uid(), trainerId: actor, studentId, body: body.trim(), createdAt: new Date().toISOString() });
}
/** A meta pode ser tempo ("30 s", "15 min") em vez de repeticoes; o numero anotado segue a mesma unidade. */
export const repUnit = (reps?: string): 'reps' | 's' | 'min' => (/\d\s*min/i.test(reps ?? '') ? 'min' : /\d\s*s(eg)?\b/i.test(reps ?? '') ? 's' : 'reps');
export const logUnit = (s: Session, exerciseId: string) => repUnit(s.items.find((i) => i.exerciseId === exerciseId)?.reps);
export const volumeKg = (s: Session) =>
  s.logs.reduce((t, l) => t + (l.status === 'done' && logUnit(s, l.exerciseId) === 'reps' ? (l.reps ?? 0) * (l.loadKg ?? 0) : 0), 0);

export const GIRTHS: Record<string, string> = {
  ombros: 'Ombros', peito: 'Peito', cintura: 'Cintura', quadril: 'Quadril', braco_d: 'Braço direito', braco_e: 'Braço esquerdo',
  coxa_d: 'Coxa direita', coxa_e: 'Coxa esquerda', panturrilha_d: 'Panturrilha direita', panturrilha_e: 'Panturrilha esquerda',
};
/** Dia local no formato aaaa-mm-dd. */
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const within = (n: number | null, min: number, max: number) => n === null || (n >= min && n <= max); // NaN falha
export function checkMeasurement(m: Measurement): void {
  need(/^\d{4}-\d{2}-\d{2}$/.test(m.date), 'Informe a data.');
  need(m.date <= dayKey(new Date()), 'A data não pode ser no futuro.');
  need(m.weightKg !== null || m.bodyFatPct !== null || Object.keys(m.girthsCm).length, 'Preencha pelo menos uma medida.');
  need(within(m.weightKg, 20, 400), 'Peso: de 20 a 400 kg.');
  need(within(m.bodyFatPct, 1, 80), 'Gordura: de 1 a 80%.');
  need(Object.entries(m.girthsCm).every(([k, v]) => k in GIRTHS && within(v, 10, 250)), 'Medidas: de 10 a 250 cm.');
}
export function checkBody(b: Body): void {
  need(within(b.heightCm, 100, 250), 'Altura: de 100 a 250 cm.');
  need(within(b.weightGoalKg, 20, 400), 'Meta de peso: de 20 a 400 kg.');
}
export function setFavorite(db: Db, actor: string, exerciseId: string, on: boolean): void {
  need(userById(db, actor) && db.exercises.some((e) => e.id === exerciseId), 'Exercício não encontrado.');
  db.favorites = db.favorites.filter((f) => f.userId !== actor || f.exerciseId !== exerciseId);
  if (on) db.favorites.push({ userId: actor, exerciseId });
}
/** Salvar de novo no mesmo dia substitui o registro. */
export function saveMeasurement(db: Db, actor: string, m: Measurement): void {
  need(m.studentId === actor, 'Só o aluno registra as próprias medidas.');
  checkMeasurement(m);
  db.measurements = [...db.measurements.filter((x) => x.studentId !== actor || x.date !== m.date), structuredClone(m)];
}
export function deleteMeasurement(db: Db, actor: string, id: string): void {
  db.measurements = db.measurements.filter((m) => m.id !== id || m.studentId !== actor);
}
export function saveBody(db: Db, actor: string, b: Body): void {
  need(b.userId === actor, 'Só o aluno altera estes dados.');
  checkBody(b);
  db.bodies = [...db.bodies.filter((x) => x.userId !== actor), { ...b }];
}

// Administracao: cuida de equipe, alunos e exercicios proprios; nao ve treinos nem medidas.
const needAdmin = (db: Db, actor: string) => need(userById(db, actor)?.admin, 'Só a administração pode fazer isso.');
const teammate = (db: Db, actor: string, id: string): User => {
  needAdmin(db, actor);
  need(id !== actor, 'Peça a outro administrador para mudar o seu acesso.');
  const u = userById(db, id);
  need(u?.role === 'trainer', 'Personal não encontrado.');
  return u!;
};
export function inviteTrainer(db: Db, actor: string, name: string, email: string): string {
  needAdmin(db, actor);
  need(name.trim(), 'Informe o nome do personal.');
  return newInvite(db, null, 'trainer', name, email);
}
export function cancelInvite(db: Db, actor: string, id: string): void {
  const at = db.invites.findIndex((i) => i.id === id && !i.acceptedAt && (i.trainerId === actor || userById(db, actor)?.admin));
  need(at >= 0, 'Convite não encontrado.');
  db.invites.splice(at, 1);
}
/** Passa o aluno para outro personal; `null` deixa sem personal, com o app e o historico dele. */
export function setTrainer(db: Db, actor: string, studentId: string, trainerId: string | null): void {
  needAdmin(db, actor);
  need(userById(db, studentId)?.role === 'student', 'Aluno não encontrado.');
  need(trainerId === null || userById(db, trainerId)?.role === 'trainer', 'Personal não encontrado.');
  db.links = [...db.links.filter((l) => l.studentId !== studentId), ...(trainerId ? [{ trainerId, studentId }] : [])];
}
export function setAdmin(db: Db, actor: string, id: string, on: boolean): void {
  teammate(db, actor, id).admin = on;
}
export function removeTrainer(db: Db, actor: string, id: string): void {
  teammate(db, actor, id);
  need(!db.links.some((l) => l.trainerId === id), 'Passe os alunos deste personal para outro antes de tirar o acesso.');
  db.invites = db.invites.filter((i) => i.trainerId !== id || i.acceptedAt);
  db.users = db.users.filter((u) => u.id !== id);
}
export function checkOrgName(name: string): void { need(name.trim() && name.trim().length <= 80, 'Informe o nome do negócio, com até 80 letras.'); }
export function renameOrg(db: Db, actor: string, name: string): void {
  needAdmin(db, actor);
  checkOrgName(name);
  db.org = { id: db.org!.id, name: name.trim() };
}
export const plainText = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
export function checkExercise(db: Db, e: Exercise): void {
  need(e.name.trim() && e.name.trim().length <= 80, 'Informe o nome do exercício, com até 80 letras.');
  need(!db.exercises.some((x) => x.id !== e.id && plainText(x.name) === plainText(e.name)), 'Já existe um exercício com este nome.');
  need(e.muscles.length >= 1 && e.muscles.length <= 5 && new Set(e.muscles).size === e.muscles.length && e.muscles.every((m) => MUSCLES.includes(m)), 'Escolha de 1 a 5 músculos.');
  need(EQUIPMENT.includes(e.equipment), 'Escolha o equipamento.');
  need(e.instructions.length <= 1000, 'As instruções podem ter até 1000 letras.');
}
export function saveExercise(db: Db, actor: string, e: Exercise): void {
  needAdmin(db, actor);
  need(!db.exercises.some((x) => x.id === e.id && !x.own), 'Exercícios do catálogo geral não mudam.');
  checkExercise(db, e);
  db.exercises = [...db.exercises.filter((x) => x.id !== e.id), { ...structuredClone(e), name: e.name.trim(), own: true }];
}
export const MIN_FOR_TOTALS = 5;
export function stats(db: Db, actor: string, now = Date.now()): Stats {
  needAdmin(db, actor);
  const ids = new Set(db.links.map((l) => l.studentId));
  const since = (days: number) => db.sessions.filter((s) => ids.has(s.studentId) && s.finishedAt && Date.parse(s.finishedAt) >= now - days * 864e5);
  const enough = ids.size >= MIN_FOR_TOTALS;
  return {
    withoutPlan: [...ids].filter((id) => !db.plans.some((p) => p.studentId === id && !p.own && p.status === 'published')),
    workouts30: enough ? since(30).length : null,
    active7: enough ? new Set(since(7).map((s) => s.studentId)).size : null,
  };
}
