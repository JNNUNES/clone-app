// Camada de dados de demonstracao (localStorage). As funcoes recebem quem age e
// repetem as regras de replica/schema.sql. Trocar pelo Supabase no replica-backend.
// NAO e seguranca real: tudo fica no navegador.

export type Role = 'trainer' | 'student';
export type User = { id: string; name: string; email: string; role: Role };
export type Exercise = { id: string; name: string; muscles: string; instructions: string };
export type Item = { exerciseId: string; sets: number; reps: string; loadKg: number | null; restSeconds: number };
export type Day = { id: string; name: string; items: Item[] };
export type Plan = { id: string; studentId: string; name: string; status: 'draft' | 'published'; days: Day[] };
export type SetLog = { exerciseId: string; setNumber: number; reps: number | null; loadKg: number | null; status: 'done' | 'skipped' };
export type Session = {
  id: string; studentId: string; dayId: string; dayName: string; items: Item[];
  startedAt: string; finishedAt: string | null; comment: string; logs: SetLog[];
};
export type Db = {
  users: User[];
  links: { trainerId: string; studentId: string }[];
  invites: { token: string; trainerId: string; name: string; email: string; acceptedAt: string | null }[];
  consents: { userId: string; version: string; acceptedAt: string }[];
  exercises: Exercise[];
  plans: Plan[];
  sessions: Session[];
  notes: { id: string; trainerId: string; studentId: string; body: string; createdAt: string }[];
};

const ex = (id: string, name: string, muscles: string, instructions: string): Exercise => ({ id, name, muscles, instructions });

export function seed(): Db {
  return {
    users: [{ id: 't1', name: 'Personal Demo', email: 'personal@exemplo.test', role: 'trainer' }],
    links: [], invites: [], consents: [], plans: [], sessions: [], notes: [],
    exercises: [
      ex('agachamento', 'Agachamento livre', 'Pernas e glúteos', 'Pés afastados na largura dos ombros, desça com o tronco firme e suba empurrando o chão.'),
      ex('supino', 'Supino reto', 'Peito e tríceps', 'Ombros apoiados no banco, desça a barra até o peito com controle e empurre.'),
      ex('remada', 'Remada curvada', 'Costas', 'Tronco inclinado e coluna neutra, puxe o peso em direção ao abdômen.'),
      ex('desenvolvimento', 'Desenvolvimento de ombros', 'Ombros', 'Empurre os halteres acima da cabeça sem arquear a lombar.'),
      ex('terra-romeno', 'Levantamento terra romeno', 'Posterior de coxa', 'Joelhos levemente dobrados, leve o quadril para trás mantendo a barra junto ao corpo.'),
      ex('puxada', 'Puxada na frente', 'Costas e bíceps', 'Puxe a barra até a altura do queixo levando os cotovelos para baixo.'),
      ex('rosca', 'Rosca direta', 'Bíceps', 'Cotovelos junto ao corpo, suba o peso sem balançar o tronco.'),
      ex('prancha', 'Prancha', 'Abdômen', 'Apoie antebraços e pés e mantenha o corpo alinhado.'),
    ],
  };
}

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
export function planFor(db: Db, actor: string, studentId: string): Plan | undefined {
  if (!canSee(db, actor, studentId)) return undefined;
  const plan = db.plans.find((p) => p.studentId === studentId);
  return plan && actor === studentId && plan.status !== 'published' ? undefined : plan;
}
export const sessionsOf = (db: Db, actor: string, studentId: string) =>
  canSee(db, actor, studentId)
    ? db.sessions.filter((s) => s.studentId === studentId).sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    : [];
export const sessionById = (db: Db, actor: string, id: string) =>
  db.sessions.find((s) => s.id === id && canSee(db, actor, s.studentId));
export const notesFor = (db: Db, actor: string, studentId: string) =>
  trains(db, actor, studentId) ? db.notes.filter((n) => n.trainerId === actor && n.studentId === studentId) : [];

// Acoes: alteram o db recebido
export function invite(db: Db, actor: string, name: string, email: string): string {
  need(userById(db, actor)?.role === 'trainer', 'Só o personal pode convidar.');
  const mail = email.trim().toLowerCase();
  need(name.trim(), 'Informe o nome do aluno.');
  need(/^\S+@\S+\.\S+$/.test(mail), 'Informe um e-mail válido.');
  need(!db.users.some((u) => u.email === mail) && !db.invites.some((i) => i.email === mail && !i.acceptedAt), 'Este e-mail já foi convidado.');
  const token = uid();
  db.invites.push({ token, trainerId: actor, name: name.trim(), email: mail, acceptedAt: null });
  return token;
}
export function acceptInvite(db: Db, token: string, healthConsent: boolean): string {
  const inv = db.invites.find((i) => i.token === token && !i.acceptedAt);
  need(inv, 'Convite inválido ou já usado.');
  need(healthConsent, 'Para continuar, aceite o uso dos dados de treino.');
  const id = uid();
  const now = new Date().toISOString();
  db.users.push({ id, name: inv!.name, email: inv!.email, role: 'student' });
  db.links.push({ trainerId: inv!.trainerId, studentId: id });
  db.consents.push({ userId: id, version: '1', acceptedAt: now });
  inv!.acceptedAt = now;
  return id;
}
export function savePlan(db: Db, actor: string, plan: Plan): void {
  need(trains(db, actor, plan.studentId), 'Este aluno não é seu.');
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
  const at = db.plans.findIndex((p) => p.studentId === plan.studentId);
  const copy = structuredClone(plan);
  if (at < 0) db.plans.push(copy); else db.plans[at] = copy;
}
export function startSession(db: Db, actor: string, dayId: string): string {
  const plan = db.plans.find((p) => p.studentId === actor && p.status === 'published');
  const day = plan?.days.find((d) => d.id === dayId);
  need(day, 'Treino indisponível.');
  const open = db.sessions.find((s) => s.studentId === actor && s.dayId === dayId && !s.finishedAt);
  if (open) return open.id;
  const id = uid();
  db.sessions.push({ id, studentId: actor, dayId, dayName: day!.name, items: structuredClone(day!.items), startedAt: new Date().toISOString(), finishedAt: null, comment: '', logs: [] });
  return id;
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
export const volumeKg = (s: Session) =>
  s.logs.reduce((t, l) => t + (l.status === 'done' ? (l.reps ?? 0) * (l.loadKg ?? 0) : 0), 0);
