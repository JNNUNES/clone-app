'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { BodyMap } from '@/components/body-map';
import { fmt, Page, Segmented, when } from '@/components/ui';
import { activity, monthGrid, trainedDays } from '@/lib/insights';
import { dayKey, sessionsOf, volumeKg, type Session } from '@/lib/store';

const PERIODS: [number, string][] = [[7, '7 dias'], [14, '14 dias'], [28, '28 dias'], [90, '90 dias']];
const time = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}`);

export default function Atividades() {
  const [days, setDays] = useState(7);
  return (
    <Page role="student" title="Atividades">
      {(db, me) => {
        const sessions = sessionsOf(db, me.id, me.id);
        const a = activity(sessions, db.exercises, days);
        const max = a.byMuscle[0]?.sets ?? 1;
        return (
          <>
            <Segmented label="Período" options={PERIODS} value={days} onChange={setDays} />
            <div className="stats">
              {[['Treinos', a.workouts], ['Tempo', time(a.minutes)], ['Séries', fmt(a.sets)], ['Repetições', fmt(a.reps)], ['Volume (kg)', fmt(a.volume, 0)]].map(([label, value]) => (
                <div key={label}><span className="muted">{label}</span><b>{value}</b></div>
              ))}
            </div>
            <section className="card">
              <div><h2>Músculos treinados</h2><p className="muted">Séries feitas, pelo músculo principal do exercício</p></div>
              {a.byMuscle.length ? (
                <>
                  <BodyMap level={Object.fromEntries(a.byMuscle.map((m) => [m.muscle, m.sets / max]))} />
                  <ul className="bars">{a.byMuscle.map((m) => <li key={m.muscle}><span>{m.muscle}</span><i style={{ width: `${(m.sets / max) * 100}%` }} /><b>{m.sets}</b></li>)}</ul>
                </>
              ) : <p className="muted">Nenhum treino encerrado neste período.</p>}
            </section>
            <Historico sessions={sessions.filter((s) => s.finishedAt)} />
          </>
        );
      }}
    </Page>
  );
}

function Historico({ sessions }: { sessions: Session[] }) {
  const today = new Date();
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const move = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const trained = trainedDays(sessions);
  const list = sessions.filter((s) => dayKey(new Date(s.startedAt)).slice(0, 7) === dayKey(month).slice(0, 7));
  return (
    <>
      <section className="card">
        <div className="between">
          <h2 aria-live="polite">{month.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</h2>
          <div>
            <button className="btn ghost icon" aria-label="Mês anterior" onClick={() => move(-1)}><ChevronLeft aria-hidden /></button>
            <button className="btn ghost icon" aria-label="Próximo mês" disabled={dayKey(month).slice(0, 7) >= dayKey(today).slice(0, 7)} onClick={() => move(1)}><ChevronRight aria-hidden /></button>
          </div>
        </div>
        <div className="calendar">
          {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => <span key={i} className="muted" aria-hidden>{d}</span>)}
          {monthGrid(month.getFullYear(), month.getMonth()).map((d, i) => {
            if (!d) return <span key={i} />;
            const did = trained.has(dayKey(d));
            return <span key={i} className={did ? 'did' : ''} aria-current={dayKey(d) === dayKey(today) ? 'date' : undefined} aria-label={did ? `${d.getDate()}, treinou` : undefined}>{d.getDate()}</span>;
          })}
        </div>
      </section>
      <h2>Histórico do mês</h2>
      {list.length === 0 && <p className="muted">Nenhum treino neste mês.</p>}
      {list.map((s) => (
        <Link key={s.id} className="card" href={`/aluno/treino/resumo?id=${s.id}`}><b>{s.dayName}</b><span className="muted">{when(s.startedAt)} · {fmt(volumeKg(s), 0)} kg de volume</span></Link>
      ))}
    </>
  );
}
