// Planos prontos, escritos por nos. Usam os ids de catalog.ts; o aluno copia e ajusta.
import { CATALOG, type Exercise } from './catalog.ts';
import { uid, type Plan } from './store.ts';

export const LEVELS = ['Iniciante', 'Intermediário', 'Avançado'] as const;
export const GOALS = ['Hipertrofia', 'Força', 'Condicionamento', 'Emagrecimento'] as const;
export const PLACES = ['Academia', 'Casa'] as const;
type Row = [exercise: string, sets: number, reps: string, rest: number];
export type Program = {
  id: string; name: string; about: string; focus: string;
  level: (typeof LEVELS)[number]; goal: (typeof GOALS)[number]; place: (typeof PLACES)[number];
  days: { name: string; items: Row[] }[];
};

export const PROGRAMS: Program[] = [
  { id: 'comecar', name: 'Começar do zero', level: 'Iniciante', goal: 'Condicionamento', place: 'Academia', focus: 'Corpo todo',
    about: 'Dois treinos curtos, quase todos em máquinas, para aprender os movimentos e criar o hábito.',
    days: [
      { name: 'Dia 1', items: [['bicicleta', 1, '8 min', 60], ['leg-press', 3, '12', 90], ['supino-maquina', 3, '12', 90], ['remada-maquina', 3, '12', 90], ['prancha', 3, '20 s', 45]] },
      { name: 'Dia 2', items: [['esteira', 1, '8 min', 60], ['cadeira-flexora', 3, '12', 90], ['puxada', 3, '12', 90], ['desenvolvimento-maquina', 3, '12', 90], ['ponte', 3, '12', 60]] },
    ] },
  { id: 'corpo-todo', name: 'Corpo todo três vezes', level: 'Iniciante', goal: 'Hipertrofia', place: 'Academia', focus: 'Corpo todo',
    about: 'Cada treino passa pelos principais grupos. Bom para quem já conhece os aparelhos e quer ganhar massa.',
    days: [
      { name: 'Treino A', items: [['agachamento-goblet', 3, '10', 90], ['supino-halteres', 3, '10', 90], ['remada-baixa', 3, '10', 90], ['elevacao-lateral', 2, '15', 60], ['abdominal', 3, '15', 45]] },
      { name: 'Treino B', items: [['terra-romeno', 3, '10', 90], ['puxada', 3, '10', 90], ['desenvolvimento', 3, '10', 90], ['rosca-alternada', 2, '12', 60], ['triceps-corda', 2, '12', 60]] },
      { name: 'Treino C', items: [['leg-press', 3, '12', 90], ['supino-inclinado', 3, '10', 90], ['remada-unilateral', 3, '10', 75], ['panturrilha-pe', 3, '15', 45], ['prancha', 3, '30 s', 45]] },
    ] },
  { id: 'superior-inferior', name: 'Superior e inferior', level: 'Intermediário', goal: 'Hipertrofia', place: 'Academia', focus: 'Corpo todo',
    about: 'Quatro dias alternando parte de cima e parte de baixo, com cada grupo treinado duas vezes na semana.',
    days: [
      { name: 'Superior 1', items: [['supino', 4, '8', 120], ['remada', 4, '8', 120], ['desenvolvimento', 3, '10', 90], ['puxada', 3, '10', 90], ['triceps-corda', 3, '12', 60]] },
      { name: 'Inferior 1', items: [['agachamento', 4, '8', 150], ['terra-romeno', 3, '10', 120], ['cadeira-extensora', 3, '12', 75], ['panturrilha-pe', 4, '12', 60], ['prancha', 3, '40 s', 45]] },
      { name: 'Superior 2', items: [['supino-inclinado', 4, '10', 90], ['remada-baixa', 4, '10', 90], ['elevacao-lateral', 4, '15', 60], ['face-pull', 3, '15', 60], ['rosca', 3, '10', 60]] },
      { name: 'Inferior 2', items: [['leg-press', 4, '12', 120], ['elevacao-pelvica', 4, '10', 90], ['mesa-flexora', 3, '12', 75], ['panturrilha-sentado', 4, '15', 45], ['elevacao-pernas', 3, '12', 45]] },
    ] },
  { id: 'empurrar-puxar-pernas', name: 'Empurrar, puxar e pernas', level: 'Intermediário', goal: 'Hipertrofia', place: 'Academia', focus: 'Corpo todo',
    about: 'Divide os músculos pelo tipo de movimento. Três dias que podem virar seis se você repetir a sequência.',
    days: [
      { name: 'Empurrar', items: [['supino', 4, '8', 120], ['supino-inclinado', 3, '10', 90], ['desenvolvimento', 3, '10', 90], ['elevacao-lateral', 3, '15', 60], ['triceps-testa', 3, '12', 60]] },
      { name: 'Puxar', items: [['puxada', 4, '10', 90], ['remada', 4, '8', 120], ['face-pull', 3, '15', 60], ['rosca', 3, '10', 60], ['rosca-martelo', 3, '12', 60]] },
      { name: 'Pernas', items: [['agachamento', 4, '8', 150], ['leg-press', 3, '12', 120], ['mesa-flexora', 4, '12', 75], ['cadeira-adutora', 3, '15', 60], ['panturrilha-pe', 4, '15', 45]] },
    ] },
  { id: 'cinco-dias', name: 'Cinco dias de volume', level: 'Avançado', goal: 'Hipertrofia', place: 'Academia', focus: 'Um grupo por dia',
    about: 'Muito volume por grupo e recuperação longa entre repetições do mesmo músculo. Para quem já treina há bastante tempo.',
    days: [
      { name: 'Peito', items: [['supino', 4, '8', 120], ['supino-inclinado', 4, '10', 90], ['peck-deck', 3, '12', 60], ['crossover', 3, '15', 60], ['flexao', 2, '15', 60]] },
      { name: 'Costas', items: [['barra-fixa', 4, '8', 120], ['remada', 4, '8', 120], ['remada-baixa', 3, '10', 90], ['pulldown', 3, '15', 60], ['encolhimento', 4, '12', 60]] },
      { name: 'Pernas', items: [['agachamento', 5, '6', 180], ['terra-romeno', 4, '8', 120], ['leg-press', 3, '15', 120], ['cadeira-extensora', 3, '15', 60], ['panturrilha-pe', 5, '12', 45]] },
      { name: 'Ombros', items: [['desenvolvimento', 4, '8', 120], ['elevacao-lateral', 4, '15', 60], ['crucifixo-inverso', 4, '15', 60], ['elevacao-frontal', 3, '12', 60], ['abdominal-polia', 4, '12', 60]] },
      { name: 'Braços', items: [['rosca', 4, '8', 75], ['triceps-testa', 4, '10', 75], ['rosca-scott', 3, '12', 60], ['triceps-corda', 3, '15', 60], ['rosca-punho', 3, '15', 45]] },
    ] },
  { id: 'forca-basica', name: 'Força nos básicos', level: 'Intermediário', goal: 'Força', place: 'Academia', focus: 'Movimentos com barra',
    about: 'Poucas repetições, descanso longo e foco em subir a carga aos poucos sem perder a técnica.',
    days: [
      { name: 'Agachamento', items: [['agachamento', 5, '5', 180], ['supino', 3, '5', 180], ['remada', 3, '8', 120], ['prancha', 3, '40 s', 60]] },
      { name: 'Terra', items: [['terra', 4, '4', 210], ['desenvolvimento', 4, '6', 150], ['puxada', 3, '8', 120], ['extensao-lombar', 3, '12', 60]] },
      { name: 'Supino', items: [['supino', 5, '5', 180], ['agachamento', 3, '5', 180], ['remada-unilateral', 3, '8', 90], ['elevacao-pernas', 3, '12', 60]] },
    ] },
  { id: 'casa-sem-aparelhos', name: 'Casa sem aparelhos', level: 'Iniciante', goal: 'Condicionamento', place: 'Casa', focus: 'Corpo todo',
    about: 'Só o peso do corpo e um banco ou cadeira firme. Cabe em pouco espaço e pouco tempo.',
    days: [
      { name: 'Dia 1', items: [['agachamento-corpo', 3, '15', 45], ['flexao', 3, '8', 60], ['ponte', 3, '15', 45], ['prancha', 3, '20 s', 45]] },
      { name: 'Dia 2', items: [['mergulho-banco', 3, '10', 60], ['agachamento-corpo', 3, '20', 45], ['abdominal', 3, '15', 45], ['prancha-lateral', 2, '20 s', 45]] },
      { name: 'Dia 3', items: [['flexao', 4, '8', 60], ['ponte', 4, '15', 45], ['elevacao-pernas', 3, '10', 45], ['agachamento-corpo', 3, '15', 45]] },
    ] },
  { id: 'casa-halteres', name: 'Um par de halteres', level: 'Intermediário', goal: 'Hipertrofia', place: 'Casa', focus: 'Corpo todo',
    about: 'Treino completo em casa com halteres e um banco. Aumente as repetições quando a carga ficar leve.',
    days: [
      { name: 'Parte de cima', items: [['supino-halteres', 4, '10', 90], ['remada-unilateral', 4, '10', 75], ['desenvolvimento', 3, '10', 75], ['rosca-alternada', 3, '12', 60], ['triceps-frances', 3, '12', 60]] },
      { name: 'Parte de baixo', items: [['bulgaro', 4, '10', 90], ['agachamento-sumo', 4, '12', 90], ['subida-banco', 3, '10', 75], ['ponte', 3, '20', 45]] },
      { name: 'Corpo todo', items: [['afundo', 3, '10', 75], ['flexao', 3, '12', 60], ['remada-unilateral', 3, '12', 60], ['elevacao-lateral', 3, '15', 45], ['prancha', 3, '40 s', 45]] },
    ] },
  { id: 'gluteos-pernas', name: 'Glúteos e pernas', level: 'Intermediário', goal: 'Hipertrofia', place: 'Academia', focus: 'Glúteos',
    about: 'Dois dias de pernas com ênfase em glúteos e um dia de parte de cima para manter o equilíbrio.',
    days: [
      { name: 'Glúteos', items: [['elevacao-pelvica', 4, '10', 120], ['bulgaro', 3, '10', 90], ['gluteo-polia', 3, '15', 60], ['cadeira-abdutora', 3, '20', 45]] },
      { name: 'Parte de cima', items: [['puxada', 3, '12', 75], ['supino-maquina', 3, '12', 75], ['remada-baixa', 3, '12', 75], ['elevacao-lateral', 3, '15', 45], ['prancha', 3, '30 s', 45]] },
      { name: 'Pernas', items: [['agachamento', 4, '10', 120], ['terra-romeno', 4, '10', 90], ['cadeira-flexora', 3, '12', 60], ['agachamento-sumo', 3, '12', 75], ['panturrilha-sentado', 4, '15', 45]] },
    ] },
  { id: 'ritmo', name: 'Ritmo e resistência', level: 'Iniciante', goal: 'Emagrecimento', place: 'Academia', focus: 'Cardio e força',
    about: 'Força com pouco descanso e cardio no final. Perder peso depende também da alimentação: converse com um nutricionista.',
    days: [
      { name: 'Dia 1', items: [['agachamento-goblet', 3, '15', 45], ['supino-maquina', 3, '15', 45], ['puxada', 3, '15', 45], ['esteira', 1, '20 min', 0]] },
      { name: 'Dia 2', items: [['leg-press', 3, '15', 45], ['remada-maquina', 3, '15', 45], ['desenvolvimento-maquina', 3, '15', 45], ['bicicleta', 1, '20 min', 0]] },
      { name: 'Dia 3', items: [['swing', 4, '15', 60], ['afundo', 3, '12', 60], ['flexao', 3, '10', 60], ['remo', 1, '12 min', 0]] },
    ] },
  { id: 'bracos-ombros', name: 'Ênfase em braços e ombros', level: 'Avançado', goal: 'Hipertrofia', place: 'Academia', focus: 'Braços e ombros',
    about: 'Mantém pernas, peito e costas em dia e dedica mais séries a braços e ombros.',
    days: [
      { name: 'Ombros e tríceps', items: [['desenvolvimento', 4, '8', 120], ['elevacao-lateral-polia', 4, '15', 60], ['triceps-testa', 4, '10', 75], ['triceps-corda', 3, '15', 60]] },
      { name: 'Pernas', items: [['agachamento', 4, '8', 150], ['mesa-flexora', 4, '10', 90], ['cadeira-extensora', 3, '12', 75], ['panturrilha-pe', 4, '12', 60]] },
      { name: 'Costas e bíceps', items: [['barra-fixa', 4, '8', 120], ['remada-baixa', 3, '10', 90], ['rosca', 4, '8', 75], ['rosca-martelo', 3, '12', 60]] },
      { name: 'Peito e braços', items: [['supino', 4, '8', 120], ['crucifixo', 3, '12', 75], ['rosca-scott', 3, '12', 60], ['triceps-frances', 3, '12', 60], ['crucifixo-inverso', 3, '15', 60]] },
    ] },
  { id: 'centro-forte', name: 'Centro do corpo forte', level: 'Iniciante', goal: 'Condicionamento', place: 'Casa', focus: 'Abdômen e lombar',
    about: 'Dois treinos curtos de abdômen, lombar e glúteos. Funciona bem junto com outra rotina.',
    days: [
      { name: 'Estabilidade', items: [['prancha', 4, '30 s', 45], ['prancha-lateral', 3, '20 s', 45], ['ponte', 3, '15', 45]] },
      { name: 'Movimento', items: [['abdominal', 3, '15', 45], ['elevacao-pernas', 3, '10', 45], ['extensao-lombar', 3, '12', 60], ['ponte', 3, '15', 45]] },
    ] },
];

const WEEK: Record<number, number[]> = { 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5] };

/** Copia para uma rotina do aluno. No banco os ids sao outros; o nome e a ligacao com o catalogo. */
export function programPlan(p: Program, exercises: Exercise[], studentId: string): Plan {
  const byName = new Map(exercises.map((e) => [e.name, e.id]));
  const real = new Map(CATALOG.map((e) => [e.id, byName.get(e.name)]));
  return {
    id: uid(), studentId, name: p.name, status: 'published', own: true,
    days: p.days.map((d, n) => ({
      id: uid(), name: d.name, weekday: WEEK[p.days.length]?.[n] ?? null,
      items: d.items.flatMap(([id, sets, reps, restSeconds]) => { const exerciseId = real.get(id); return exerciseId ? [{ exerciseId, sets, reps, loadKg: null, restSeconds }] : []; }),
    })),
  };
}
