'use client';
import { useEffect, useRef, useState } from 'react';
import type { Exercise } from '@/lib/catalog';
import { filterExercises } from '@/lib/insights';
import { similar } from '@/lib/quick';
import { BodyMap, levels, sideOf } from './body-map';

type Props = { exercises: Exercise[]; current: Exercise; exclude: string[]; first?: string; note?: string; onPick: (e: Exercise) => void; onClose: () => void };
/** Janela para trocar um exercicio: sugestoes parecidas ou busca em todo o catalogo. */
export function ExercisePicker({ exercises, current, exclude, first, note, onPick, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [q, setQ] = useState('');
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  const free = exercises.filter((e) => !exclude.includes(e.id));
  const found = q.trim()
    ? filterExercises(free, { q, muscle: '', equipment: '', onlyFavorites: false }, new Set())
    : [...free.filter((e) => e.id === first), ...similar(current, free).filter((e) => e.id !== first).slice(0, 6)];
  return (
    <dialog ref={ref} className="dialog" aria-label={`Trocar ${current.name}`} onClose={onClose}>
      <div>
        <div className="between"><h2>Trocar {current.name}</h2><button className="btn ghost" onClick={() => ref.current?.close()}>Cancelar</button></div>
        {note && <p className="muted">{note}</p>}
        <input className="input" type="search" aria-label="Buscar outro exercício" placeholder="Buscar outro" value={q} onChange={(e) => setQ(e.target.value)} />
        {!q.trim() && found.length > 0 && <p className="muted">Trabalham {current.muscles[0].toLowerCase()}:</p>}
        {found.length === 0 && <p className="muted">{q.trim() ? 'Nenhum exercício encontrado.' : 'Sem sugestão parecida. Use a busca.'}</p>}
        <ul className="list">
          {found.map((e) => (
            <li key={e.id} className="exercise">
              <button className="pick-row" onClick={() => onPick(e)}>
                <BodyMap level={levels(e.muscles)} side={sideOf(e.muscles[0])} />
                <span><b>{e.name}</b><br /><span className="muted">{e.muscles[0]} · {e.equipment}{e.id === first && ' · original'}</span></span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  );
}
