// Desenho, video e origem de cada exercicio do catalogo geral. Os textos do app sao proprios.
import { CATALOG, type Exercise } from './catalog.ts';

export const SOURCES = {
  everkinetic: {
    name: 'Everkinetic', author: 'Greg Priday e colaboradores do Everkinetic', license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br', url: 'https://github.com/everkinetic/data',
    use: 'Desenhos dos exercícios, sem alteração.',
  },
  freeExerciseDb: {
    name: 'Free Exercise DB', author: 'yuhonas e colaboradores, a partir de wrkout/exercises.json', license: 'The Unlicense (domínio público)',
    licenseUrl: 'https://unlicense.org', url: 'https://github.com/yuhonas/free-exercise-db',
    use: 'Consulta de músculos e equipamentos. Nenhum texto e nenhuma foto foram copiados.',
  },
} as const;

/** `art`: codigo do desenho no Everkinetic. `data`: id no Free Exercise DB. `video`: video proprio, em public/videos ou https. */
export type Media = { art?: string; data?: string; video?: string };
export const MEDIA: Record<string, Media> = {
  'supino-declinado': { art: '0051', data: 'Decline_Barbell_Bench_Press' },
  'remada-cavalinho': { art: '0029', data: 'T-Bar_Row_with_Handle' },
  'hack-maquina': { art: '0123', data: 'Hack_Squat' },
  'rosca-concentrada': { art: '0220', data: 'Concentration_Curls' },
  'abdominal-bicicleta': { art: '0284', data: 'Air_Bike' },
};

// No banco os ids sao outros; o nome e a ligacao com o catalogo.
const byName = new Map(CATALOG.flatMap((e) => (MEDIA[e.id] ? [[e.name, MEDIA[e.id]] as const] : [])));
export const mediaOf = (e: Exercise): Media => (e.own ? {} : byName.get(e.name) ?? {});
export const drawings = (art: string) => [1, 2].map((n) => `/exercicios/${art}-${n}.svg`);
export const artUrl = (art: string) => `https://github.com/everkinetic/data/blob/446bb9a/dist/svg/${art}-tension.svg`;
export const dataUrl = (id: string) => `https://github.com/yuhonas/free-exercise-db/blob/main/exercises/${id}.json`;
