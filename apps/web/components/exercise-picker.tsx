'use client';
import { useEffect, useRef, useState } from 'react';
import { isBasic, MUSCLES, type Exercise } from '@/lib/catalog';
import { filterExercises } from '@/lib/insights';
import { similar } from '@/lib/quick';
import { BodyMap, levels, sideOf } from './body-map';

type Props = { exercises: Exercise[]; /** Sem `current`, a janela serve para adicionar: busca e musculo em todo o catalogo. */ current?: Exercise; exclude: string[]; first?: string; note?: string; onPick: (e: Exercise) => void; onClose: () => void };
const LIMIT = 50;
/** Janela para trocar ou adicionar um exercicio: sugestoes parecidas ou busca em todo o catalogo. */
export function ExercisePicker({ exercises, current, exclude, first, note, onPick, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState('');
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  const free = exercises.filter((e) => !exclude.includes(e.id));
  const search = () => filterExercises(free, { q, muscle, equipment: '', onlyFavorites: false }, new Set());
  const found = q.trim() ? search()
    : !current ? search().sort((a, b) => Number(isBasic(b)) - Number(isBasic(a))) // os mais comuns primeiro
    : [...free.filter((e) => e.id === first), ...similar(current, free).filter((e) => e.id !== first).slice(0, 6)];
  const title = current ? `Trocar ${current.name}` : 'Adicionar exercício';
  return (
    <dialog ref={ref} className="dialog" aria-label={title} onClose={onClose}>
      <div>
        <div className="between"><h2>{title}</h2><button className="btn ghost" onClick={() => ref.current?.close()}>Cancelar</button></div>
        {note && <p className="muted">{note}</p>}
        <input className="input" type="search" aria-label={current ? 'Buscar outro exercício' : 'Buscar exercício'} placeholder={current ? 'Buscar outro' : 'Nome, músculo ou aparelho'} value={q} onChange={(e) => setQ(e.target.value)} />
        {!current && <label className="field">Músculo
          <select className="input" value={muscle} onChange={(e) => setMuscle(e.target.value)}><option value="">Todos</option>{MUSCLES.map((m) => <option key={m}>{m}</option>)}</select>
        </label>}
        {current && !q.trim() && found.length > 0 && <p className="muted">Trabalham {current.muscles[0].toLowerCase()}:</p>}
        {found.length === 0 && <p className="muted">{q.trim() || !current ? 'Nenhum exercício encontrado.' : 'Sem sugestão parecida. Use a busca.'}</p>}
        <ul className="list">
          {found.slice(0, LIMIT).map((e) => (
            <li key={e.id} className="exercise">
              <button className="pick-row" onClick={() => onPick(e)}>
                <BodyMap level={levels(e.muscles)} side={sideOf(e.muscles[0])} />
                <span><b>{e.name}</b><br /><span className="muted">{e.muscles[0]} · {e.equipment}{e.id === first && ' · original'}</span></span>
              </button>
            </li>
          ))}
        </ul>
        {found.length > LIMIT && <p className="muted">Mostrando {LIMIT} de {found.length}. Use a busca ou o músculo para achar os outros.</p>}
      </div>
    </dialog>
  );
}
