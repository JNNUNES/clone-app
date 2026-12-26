import type { Muscle } from '@/lib/catalog';

// Desenho proprio, em metade esquerda espelhada (centro em x=60).
const HEAD = 'M60 8 a12 14 0 1 0 .01 0Z';
const NEUTRAL = {
  front: ['M54 34 L60 34 L60 52 L54 50Z', 'M15 141 a5 6 0 1 0 .01 0Z', 'M37 78 L42 82 L43 113 L39 121 L38 100Z', 'M41 191 L51 191 Q51 216 47 240 L41 240 Q36 214 41 191Z', 'M41 243 L48 243 L48 251 L35 251Z'],
  back: ['M15 141 a5 6 0 1 0 .01 0Z', 'M39 102 L45 106 L43 117 L39 119Z', 'M42 230 L48 230 L48 242 L42 242Z', 'M41 245 L48 245 L48 251 L37 251Z'],
};
const ARM: [Muscle, string] = ['Antebraço', 'M19 104 L28.5 107 Q27 124 21 138 L14 136 Q13.5 118 19 104Z'];
const SHOULDER: [Muscle, string] = ['Ombros', 'M40 50 Q26 51 24 69 L33.5 73 Q36 61 43 53Z'];
const UPPER = 'M23.5 72 L33.5 76 Q34 91 29 104 L19.5 101 Q18.5 85 23.5 72Z';
const REGIONS: Record<'front' | 'back', [Muscle, string][]> = {
  front: [
    ['Trapézio', 'M52.5 37 L52.5 49.5 L42 49.5 Q49 46 52.5 37Z'], SHOULDER,
    ['Peito', 'M59 53.5 L45 53.5 Q37 62 37.5 74 Q46 83 59 78Z'], ['Bíceps', UPPER], ARM,
    ['Abdômen', 'M59 81 Q50 84 44 81.5 L45 113 Q50 126 59 129Z'],
    ['Adutores', 'M52 133 L59 135 L58 147 Q57 160 54 172 Q55 150 52 133Z'],
    ['Quadríceps', 'M40.5 119 Q45 128 50 132 Q54 158 50.5 187 L41 187 Q33 150 40.5 119Z'],
  ],
  back: [
    ['Trapézio', 'M59 34 L54 34 Q52 46 42 50 Q53 68 59 88Z'], SHOULDER,
    ['Costas', 'M42.5 54 Q50 72 58 92 L58 101 L46 104 Q36 88 36.5 73Z'], ['Tríceps', UPPER], ARM,
    ['Lombar', 'M59 104 L47.5 107 L45.5 118 L59 120Z'],
    ['Glúteos', 'M59 123 L44 120.5 Q35 131 39.5 146 Q50 153 59 147Z'],
    ['Posterior de coxa', 'M39.5 150 Q49 156 57.5 151 Q57 172 51 190 L41 190 Q35 168 39.5 150Z'],
    ['Panturrilha', 'M41 193 L51 193 Q54 211 48 227 L42 227 Q35 211 41 193Z'],
  ],
};
export const sideOf = (m: Muscle): 'front' | 'back' => (REGIONS.front.some(([x]) => x === m) ? 'front' : 'back');
const MIRROR = 'matrix(-1 0 0 1 120 0)';

/** `level` de 0 a 1 por musculo. E apoio visual: quem usa precisa mostrar a mesma informacao em texto. */
export function BodyMap({ level, side, onPick }: { level: Partial<Record<Muscle, number>>; side?: 'front' | 'back'; onPick?: (m: Muscle) => void }) {
  return (
    <div className="body-map" aria-hidden>
      {(side ? [side] : (['front', 'back'] as const)).map((s) => (
        <svg key={s} viewBox="8 4 104 250">
          <path d={HEAD} fill="var(--c-body)" />
          {['', MIRROR].map((transform) => (
            <g key={transform} transform={transform || undefined}>
              {NEUTRAL[s].map((d) => <path key={d} d={d} fill="var(--c-body)" />)}
              {REGIONS[s].map(([m, d]) => (
                <path key={m} d={d} className={onPick && 'pick'} onClick={onPick && (() => onPick(m))}
                  fill={level[m] ? `color-mix(in oklab, var(--c-accent) ${Math.round(35 + 65 * level[m])}%, var(--c-body))` : 'var(--c-body-muscle)'} />
              ))}
            </g>
          ))}
        </svg>
      ))}
    </div>
  );
}
/** Principal cheio, secundarios mais fracos. */
export const levels = (muscles: Muscle[]) => Object.fromEntries(muscles.map((m, i) => [m, i ? 0.25 : 1])) as Partial<Record<Muscle, number>>;
