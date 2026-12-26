// Calculos das telas do aluno. Consideram so treinos encerrados e series feitas.
import { MUSCLES, type Exercise, type Muscle } from './catalog.ts';
import { dayKey, logUnit, repUnit, volumeKg, type Day, type Session } from './store.ts';

const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export type Filter = { q: string; muscle: string; equipment: string; onlyFavorites: boolean };
/** Busca sem diferenciar acentos. Quem tem o musculo como principal vem primeiro. */
export function filterExercises(list: Exercise[], f: Filter, favorites: Set<string>): Exercise[] {
  const words = plain(f.q).split(/\s+/).filter(Boolean);
  return list
    .filter((e) => (!f.muscle || e.muscles.includes(f.muscle as Muscle)) && (!f.equipment || e.equipment === f.equipment) && (!f.onlyFavorites || favorites.has(e.id)))
    .filter((e) => { const text = plain([e.name, e.equipment, ...e.muscles].join(' ')); return words.every((w) => text.includes(w)); })
    .sort((a, b) => Number(b.muscles[0] === f.muscle) - Number(a.muscles[0] === f.muscle) || a.name.localeCompare(b.name, 'pt-BR'));
}

/** Formula de Epley; acima de 12 repeticoes a estimativa deixa de ser util. */
export const oneRepMax = (loadKg: number, reps: number) => (reps < 1 || reps > 12 ? 0 : reps === 1 ? loadKg : loadKg * (1 + reps / 30));

export type ExercisePoint = { sessionId: string; date: string; sets: { reps: number; loadKg: number }[]; volume: number; topLoad: number; oneRm: number; reps: number; unit: 'reps' | 's' | 'min' };
/** Um ponto por treino em que o exercicio foi feito, do mais antigo para o mais novo. */
export function exerciseHistory(sessions: Session[], exerciseId: string): ExercisePoint[] {
  return sessions.filter((s) => s.finishedAt).map((s) => {
    const sets = s.logs.filter((l) => l.exerciseId === exerciseId && l.status === 'done').map((l) => ({ reps: l.reps ?? 0, loadKg: l.loadKg ?? 0 }));
    const unit = logUnit(s, exerciseId);
    return {
      unit, sessionId: s.id, date: s.startedAt, sets,
      volume: unit !== 'reps' ? 0 : sets.reduce((t, x) => t + x.reps * x.loadKg, 0),
      topLoad: Math.max(0, ...sets.map((x) => x.loadKg)),
      oneRm: unit !== 'reps' ? 0 : Math.round(Math.max(0, ...sets.map((x) => oneRepMax(x.loadKg, x.reps))) * 10) / 10,
      reps: sets.reduce((t, x) => t + x.reps, 0),
    };
  }).filter((p) => p.sets.length).sort((a, b) => a.date.localeCompare(b.date));
}

/** Totais dos ultimos `days` dias, contando hoje. */
export function activity(sessions: Session[], exercises: Exercise[], days: number, now = new Date()) {
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1);
  const list = sessions.filter((s) => s.finishedAt && new Date(s.startedAt) >= from);
  const done = list.flatMap((s) => s.logs.filter((l) => l.status === 'done'));
  const main = new Map(exercises.map((e) => [e.id, e.muscles[0]]));
  const count = new Map<Muscle, number>();
  for (const l of done) { const m = main.get(l.exerciseId); if (m) count.set(m, (count.get(m) ?? 0) + 1); }
  return {
    workouts: list.length,
    minutes: Math.round(list.reduce((t, s) => t + (Date.parse(s.finishedAt!) - Date.parse(s.startedAt)) / 60000, 0)),
    sets: done.length,
    reps: list.reduce((t, s) => t + s.logs.reduce((n, l) => n + (l.status === 'done' && logUnit(s, l.exerciseId) === 'reps' ? l.reps ?? 0 : 0), 0), 0),
    volume: list.reduce((t, s) => t + volumeKg(s), 0),
    byMuscle: MUSCLES.flatMap((m) => (count.has(m) ? [{ muscle: m, sets: count.get(m)! }] : [])).sort((a, b) => b.sets - a.sets),
  };
}

/** Estimativa: 40 s por serie de repeticoes (ou o tempo pedido) mais o descanso. */
export const estimateMinutes = (day: Pick<Day, 'items'>) => Math.round(day.items.reduce((t, i) => {
  const unit = repUnit(i.reps), n = parseInt(i.reps, 10) || 0;
  return t + i.sets * ((unit === 'min' ? n * 60 : unit === 's' ? n : 40) + i.restSeconds);
}, 0) / 60);

export const trainedDays = (sessions: Session[]) => new Set(sessions.filter((s) => s.finishedAt).map((s) => dayKey(new Date(s.startedAt))));
/** Semanas do mes comecando no domingo; null fora do mes. */
export function monthGrid(year: number, month: number): (Date | null)[] {
  const blanks = new Date(year, month, 1).getDay();
  const total = new Date(year, month + 1, 0).getDate();
  return [...Array<null>(blanks).fill(null), ...Array.from({ length: total }, (_, i) => new Date(year, month, i + 1))];
}
export const bmi = (weightKg: number, heightCm: number) => weightKg / (heightCm / 100) ** 2;
