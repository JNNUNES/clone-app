import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as s from './store.ts';

function setup() {
  const db = s.seed();
  db.users.push({ id: 't2', name: 'Outro', email: 'o@x.test', role: 'trainer' });
  const aluno = s.acceptInvite(db, s.invite(db, 't1', 'Ana', 'ana@x.test'), true);
  const plan: s.Plan = { id: 'p', studentId: aluno, name: 'Plano', status: 'draft', days: [{ id: 'd', name: 'A', items: [{ exerciseId: 'supino', sets: 2, reps: '10', loadKg: 20, restSeconds: 60 }] }] };
  return { db, aluno, plan };
}

test('convite: exige consentimento e nao vale duas vezes', () => {
  const db = s.seed();
  const token = s.invite(db, 't1', 'Ana', 'ana@x.test');
  assert.throws(() => s.acceptInvite(db, token, false));
  s.acceptInvite(db, token, true);
  assert.throws(() => s.acceptInvite(db, token, true));
});

test('rascunho fica invisivel para o aluno; outro personal nao ve nem edita', () => {
  const { db, aluno, plan } = setup();
  s.savePlan(db, 't1', plan);
  assert.equal(s.planFor(db, aluno, aluno), undefined);
  assert.equal(s.planFor(db, 't2', aluno), undefined);
  assert.throws(() => s.savePlan(db, 't2', plan));
  s.savePlan(db, 't1', { ...plan, status: 'published' });
  assert.equal(s.planFor(db, aluno, aluno)?.name, 'Plano');
});

test('nao publica dia vazio nem exercicio repetido', () => {
  const { db, plan } = setup();
  assert.throws(() => s.savePlan(db, 't1', { ...plan, status: 'published', days: [{ id: 'd', name: 'A', items: [] }] }));
  const item = plan.days[0].items[0];
  assert.throws(() => s.savePlan(db, 't1', { ...plan, days: [{ id: 'd', name: 'A', items: [item, item] }] }));
});

test('executar: registra, marca pulado e calcula volume', () => {
  const { db, aluno, plan } = setup();
  s.savePlan(db, 't1', { ...plan, status: 'published' });
  const id = s.startSession(db, aluno, 'd');
  assert.equal(s.startSession(db, aluno, 'd'), id);
  s.logSet(db, aluno, id, { exerciseId: 'supino', setNumber: 1, reps: 10, loadKg: 20, status: 'done' });
  assert.throws(() => s.logSet(db, 't1', id, { exerciseId: 'supino', setNumber: 2, reps: 1, loadKg: 1, status: 'done' }));
  s.finishSession(db, aluno, id);
  const done = s.sessionById(db, 't1', id)!;
  assert.equal(s.volumeKg(done), 200);
  assert.equal(done.logs.filter((l) => l.status === 'skipped').length, 1);
  assert.equal(s.sessionById(db, 't2', id), undefined);
  assert.equal(s.sessionsOf(db, 't2', aluno).length, 0);
});
