'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Page } from '@/components/ui';
import { backend } from '@/lib/backend';
import { EQUIPMENT, MUSCLES, type Equipment, type Exercise, type Muscle } from '@/lib/catalog';
import { uid } from '@/lib/store';

export default function EditarExercicio() {
  const id = useSearchParams().get('id') ?? 'novo';
  return (
    <Page role="trainer" admin focus title={id === 'novo' ? 'Novo exercício' : 'Editar exercício'} back="/admin/exercicios">
      {(db) => {
        const found = db.exercises.find((e) => e.id === id && e.own);
        return id !== 'novo' && !found ? <p className="muted">Exercício não encontrado.</p> : <Formulario key={id} initial={found} />;
      }}
    </Page>
  );
}

function Formulario({ initial }: { initial?: Exercise }) {
  const router = useRouter();
  const [e, setE] = useState<Exercise>(() => initial ?? { id: uid(), name: '', muscles: [], equipment: '' as Equipment, instructions: '' });
  const [error, setError] = useState('');
  const set = (patch: Partial<Exercise>) => { setE({ ...e, ...patch }); setError(''); };
  const [main, ...others] = e.muscles;
  const save = (next: Exercise) => { backend.saveExercise(next).then(() => router.push('/admin/exercicios'), (err: Error) => setError(err.message)); };
  return (
    <form className="card" onSubmit={(ev) => { ev.preventDefault(); save(e); }}>
      <label className="field">Nome do exercício<input className="input" value={e.name} maxLength={80} onChange={(ev) => set({ name: ev.target.value })} /></label>
      <div className="filters">
        <label className="field">Músculo principal
          <select className="input" value={main ?? ''} onChange={(ev) => { const m = ev.target.value as Muscle; set({ muscles: [m, ...others.filter((x) => x !== m)] }); }}>
            <option value="" disabled>Escolha…</option>{MUSCLES.map((m) => <option key={m}>{m}</option>)}
          </select>
        </label>
        <label className="field">Equipamento
          <select className="input" value={e.equipment} onChange={(ev) => set({ equipment: ev.target.value as Equipment })}>
            <option value="" disabled>Escolha…</option>{EQUIPMENT.map((m) => <option key={m}>{m}</option>)}
          </select>
        </label>
      </div>
      {main && (
        <fieldset className="field">
          <legend className="field">Também trabalha (até 4)</legend>
          <div className="chips">
            {MUSCLES.filter((m) => m !== main).map((m) => {
              const on = others.includes(m);
              return <button key={m} type="button" className={`btn ${on ? '' : 'sec'}`} aria-pressed={on} disabled={!on && others.length >= 4} onClick={() => set({ muscles: [main, ...(on ? others.filter((x) => x !== m) : [...others, m])] })}>{m}</button>;
            })}
          </div>
        </fieldset>
      )}
      <label className="field">Como fazer<textarea className="input" style={{ paddingBlock: 'var(--sp-2)' }} rows={4} maxLength={1000} value={e.instructions} onChange={(ev) => set({ instructions: ev.target.value })} /></label>
      {error && <p className="err" role="alert">{error}</p>}
      <div className="row">
        <button className="btn">Salvar exercício</button>
        {initial && <button type="button" className="btn ghost" onClick={() => save({ ...initial, archived: !initial.archived })}>{initial.archived ? 'Voltar a usar' : 'Arquivar'}</button>}
      </div>
      {initial && !initial.archived && <p className="muted">Arquivar tira das buscas. Planos e treinos que já usam este exercício continuam iguais.</p>}
    </form>
  );
}
