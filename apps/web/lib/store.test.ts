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

test('administracao: so admin mexe na equipe, e ninguem no proprio acesso', () => {
  const { db, aluno, plan } = setup();
  s.savePlan(db, 't1', { ...plan, status: 'published' });
  for (const fn of [() => s.setTrainer(db, 't2', aluno, 't2'), () => s.inviteTrainer(db, 't2', 'X', 'x@x.test'), () => s.setAdmin(db, 't2', 't2', true), () => s.removeTrainer(db, 't2', 't1'), () => s.stats(db, 't2'), () => s.renameOrg(db, aluno, 'X')])
    assert.throws(fn, /administração/);
  assert.throws(() => s.setAdmin(db, 't1', 't1', false), /outro administrador/);
  assert.throws(() => s.setAdmin(db, 't1', aluno, true), /não encontrado/);

  s.setTrainer(db, 't1', aluno, 't2');
  assert.equal(s.trains(db, 't1', aluno), false);
  assert.equal(s.planFor(db, 't2', aluno)?.name, 'Plano');
  assert.throws(() => s.removeTrainer(db, 't1', 't2'), /Passe os alunos/);
  s.setTrainer(db, 't1', aluno, null);
  assert.equal(s.planFor(db, aluno, aluno)?.name, 'Plano'); // o aluno nao perde nada
  s.removeTrainer(db, 't1', 't2');
  assert.deepEqual(s.trainersOf(db).map((u) => u.id), ['t1']);

  const token = s.inviteTrainer(db, 't1', 'Bia', 'bia@x.test');
  const bia = s.acceptInvite(db, token, false);
  assert.equal(s.userById(db, bia)?.role, 'trainer');
  assert.deepEqual([s.studentsOf(db, bia).length, db.consents.length], [0, 1]);
  const other = s.invite(db, bia, 'Leo', 'leo@x.test');
  s.cancelInvite(db, 't1', db.invites.find((i) => i.token === other)!.id);
  assert.throws(() => s.acceptInvite(db, other, true));
});

test('administracao: total de treinos so a partir de 5 alunos', () => {
  const { db, aluno } = setup();
  s.finishSession(db, aluno, s.startQuick(db, aluno, [{ exerciseId: 'supino', sets: 1, reps: '10', loadKg: null, restSeconds: 0 }]));
  assert.deepEqual(s.stats(db, 't1'), { withoutPlan: [aluno], workouts30: null, active7: null });
  for (const n of [1, 2, 3, 4]) s.acceptInvite(db, s.invite(db, 't1', 'A', `${n}@x.test`), true);
  const { withoutPlan, ...totals } = s.stats(db, 't1');
  assert.equal(withoutPlan.length, 5);
  assert.deepEqual(totals, { workouts30: 1, active7: 1 });
});

test('exercicio proprio: valida, nao repete nome e arquivado sai das buscas', () => {
  const db = s.seed();
  const e: s.Exercise = { id: 'x', name: 'Supino da casa', muscles: ['Peito'], equipment: 'Barra', instructions: '' };
  assert.throws(() => s.saveExercise(db, 't1', { ...e, name: ' supino RETO ' }), /Já existe/);
  assert.throws(() => s.saveExercise(db, 't1', { ...e, muscles: [] }), /músculos/);
  assert.throws(() => s.saveExercise(db, 't1', { ...e, id: 'supino' }), /catálogo geral/);
  s.saveExercise(db, 't1', e);
  s.saveExercise(db, 't1', { ...e, archived: true });
  assert.equal(db.exercises.filter((x) => x.id === 'x').length, 1);
  assert.equal(s.activeExercises(db).some((x) => x.id === 'x'), false);
});
