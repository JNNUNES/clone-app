'use client';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { BodyMap, levels, sideOf } from '@/components/body-map';
import { Page } from '@/components/ui';
import type { Exercise } from '@/lib/catalog';

export default function ExerciciosAdmin() {
  return (
    <Page role="trainer" admin title="Exercícios do negócio">
      {(db) => {
        const own = db.exercises.filter((e) => e.own).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
        const active = own.filter((e) => !e.archived), archived = own.filter((e) => e.archived);
        return (
          <>
            <p className="muted">Os seus aparecem junto dos {db.exercises.length - own.length} do catálogo do app, para toda a equipe e os alunos.</p>
            <Link className="btn" href="/admin/exercicios/editar?id=novo"><Plus size={18} aria-hidden /> Novo exercício</Link>
            {active.length === 0 && <p className="card muted">Nenhum exercício próprio ainda.</p>}
            <Lista list={active} />
            {archived.length > 0 && <details className="card"><summary>Arquivados ({archived.length})</summary><Lista list={archived} /></details>}
          </>
        );
      }}
    </Page>
  );
}

const Lista = ({ list }: { list: Exercise[] }) => (
  <ul className="list">
    {list.map((e) => (
      <li key={e.id} className="exercise">
        <Link href={`/admin/exercicios/editar?id=${e.id}`}>
          <BodyMap level={levels(e.muscles)} side={sideOf(e.muscles[0])} />
          <span><b>{e.name}</b><br /><span className="muted">{e.muscles[0]} · {e.equipment}</span></span>
        </Link>
      </li>
    ))}
  </ul>
);
