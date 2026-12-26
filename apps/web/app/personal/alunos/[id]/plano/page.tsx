'use client';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Page } from '@/components/ui';
import { planFor, savePlan, seed, trains, uid, userById, type Db, type Item, type Plan } from '@/lib/store';
import { backend } from '@/lib/backend';
import { MUSCLES } from '@/lib/catalog';

export default function EditorPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <Page role="trainer" title="Plano de treino" back={`/personal/alunos/${id}`}>
      {(db, me) => trains(db, me.id, id) ? <Editor db={db} trainer={me.id} student={id} /> : <p className="muted">Aluno não encontrado.</p>}
    </Page>
  );
}

function Editor({ db, trainer, student }: { db: Db; trainer: string; student: string }) {
  const [plan, setPlan] = useState<Plan>(() => planFor(db, trainer, student) ?? { id: uid(), studentId: student, name: '', status: 'draft', days: [{ id: uid(), name: 'Treino A', items: [] }] });
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const published = db.plans.some((p) => p.studentId === student && p.status === 'published');

  const edit = (fn: (p: Plan) => void) => { const next = structuredClone(plan); fn(next); setPlan(next); setMessage(null); };
  const save = (status: Plan['status']) => {
    const next = { ...plan, status };
    const check = async () => savePlan({ ...seed(), links: db.links }, trainer, next); // mesmas mensagens nos dois modos
    check().then(() => backend.savePlan(next)).then(
      () => {
        setPlan(next);
        setMessage({ ok: true, text: status === 'published' ? `Publicado. ${userById(db, student)?.name} já pode treinar.` : 'Rascunho salvo.' });
      },
      (err: Error) => setMessage({ ok: false, text: err.message }),
    );
  };

  return (
    <>
      <label className="field">Nome do plano<input className="input" value={plan.name} onChange={(e) => edit((p) => { p.name = e.target.value; })} /></label>
      {plan.days.map((day, d) => (
        <section key={day.id} className="card">
          <div className="row">
            <label className="field" style={{ flex: 1 }}>Nome do dia<input className="input" value={day.name} onChange={(e) => edit((p) => { p.days[d].name = e.target.value; })} /></label>
            {plan.days.length > 1 && <button className="btn ghost" onClick={() => edit((p) => { p.days.splice(d, 1); })}><Trash2 size={18} aria-hidden /> Remover dia</button>}
          </div>
          {day.items.map((item, i) => {
            const set = (patch: Partial<Item>) => edit((p) => { Object.assign(p.days[d].items[i], patch); });
            return (
              <fieldset key={item.exerciseId} className="items">
                <legend className="between" style={{ width: '100%' }}>
                  <b>{db.exercises.find((e) => e.id === item.exerciseId)?.name}</b>
                  <button type="button" className="btn ghost" aria-label="Remover exercício" onClick={() => edit((p) => { p.days[d].items.splice(i, 1); })}><Trash2 size={18} aria-hidden /></button>
                </legend>
                <span className="muted hidden md:block">{db.exercises.find((e) => e.id === item.exerciseId)?.muscles.join(', ')}</span>
                <label className="field">Séries<input className="input" type="number" min={1} max={20} value={item.sets} onChange={(e) => set({ sets: Number(e.target.value) })} /></label>
                <label className="field">Repetições<input className="input" value={item.reps} onChange={(e) => set({ reps: e.target.value })} /></label>
                <label className="field">Carga (kg)<input className="input" type="number" min={0} step={0.5} value={item.loadKg ?? ''} onChange={(e) => set({ loadKg: e.target.value === '' ? null : Number(e.target.value) })} /></label>
                <label className="field">Descanso (s)<input className="input" type="number" min={0} value={item.restSeconds} onChange={(e) => set({ restSeconds: Number(e.target.value) })} /></label>
              </fieldset>
            );
          })}
          <label className="field">Adicionar exercício
            <select className="input" value="" onChange={(e) => { const x = e.target.value; if (x) edit((p) => { p.days[d].items.push({ exerciseId: x, sets: 3, reps: '10', loadKg: null, restSeconds: 90 }); }); }}>
              <option value="">Escolha…</option>
              {MUSCLES.map((m) => (
                <optgroup key={m} label={m}>
                  {db.exercises.filter((e) => e.muscles[0] === m && !day.items.some((i) => i.exerciseId === e.id)).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
        </section>
      ))}
      <button className="btn sec" onClick={() => edit((p) => { p.days.push({ id: uid(), name: `Treino ${String.fromCharCode(65 + p.days.length)}`, items: [] }); })}><Plus size={18} aria-hidden /> Adicionar dia</button>
      {message && <p className={message.ok ? 'ok' : 'err'} role="status">{message.text}</p>}
      <div className="row">
        <button className="btn" onClick={() => save('published')}>{published ? 'Publicar alterações' : 'Publicar para o aluno'}</button>
        {!published && <button className="btn sec" onClick={() => save('draft')}>Salvar rascunho</button>}
      </div>
    </>
  );
}
