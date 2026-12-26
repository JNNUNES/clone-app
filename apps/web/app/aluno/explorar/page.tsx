'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Page } from '@/components/ui';
import { GOALS, LEVELS, PLACES, PROGRAMS, type Program } from '@/lib/programs';

const FILTERS: [label: string, options: readonly string[], value: (p: Program) => string][] = [
  ['Frequência', ['2 dias', '3 dias', '4 dias', '5 dias'], (p) => `${p.days.length} dias`],
  ['Nível', LEVELS, (p) => p.level],
  ['Objetivo', GOALS, (p) => p.goal],
  ['Local', PLACES, (p) => p.place],
];
let last = ['', '', '', '']; // mantem os filtros ao voltar de um plano

export default function Explorar() {
  const [chosen, setChosen] = useState(last);
  const set = (next: string[]) => { last = next; setChosen(next); };
  const found = PROGRAMS.filter((p) => FILTERS.every(([, , value], n) => !chosen[n] || value(p) === chosen[n]));
  return (
    <Page role="student" title="Explorar">
      {() => (
        <>
          <p className="muted">Planos prontos para copiar para as suas rotinas e ajustar.</p>
          <div className="filters">
            {FILTERS.map(([label, options], n) => (
              <label key={label} className="field">{label}
                <select className="input" value={chosen[n]} onChange={(e) => set(chosen.map((c, k) => (k === n ? e.target.value : c)))}><option value="">Todos</option>{options.map((o) => <option key={o}>{o}</option>)}</select>
              </label>
            ))}
          </div>
          <div className="between">
            <p className="muted" role="status">{found.length} {found.length === 1 ? 'plano' : 'planos'}</p>
            {chosen.some(Boolean) && <button className="btn ghost" onClick={() => set(['', '', '', ''])}>Limpar</button>}
          </div>
          {found.length === 0 && <p className="card muted">Nenhum plano com esses filtros.</p>}
          <ul className="list">
            {found.map((p) => (
              <li key={p.id}><Link className="card" href={`/aluno/explorar/ver?id=${p.id}`}>
                <h2>{p.name}</h2>
                <p className="muted">{p.focus}</p>
                <p className="tags">{[`${p.days.length} dias`, p.level, p.goal, p.place].map((t) => <span key={t} className="tag">{t}</span>)}</p>
              </Link></li>
            ))}
          </ul>
        </>
      )}
    </Page>
  );
}
