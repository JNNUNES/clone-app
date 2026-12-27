'use client';
import Link from 'next/link';
import { useState } from 'react';
import { BodyMap, levels, sideOf } from '@/components/body-map';
import { Favorite } from '@/components/favorite';
import { Page } from '@/components/ui';
import { EQUIPMENT, MUSCLES } from '@/lib/catalog';
import { filterExercises, type Filter } from '@/lib/insights';
import { activeExercises, favoritesOf } from '@/lib/store';

const none: Filter = { q: '', muscle: '', equipment: '', onlyFavorites: false };
let last = none; // mantem os filtros ao voltar de um exercicio

export default function Exercicios() {
  const [f, setF] = useState(last);
  const set = (patch: Partial<Filter>) => { last = { ...f, ...patch }; setF(last); };
  return (
    <Page role="student" title="Exercícios">
      {(db, me) => {
        const favorites = favoritesOf(db, me.id);
        const found = filterExercises(activeExercises(db), f, favorites);
        return (
          <>
            <input className="input" type="search" aria-label="Buscar exercício" placeholder="Nome, músculo ou aparelho" value={f.q} onChange={(e) => set({ q: e.target.value })} />
            <div className="filters">
              <label className="field">Músculo
                <select className="input" value={f.muscle} onChange={(e) => set({ muscle: e.target.value })}><option value="">Todos</option>{MUSCLES.map((m) => <option key={m}>{m}</option>)}</select>
              </label>
              <label className="field">Equipamento
                <select className="input" value={f.equipment} onChange={(e) => set({ equipment: e.target.value })}><option value="">Todos</option>{EQUIPMENT.map((m) => <option key={m}>{m}</option>)}</select>
              </label>
            </div>
            <details className="card"><summary>Escolher no corpo</summary>
              <BodyMap level={f.muscle ? { [f.muscle]: 1 } : {}} onPick={(m) => set({ muscle: f.muscle === m ? '' : m })} />
            </details>
            <div className="between">
              <p className="muted" role="status">{found.length} {found.length === 1 ? 'exercício' : 'exercícios'}</p>
              <div className="row">
                {(f.q || f.muscle || f.equipment || f.onlyFavorites) && <button className="btn ghost" onClick={() => set(none)}>Limpar</button>}
                <button className={`btn ${f.onlyFavorites ? '' : 'sec'}`} aria-pressed={f.onlyFavorites} onClick={() => set({ onlyFavorites: !f.onlyFavorites })}>Só favoritos</button>
              </div>
            </div>
            {found.length === 0 && <p className="card muted">{f.onlyFavorites && favorites.size === 0 ? 'Toque na estrela de um exercício para guardá-lo aqui.' : 'Nenhum exercício com esses filtros.'}</p>}
            <ul className="list">
              {found.map((e) => (
                <li key={e.id} className="exercise">
                  <Link href={`/aluno/exercicios/ver?id=${e.id}`}>
                    <BodyMap level={levels(e.muscles)} side={sideOf(e.muscles[0])} />
                    <span><b>{e.name}</b><br /><span className="muted">{e.muscles[0]} · {e.equipment}</span></span>
                  </Link>
                  <Favorite id={e.id} name={e.name} on={favorites.has(e.id)} />
                </li>
              ))}
            </ul>
          </>
        );
      }}
    </Page>
  );
}
