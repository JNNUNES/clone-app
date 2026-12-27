import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as o from './offline.ts';
import * as s from './store.ts';

const memory = (limit = Infinity) => {
  const m = new Map<string, string>();
  return { m, getItem: (k: string) => m.get(k) ?? null, removeItem: (k: string) => { m.delete(k); },
    setItem: (k: string, v: string) => { if (v.length > limit) throw new Error('cheio'); m.set(k, v); } };
};
const setup = (st = memory()) => {
  const db = s.seed();
  const ana = s.acceptInvite(db, s.invite(db, 't1', 'Ana', 'ana@x.test'), true);
  o.write(st, ana, { db, at: 1, pending: {} });
  const start = () => o.change(st, ana, (d) => s.startQuick(d, ana, [{ exerciseId: 'supino', sets: 3, reps: '10', loadKg: 22.5, restSeconds: 60 }]));
  const log = (id: string, setNumber: number) => o.change(st, ana, (d) => { s.logSet(d, ana, id, { exerciseId: 'supino', setNumber, reps: 10, loadKg: 22.5, status: 'done' }); return id; });
  return { st, ana, start, log, now: () => o.read(st, ana)! };
};

test('fila: grava no aparelho e so sai quando nada mudou durante o envio', () => {
  const { st, ana, start, log, now } = setup();
  const id = start();
  assert.deepEqual(now().pending, { [id]: { n: 1 } });
  log(id, 1); // muda enquanto a versao 1 e enviada
  o.sent(st, ana, id, 1, { rev: 1 });
  assert.deepEqual(now().pending, { [id]: { n: 2 } });
  assert.equal(now().db.sessions[0].rev, 1);
  o.sent(st, ana, id, 2, { error: 'x' });
  assert.equal(now().pending[id].error, 'x');
  log(id, 2);
  assert.equal(now().pending[id].error, undefined);
  o.sent(st, ana, id, 3, { rev: 0 }); // outro aparelho mexeu: sai da fila sem adotar a versao
  assert.deepEqual(now().pending, {});
  assert.equal(now().db.sessions[0].rev, 1);
  assert.deepEqual(o.toDoc(now().db.sessions[0]).logs[0], { exerciseId: 'supino', setNumber: 1, reps: 10, loadGrams: 22500, status: 'done' });
});

test('fila: acao recusada nao grava; sem copia local avisa', () => {
  const { st, ana, start, now } = setup();
  start();
  const before = JSON.stringify(now());
  assert.throws(start, /aberto/);
  assert.equal(JSON.stringify(now()), before);
  assert.throws(() => o.change(memory(), ana, () => 'x'), /com internet uma vez/);
  assert.equal(o.lastUser(st), ana);
});

test('leitura do servidor nao apaga treino por enviar nem ressuscita descartado', () => {
  const { st, ana, start, now } = setup();
  const id = start(), copy = structuredClone(now().db), old = { ...copy.sessions[0], id: 'antigo', dayId: 'd' };
  const fresh = { ...s.emptyDb(), sessions: [old] };
  assert.deepEqual(o.merge(now(), fresh, []).sessions.map((x) => x.id), [id, 'antigo']);
  o.sent(st, ana, id, 1, { rev: 1 }); // enviado durante a leitura
  assert.deepEqual(o.merge(now(), fresh, [id]).sessions.map((x) => x.id), [id, 'antigo']);
  assert.deepEqual(o.merge(now(), fresh, []).sessions.map((x) => x.id), ['antigo']);
  o.change(st, ana, (d) => { s.discardSession(d, ana, id); return id; });
  assert.equal(now().pending[id].gone, true);
  assert.deepEqual(o.merge(now(), { ...fresh, sessions: [old, copy.sessions[0]] }, []).sessions.map((x) => x.id), ['antigo']);
});

test('pouco espaco: corta historico antigo, nunca o que falta enviar; sair apaga; sessao vencida preserva a fila', () => {
  const { st, ana, start, now } = setup(memory(JSON.stringify(s.seed()).length + 45_000));
  const id = start(), local = now();
  const pad = Array.from({ length: 400 }, (_, n) => ({ ...local.db.sessions[0], id: `h${n}`, startedAt: '2027-01-01', finishedAt: '2027-01-01' }));
  local.db.sessions = [...pad, ...local.db.sessions];
  o.write(st, ana, local);
  assert.equal(now().db.sessions.length, 31);
  assert.ok(now().db.sessions.some((x) => x.id === id));
  o.lock(st);
  assert.equal(o.lastUser(st), null);
  assert.ok(o.read(st, ana)?.pending[id]);
  o.forget(st, ana);
  assert.equal(st.m.size, 0);
});
