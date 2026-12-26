'use client';
import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { LineChart } from '@/components/line-chart';
import { fmt, Page, run, shortDate } from '@/components/ui';
import { backend } from '@/lib/backend';
import { bmi } from '@/lib/insights';
import { bodyOf, dayKey, GIRTHS, measurementsOf, uid, type Body, type Measurement } from '@/lib/store';

const num = (v: string) => (v.trim() === '' ? null : Number(v.trim().replace(',', '.')));
const text = (n?: number | null) => String(n ?? '').replace('.', ',');
const signed = (n: number) => `${n > 0 ? '+' : ''}${fmt(n)}`;

export default function Corpo() {
  return (
    <Page role="student" title="Corpo">
      {(db, me) => {
        const list = measurementsOf(db, me.id, me.id);
        const body = bodyOf(db, me.id, me.id) ?? { userId: me.id, heightCm: null, weightGoalKg: null };
        const weights = list.filter((m) => m.weightKg !== null);
        const now = weights[0]?.weightKg ?? null;
        const fat = list.find((m) => m.bodyFatPct !== null)?.bodyFatPct;
        const goal = body.weightGoalKg;
        return (
          <>
            <p className="muted">Seu personal também vê estes dados.</p>
            <div className="stats">
              <div><span className="muted">Peso atual</span><b>{now === null ? '–' : `${fmt(now)} kg`}</b></div>
              <div><span className="muted">Meta</span><b>{goal === null ? '–' : `${fmt(goal)} kg`}</b></div>
              <div><span className="muted">Falta</span><b>{now === null || goal === null ? '–' : `${signed(goal - now)} kg`}</b></div>
              <div><span className="muted">IMC</span><b>{now === null || body.heightCm === null ? '–' : fmt(bmi(now, body.heightCm))}</b></div>
              <div><span className="muted">Gordura</span><b>{fat == null ? '–' : `${fmt(fat)}%`}</b></div>
            </div>
            {now !== null && body.heightCm !== null && <p className="muted">O IMC usa só peso e altura: não diferencia músculo de gordura.</p>}
            {weights.length > 0 && <section className="card"><LineChart label="Peso" unit="kg" goal={goal} points={[...weights].reverse().map((m) => ({ date: m.date, value: m.weightKg! }))} /></section>}
            <NovoRegistro list={list} student={me.id} />
            <Medidas list={list} />
            <Dados key={JSON.stringify(body)} body={body} />
            {list.length > 0 && (
              <section className="card">
                <h2>Registros</h2>
                {list.map((m) => (
                  <div key={m.id} className="between">
                    <span>{shortDate(m.date)}<br /><span className="muted">{[m.weightKg !== null && `${fmt(m.weightKg)} kg`, m.bodyFatPct !== null && `${fmt(m.bodyFatPct)}% de gordura`, Object.keys(m.girthsCm).length > 0 && `${Object.keys(m.girthsCm).length} medida(s)`].filter(Boolean).join(' · ')}</span></span>
                    <button className="btn ghost icon" aria-label={`Apagar registro de ${shortDate(m.date)}`} onClick={() => { if (confirm(`Apagar o registro de ${shortDate(m.date)}?`)) run(() => backend.deleteMeasurement(m.id)); }}><Trash2 size={18} aria-hidden /></button>
                  </div>
                ))}
              </section>
            )}
          </>
        );
      }}
    </Page>
  );
}

function NovoRegistro({ list, student }: { list: Measurement[]; student: string }) {
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [date, setDate] = useState(() => dayKey(new Date()));
  const old = list.find((m) => m.date === date); // mesmo dia: edita o registro
  return (
    <form key={`${date}-${old ? JSON.stringify(old) : ''}`} className="card" noValidate onSubmit={(e) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      const field = (k: string) => num(String(data.get(k) ?? ''));
      const girthsCm = Object.fromEntries(Object.keys(GIRTHS).flatMap((k) => { const v = field(k); return v === null ? [] : [[k, v]]; }));
      backend.saveMeasurement({ id: old?.id ?? uid(), studentId: student, date, weightKg: field('weight'), bodyFatPct: field('fat'), girthsCm })
        .then(() => setMessage({ ok: true, text: 'Registro salvo.' }), (err: Error) => setMessage({ ok: false, text: err.message }));
    }}>
      <h2>{old ? 'Editar registro' : 'Novo registro'}</h2>
      <div className="filters">
        <label className="field">Data<input className="input" type="date" max={dayKey(new Date())} value={date} onChange={(e) => { setDate(e.target.value); setMessage(null); }} /></label>
        <label className="field">Peso (kg)<input className="input" name="weight" inputMode="decimal" defaultValue={text(old?.weightKg)} /></label>
        <label className="field">Gordura (%)<input className="input" name="fat" inputMode="decimal" defaultValue={text(old?.bodyFatPct)} /></label>
      </div>
      <details open={!!old && Object.keys(old.girthsCm).length > 0}><summary>Medidas em cm</summary>
        <div className="filters" style={{ marginTop: 'var(--sp-3)' }}>
          {Object.entries(GIRTHS).map(([k, label]) => <label key={k} className="field">{label}<input className="input" name={k} inputMode="decimal" defaultValue={text(old?.girthsCm[k])} /></label>)}
        </div>
      </details>
      {message && <p className={message.ok ? 'ok' : 'err'} role="status">{message.text}</p>}
      <button className="btn">Salvar registro</button>
    </form>
  );
}

/** Ultimo valor de cada medida e a mudanca desde a anterior. */
function Medidas({ list }: { list: Measurement[] }) {
  const rows = Object.entries(GIRTHS).flatMap(([k, label]) => {
    const [last, before] = list.filter((m) => k in m.girthsCm).map((m) => m.girthsCm[k]);
    return last === undefined ? [] : [{ label, last, change: before === undefined ? null : last - before }];
  });
  if (!rows.length) return null;
  return (
    <section className="card">
      <h2>Medidas</h2>
      <table><thead><tr><th>Parte</th><th>Atual</th><th>Mudança</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.label}><td>{r.label}</td><td>{fmt(r.last)} cm</td><td>{r.change === null ? '–' : `${signed(r.change)} cm`}</td></tr>)}</tbody></table>
    </section>
  );
}

function Dados({ body }: { body: Body }) {
  const [error, setError] = useState('');
  return (
    <form className="card" noValidate onSubmit={(e) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      backend.saveBody({ ...body, heightCm: num(String(data.get('height'))), weightGoalKg: num(String(data.get('goal'))) }).then(() => setError(''), (err: Error) => setError(err.message));
    }}>
      <h2>Altura e meta</h2>
      <div className="filters">
        <label className="field">Altura (cm)<input className="input" name="height" inputMode="decimal" defaultValue={text(body.heightCm)} /></label>
        <label className="field">Meta de peso (kg)<input className="input" name="goal" inputMode="decimal" defaultValue={text(body.weightGoalKg)} /></label>
      </div>
      {error && <p className="err" role="alert">{error}</p>}
      <button className="btn sec">Salvar altura e meta</button>
    </form>
  );
}
