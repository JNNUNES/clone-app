'use client';
import { useState } from 'react';
import { ArrowUp, Plus, Trash2 } from 'lucide-react';
import { backend } from '@/lib/backend';
import { defaultTarget, MUSCLES } from '@/lib/catalog';
import { activeExercises, uid, type Db, type Item, type Plan } from '@/lib/store';
import { WEEKDAYS } from './ui';

export const newPlan = (studentId: string): Plan => ({ id: uid(), studentId, name: '', status: 'draft', days: [{ id: uid(), name: 'Treino A', items: [] }] });
type Action = { label: string; status: Plan['status']; done: string; after?: () => void };

/** Usado pelo personal (plano do aluno) e pelo aluno (rotina propria). A primeira acao e a principal. */
export function PlanEditor({ db, initial, nameLabel, actions }: { db: Db; initial: Plan; nameLabel: string; actions: Action[] }) {
  const [plan, setPlan] = useState(initial);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const edit = (fn: (p: Plan) => void) => { const next = structuredClone(plan); fn(next); setPlan(next); setMessage(null); };
  const save = ({ status, done, after }: Action) => {
    const next = { ...plan, status };
    backend.savePlan(next).then(() => { setPlan(next); setMessage({ ok: true, text: done }); after?.(); }, (err: Error) => setMessage({ ok: false, text: err.message }));
  };

  return (
    <>
      <label className="field">{nameLabel}<input className="input" value={plan.name} onChange={(e) => edit((p) => { p.name = e.target.value; })} /></label>
      {plan.days.map((day, d) => (
        <section key={day.id} className="card">
          <div className="row">
            <label className="field" style={{ flex: '1 1 260px' }}>Nome do dia<input className="input" value={day.name} onChange={(e) => edit((p) => { p.days[d].name = e.target.value; })} /></label>
            <label className="field">Dia da semana
              <select className="input" value={day.weekday ?? ''} onChange={(e) => edit((p) => { p.days[d].weekday = e.target.value === '' ? null : Number(e.target.value); })}>
                <option value="">Qualquer</option>{WEEKDAYS.map((w, n) => <option key={w} value={n}>{w}</option>)}
              </select>
            </label>
            {plan.days.length > 1 && <button className="btn ghost" onClick={() => edit((p) => { p.days.splice(d, 1); })}><Trash2 size={18} aria-hidden /> Remover dia</button>}
          </div>
          {day.items.map((item, i) => {
            const set = (patch: Partial<Item>) => edit((p) => { Object.assign(p.days[d].items[i], patch); });
            return (
              <fieldset key={item.exerciseId} className="items">
                <legend className="between" style={{ width: '100%' }}>
                  <b>{db.exercises.find((e) => e.id === item.exerciseId)?.name}</b>
                  <span>
                  {i > 0 && <button type="button" className="btn ghost icon" aria-label="Mover para cima" onClick={() => edit((p) => { const list = p.days[d].items; [list[i - 1], list[i]] = [list[i], list[i - 1]]; })}><ArrowUp size={18} aria-hidden /></button>}
                  <button type="button" className="btn ghost icon" aria-label="Remover exercício" onClick={() => edit((p) => { p.days[d].items.splice(i, 1); })}><Trash2 size={18} aria-hidden /></button>
                  </span>
                </legend>
                <span className="muted hidden md:block">{db.exercises.find((e) => e.id === item.exerciseId)?.muscles.join(', ')}</span>
                <label className="field">Séries<input className="input" type="number" min={1} max={20} value={item.sets} onChange={(e) => set({ sets: Number(e.target.value) })} /></label>
                <label className="field">Repetições ou tempo<input className="input" value={item.reps} onChange={(e) => set({ reps: e.target.value })} /></label>
                <label className="field">Carga (kg)<input className="input" type="number" min={0} step={0.5} value={item.loadKg ?? ''} onChange={(e) => set({ loadKg: e.target.value === '' ? null : Number(e.target.value) })} /></label>
                <label className="field">Descanso (s)<input className="input" type="number" min={0} value={item.restSeconds} onChange={(e) => set({ restSeconds: Number(e.target.value) })} /></label>
              </fieldset>
            );
          })}
          <label className="field">Adicionar exercício
            <select className="input" value="" onChange={(e) => { const x = db.exercises.find((y) => y.id === e.target.value); if (x) edit((p) => { p.days[d].items.push({ exerciseId: x.id, loadKg: null, ...defaultTarget(x) }); }); }}>
              <option value="">Escolha…</option>
              {MUSCLES.map((m) => (
                <optgroup key={m} label={m}>
                  {activeExercises(db).filter((e) => e.muscles[0] === m && !day.items.some((i) => i.exerciseId === e.id)).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
        </section>
      ))}
      <button className="btn sec" onClick={() => edit((p) => { p.days.push({ id: uid(), name: `Treino ${String.fromCharCode(65 + p.days.length)}`, items: [] }); })}><Plus size={18} aria-hidden /> Adicionar dia</button>
      {message && <p className={message.ok ? 'ok' : 'err'} role="status">{message.text}</p>}
      <div className="row">
        {actions.map((a, n) => <button key={a.label} className={`btn ${n ? 'sec' : ''}`} onClick={() => save(a)}>{a.label}</button>)}
      </div>
    </>
  );
}
