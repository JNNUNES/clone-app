// Copia dos dados do aluno neste aparelho e fila de treinos por enviar.
// O treino e sempre gravado aqui primeiro; `supabase-backend.ts` envia o estado completo dele depois.
import { DbError, type Db, type Session } from './store.ts';

/** `n` sobe a cada alteracao: se mudou durante o envio, envia de novo. `gone`: treino descartado. */
export type Pending = { n: number; gone?: boolean; error?: string };
export type Local = { db: Db; at: number; pending: Record<string, Pending> };
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const USER = 'if-app:aluno', key = (user: string) => `if-app:dados:${user}`;

export const lastUser = (st: Store) => st.getItem(USER);
export function read(st: Store, user: string | null): Local | null {
  try { const raw = user && st.getItem(key(user)); return raw ? (JSON.parse(raw) as Local) : null; } catch { return null; }
}
export function write(st: Store, user: string, local: Local): void {
  const put = (l: Local) => { st.setItem(key(user), JSON.stringify(l)); st.setItem(USER, user); };
  try { put(local); } catch {
    // sem espaco: guarda so os treinos recentes e os que faltam enviar
    const keep = [...local.db.sessions].sort((a, b) => b.startedAt.localeCompare(a.startedAt)).filter((s, n) => n < 30 || s.id in local.pending);
    try { put({ ...local, db: { ...local.db, sessions: keep } }); }
    catch { throw new DbError('Sem espaço neste aparelho para guardar o treino.'); }
  }
}
/** Sessao vencida: para de mostrar os dados, mas nao perde treino por enviar. */
export function lock(st: Store): void {
  const user = lastUser(st);
  if (user && !Object.keys(read(st, user)?.pending ?? {}).length) st.removeItem(key(user));
  st.removeItem(USER);
}
export function forget(st: Store, user: string): void { st.removeItem(key(user)); st.removeItem(USER); }

/** Aplica uma acao de treino na copia local e poe o treino na fila. `fn` devolve o id do treino. */
export function change(st: Store, user: string, fn: (db: Db) => string): string {
  const local = read(st, user);
  if (!local) throw new DbError('Abra o app com internet uma vez antes de treinar sem conexão.');
  const id = fn(local.db);
  local.pending[id] = { n: (local.pending[id]?.n ?? 0) + 1, ...(local.db.sessions.some((s) => s.id === id) ? {} : { gone: true }) };
  write(st, user, local);
  return id;
}
/** Dados novos do servidor, mantendo os treinos por enviar e os alterados durante a leitura (`touched`). */
export function merge(local: Local | null, fresh: Db, touched: Iterable<string>): Db {
  if (!local) return fresh;
  const keep = new Set([...Object.keys(local.pending), ...touched]);
  return { ...fresh, sessions: [...local.db.sessions.filter((s) => keep.has(s.id)), ...fresh.sessions.filter((s) => !keep.has(s.id))] };
}
/** Resultado de um envio: sai da fila so se nada mudou enquanto enviava. rev 0: outro aparelho tambem mexeu; reler. */
export function sent(st: Store, user: string, id: string, n: number, result: { rev: number } | { error: string }): void {
  const local = read(st, user), p = local?.pending[id];
  if (!local || !p) return;
  if ('error' in result) p.error = result.error;
  else {
    const s = local.db.sessions.find((x) => x.id === id);
    if (s && result.rev) s.rev = result.rev;
    if (p.n === n) delete local.pending[id]; else delete p.error;
  }
  write(st, user, local);
}
/** O que vai para sync_session. */
export const toDoc = (s: Session) => ({
  id: s.id, dayId: s.dayId || null, dayName: s.dayName, items: s.items, startedAt: s.startedAt, finishedAt: s.finishedAt, comment: s.comment,
  logs: s.logs.map((l) => ({ exerciseId: l.exerciseId, setNumber: l.setNumber, reps: l.reps, loadGrams: l.loadKg === null ? null : Math.round(l.loadKg * 1000), status: l.status })),
});
