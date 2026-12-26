import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { CATALOG, MUSCLES } from './catalog.ts';
import * as i from './insights.ts';
import { PROGRAMS, programPlan } from './programs.ts';
import * as s from './store.ts';

const none: i.Filter = { q: '', muscle: '', equipment: '', onlyFavorites: false };
const session = (startedAt: string, logs: [string, number | null, number | null][], finished = true): s.Session => ({
  id: startedAt, studentId: 'a', dayId: 'd', dayName: 'A', items: [], startedAt, comment: '',
  finishedAt: finished ? new Date(Date.parse(startedAt) + 30 * 60000).toISOString() : null,
  logs: logs.map(([exerciseId, reps, loadKg], n) => ({ exerciseId, setNumber: n + 1, reps, loadKg, status: 'done' })),
});

test('catalogo: ids e nomes unicos e igual ao das migracoes', () => {
  assert.equal(new Set(CATALOG.map((e) => e.id)).size, CATALOG.length);
  assert.equal(new Set(CATALOG.map((e) => e.name)).size, CATALOG.length);
  const dir = new URL('../../../supabase/migrations/', import.meta.url);
  const sql = readdirSync(dir).map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n');
  for (const e of CATALOG)
    assert.ok(sql.includes(`('${e.name}', '${e.equipment}', array[${e.muscles.map((m) => `'${m}'`).join(',')}], '${e.instructions}')`), e.name);
  for (const m of MUSCLES) assert.ok(CATALOG.some((e) => e.muscles[0] === m), m);
});

test('filtro: sem acento, musculo principal primeiro, favoritos', () => {
  const names = (f: Partial<i.Filter>, fav: string[] = []) => i.filterExercises(CATALOG, { ...none, ...f }, new Set(fav)).map((e) => e.id);
  assert.ok(names({ q: 'triceps corda' }).includes('triceps-corda'));
  const chest = names({ muscle: 'Tríceps' });
  assert.equal(CATALOG.find((e) => e.id === chest[0])!.muscles[0], 'Tríceps');
  assert.ok(chest.indexOf('supino') > chest.indexOf('triceps-testa'));
  assert.deepEqual(names({ onlyFavorites: true }, ['remo']), ['remo']);
  assert.deepEqual(names({ q: 'xyz' }), []);
});

test('historico do exercicio e 1RM', () => {
  assert.equal(i.oneRepMax(100, 1), 100);
  assert.equal(i.oneRepMax(100, 20), 0);
  const list = [session('2026-12-20T10:00:00Z', [['supino', 10, 30], ['supino', 8, 40]]), session('2026-12-10T10:00:00Z', [['supino', 10, 30]]), session('2026-12-21T10:00:00Z', [['supino', 1, 99]], false)];
  const h = i.exerciseHistory(list, 'supino');
  assert.deepEqual(h.map((p) => p.topLoad), [30, 40]);
  assert.equal(h[1].volume, 620);
  assert.equal(h[1].oneRm, 50.7);
});

test('atividade respeita o periodo e o musculo principal', () => {
  const now = new Date(2026, 11, 26, 12);
  const at = (d: number) => new Date(2026, 11, d, 0, 5).toISOString();
  const list = [session(at(20), [['supino', 10, 20], ['remada', 10, null]]), session(at(19), [['rosca', 10, 10]])];
  const a = i.activity(list, CATALOG, 7, now);
  assert.deepEqual([a.workouts, a.minutes, a.sets, a.reps, a.volume], [1, 30, 2, 20, 200]);
  assert.deepEqual(a.byMuscle.map((m) => m.muscle).sort(), ['Costas', 'Peito']);
  assert.equal(i.activity(list, CATALOG, 14, now).workouts, 2);
});

test('medidas: uma por dia, so o aluno grava, personal do aluno ve', () => {
  const db = s.seed();
  const ana = s.acceptInvite(db, s.invite(db, 't1', 'Ana', 'ana@x.test'), true);
  const m = (patch: Partial<s.Measurement>): s.Measurement => ({ id: s.uid(), studentId: ana, date: '2026-01-10', weightKg: 70, bodyFatPct: null, girthsCm: {}, ...patch });
  s.saveMeasurement(db, ana, m({}));
  s.saveMeasurement(db, ana, m({ weightKg: 71 }));
  s.saveMeasurement(db, ana, m({ date: '2026-01-20', girthsCm: { cintura: 80 } }));
  assert.deepEqual(s.measurementsOf(db, 't1', ana).map((x) => x.weightKg), [70, 71]);
  assert.equal(s.measurementsOf(db, 'outro', ana).length, 0);
  for (const bad of [{ weightKg: NaN }, { weightKg: 5 }, { date: '2999-01-01' }, { weightKg: null }, { girthsCm: { x: 50 } }])
    assert.throws(() => s.saveMeasurement(db, ana, m(bad)));
  assert.throws(() => s.saveMeasurement(db, 't1', m({})));
  s.saveBody(db, ana, { userId: ana, heightCm: 170, weightGoalKg: 65 });
  assert.equal(s.bodyOf(db, 't1', ana)?.weightGoalKg, 65);
  assert.throws(() => s.saveBody(db, 't1', { userId: ana, heightCm: 1, weightGoalKg: null }));
});

test('planos prontos: exercicios existem e o plano e valido', () => {
  assert.equal(new Set(PROGRAMS.map((p) => p.id)).size, PROGRAMS.length);
  for (const p of PROGRAMS) {
    const plan = programPlan(p, CATALOG, 'a');
    assert.deepEqual(plan.days.map((d) => d.items.length), p.days.map((d) => d.items.length), p.id);
    s.checkPlan(plan);
    for (const d of plan.days) { assert.ok(d.weekday != null); const m = i.estimateMinutes(d); assert.ok(m >= 8 && m <= 90, `${p.id} ${m}`); }
  }
});

test('meta em tempo nao vira repeticao nem volume', () => {
  assert.deepEqual(['10', '8 a 12', '10 sem falha', '30 s', '30s', '20 seg', '15 min'].map(s.repUnit), ['reps', 'reps', 'reps', 's', 's', 's', 'min']);
  const x = session(new Date().toISOString(), [['prancha', 40, 5], ['supino', 10, 20]]);
  x.items = [{ exerciseId: 'prancha', sets: 1, reps: '40 s', loadKg: null, restSeconds: 0 }];
  assert.equal(s.volumeKg(x), 200);
  assert.equal(i.activity([x], CATALOG, 7).reps, 10);
  assert.equal(i.exerciseHistory([x], 'prancha')[0].unit, 's');
});

test('rotinas: aluno cria varias; personal ve, mas nao edita nem apaga; plano do personal fica separado', () => {
  const db = s.seed();
  const ana = s.acceptInvite(db, s.invite(db, 't1', 'Ana', 'ana@x.test'), true);
  const a = programPlan(PROGRAMS[0], db.exercises, ana), b = programPlan(PROGRAMS[1], db.exercises, ana);
  s.savePlan(db, ana, a);
  s.savePlan(db, ana, b);
  assert.equal(s.planFor(db, ana, ana), undefined);
  assert.equal(s.routinesOf(db, 't1', ana).length, 2);
  assert.equal(s.routinesOf(db, 'outro', ana).length, 0);
  assert.throws(() => s.savePlan(db, 't1', { ...a, name: 'x' }));
  const plan = { ...programPlan(PROGRAMS[2], db.exercises, ana), own: false };
  s.savePlan(db, 't1', plan);
  assert.throws(() => s.savePlan(db, ana, { ...plan, name: 'x' }));
  s.deleteRoutine(db, 't1', a.id);
  s.deleteRoutine(db, ana, plan.id);
  assert.equal(db.plans.length, 3);
  assert.ok(s.startSession(db, ana, b.days[1].id));
  s.deleteRoutine(db, ana, b.id);
  assert.deepEqual(s.routinesOf(db, ana, ana).map((r) => r.id), [a.id]);
  assert.equal(s.sessionsOf(db, ana, ana).length, 1);
});
