// Troca de exercicio e treino imediato: sugestoes por regras simples, sem avaliacao individual.
import { defaultTarget, isAdvanced, isBasic, isStretch, needsGear, type Equipment, type Exercise, type Muscle } from './catalog.ts';
import { activity, estimateMinutes } from './insights.ts';
import { GOALS, LEVELS } from './programs.ts';
import { repUnit, type Item, type Session } from './store.ts';

/** Do mais parecido para o menos: mesmo musculo principal, musculos em comum, mesmo movimento (primeira palavra). */
export function similar(to: Exercise, list: Exercise[]): Exercise[] {
  const main = to.muscles[0], move = (e: Exercise) => e.name.split(' ')[0];
  const score = (e: Exercise) => (e.muscles[0] === main ? 10 : 0) + e.muscles.filter((m) => to.muscles.includes(m)).length + (move(e) === move(to) ? 2 : 0) + (isBasic(e) ? 1 : 0);
  return list.filter((e) => e.id !== to.id && e.muscles.includes(main) && isStretch(e) === isStretch(to)).sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name, 'pt-BR'));
}
/** Maior carga feita no treino mais recente com o exercicio. `sessions` vem do mais novo para o mais antigo. */
export function lastLoad(sessions: Session[], exerciseId: string): number | null {
  for (const s of sessions) {
    const loads = s.logs.flatMap((l) => (l.exerciseId === exerciseId && l.status === 'done' && l.loadKg ? [l.loadKg] : []));
    if (loads.length) return Math.max(...loads);
  }
  return null;
}
/** Mantem series, repeticoes e descanso; so usa a meta padrao se a unidade mudar (ex.: repeticoes para tempo). */
export function replacement(to: Exercise, old: Item, sessions: Session[]): Item {
  const target = defaultTarget(to);
  const same = repUnit(target.reps) === repUnit(old.reps);
  return { exerciseId: to.id, loadKg: lastLoad(sessions, to.id), ...(same ? { sets: old.sets, reps: old.reps, restSeconds: old.restSeconds } : target) };
}

export const KITS: Record<string, Equipment[]> = {
  'Academia': [],
  'Halteres': ['Halteres', 'Peso do corpo'],
  'Só peso do corpo': ['Peso do corpo'],
};
export const DURATIONS = [20, 30, 45, 60];
export type Prefs = { minutes: number; kit: string; level: (typeof LEVELS)[number]; goal: (typeof GOALS)[number]; muscles: Muscle[] };
export const DEFAULT_PREFS: Prefs = { minutes: 30, kit: 'Academia', level: 'Iniciante', goal: 'Hipertrofia', muscles: [] };

const SCHEME: Record<Prefs['goal'], [sets: number, reps: string, rest: number]> = {
  Hipertrofia: [3, '10', 90], Força: [4, '5', 150], Condicionamento: [3, '15', 45], Emagrecimento: [3, '15', 45],
};
const FULL_BODY: Muscle[] = ['Quadríceps', 'Peito', 'Costas', 'Posterior de coxa', 'Ombros', 'Abdômen', 'Glúteos', 'Bíceps', 'Tríceps', 'Panturrilha'];

/** Preenche o tempo passando pelos musculos em rodizio. Outro `variant` da outra selecao.
 *  Sem musculos escolhidos, comeca pelos menos treinados nos ultimos dias. */
export function quickWorkout(exercises: Exercise[], p: Prefs, sessions: Session[], favorites: Set<string>, variant = 0): Item[] {
  const kit = KITS[p.kit] ?? [];
  const pool = exercises.filter((e) => !isStretch(e) && (!kit.length || (kit.includes(e.equipment) && !needsGear(e))) && (p.level !== 'Iniciante' || !isAdvanced(e)));
  const recent = new Map(activity(sessions, exercises, 3).byMuscle.map((m) => [m.muscle, m.sets]));
  const targets = p.muscles.length ? p.muscles : [...FULL_BODY].sort((a, b) => (recent.get(a) ?? 0) - (recent.get(b) ?? 0));
  const [baseSets, reps, restSeconds] = SCHEME[p.goal];
  const sets = baseSets + (p.level === 'Avançado' ? 1 : p.level === 'Iniciante' && p.goal === 'Força' ? -1 : 0);
  const toItem = (e: Exercise): Item => {
    const target = defaultTarget(e);
    return { exerciseId: e.id, loadKg: lastLoad(sessions, e.id), ...(repUnit(target.reps) === 'reps' ? { sets, reps, restSeconds } : target) };
  };
  const chosen: { e: Exercise; item: Item }[] = [];
  const fits = (item: Item) => estimateMinutes({ items: [...chosen.map((c) => c.item), item] }) <= p.minutes + 2;
  const pick = (find: (e: Exercise) => boolean, change: (item: Item) => Partial<Item> = () => ({})) => {
    const found = pool.filter((e) => find(e) && !chosen.some((c) => c.e.id === e.id))
      .sort((a, b) => Number(favorites.has(b.id)) - Number(favorites.has(a.id)) || Number(isBasic(b)) - Number(isBasic(a)) || b.muscles.length - a.muscles.length);
    if (!found.length) return false;
    const e = found[variant % found.length], item = { ...toItem(e), ...change(toItem(e)) };
    if (chosen.length && !fits(item)) return false;
    chosen.push({ e, item });
    return true;
  };
  if (p.goal === 'Emagrecimento' && !targets.includes('Cardio')) pick((e) => e.muscles[0] === 'Cardio', (item) => (repUnit(item.reps) === 'min' ? { reps: p.minutes > 30 ? '15 min' : '10 min' } : {}));
  // primeiro exercicios em que o musculo e o principal; depois, os que tambem o trabalham
  for (const match of [(e: Exercise, m: Muscle) => e.muscles[0] === m, (e: Exercise, m: Muscle) => e.muscles.includes(m) && e.muscles[0] !== 'Cardio'])
    for (let added = true; added && chosen.length < 12;) {
      added = false;
      for (const m of targets) if (chosen.length < 12 && pick((e) => match(e, m))) added = true;
    }
  const rank = (e: Exercise) => (e.muscles[0] === 'Cardio' ? 3 : e.muscles[0] === 'Abdômen' ? 2 : e.muscles.length > 1 ? 0 : 1);
  return chosen.sort((a, b) => rank(a.e) - rank(b.e)).map((c) => c.item);
}
