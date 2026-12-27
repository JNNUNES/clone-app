'use client';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { BodyMap, levels } from '@/components/body-map';
import { ExerciseMedia, Steps } from '@/components/exercise-media';
import { Favorite } from '@/components/favorite';
import { LineChart } from '@/components/line-chart';
import { Page, Segmented, setText, shortDate } from '@/components/ui';
import { exerciseHistory, type ExercisePoint } from '@/lib/insights';
import { favoritesOf, sessionsOf } from '@/lib/store';

type Metric = 'topLoad' | 'oneRm' | 'volume' | 'reps';
const METRICS: Record<Metric, [short: string, label: string, unit: string]> = {
  topLoad: ['Carga', 'Maior carga', 'kg'], oneRm: ['1RM', '1RM estimado', 'kg'], volume: ['Volume', 'Volume', 'kg'], reps: ['Reps', 'Repetições', 'reps'],
};

export default function Exercicio() {
  const id = useSearchParams().get('id') ?? '';
  return (
    <Page role="student" title="Exercício" back="/aluno/exercicios">
      {(db, me) => {
        const e = db.exercises.find((x) => x.id === id);
        if (!e) return <p className="muted">Exercício não encontrado.</p>;
        return (
          <>
            <section className="card">
              <div className="between" style={{ flexWrap: 'nowrap' }}><h2>{e.name}</h2><Favorite id={e.id} name={e.name} on={favoritesOf(db, me.id).has(e.id)} /></div>
              <ExerciseMedia exercise={e} />
              <BodyMap level={levels(e.muscles)} />
              <p><span className="muted">Principal:</span> {e.muscles[0]}{e.muscles.length > 1 && <><br /><span className="muted">Também trabalha:</span> {e.muscles.slice(1).join(', ')}</>}<br /><span className="muted">Equipamento:</span> {e.equipment}</p>
              <Steps text={e.instructions} />
            </section>
            <Progresso history={exerciseHistory(sessionsOf(db, me.id, me.id), id)} />
          </>
        );
      }}
    </Page>
  );
}

function Progresso({ history }: { history: ExercisePoint[] }) {
  const loaded = history.some((p) => p.topLoad > 0);
  const [metric, setMetric] = useState<Metric>(loaded ? 'topLoad' : 'reps');
  if (!history.length) return <p className="card muted">Quando você fizer este exercício em um treino, a evolução aparece aqui.</p>;
  const last = history[history.length - 1].unit; // se a meta mudou de repeticoes para tempo, nao mistura
  const [, label, unit] = metric === 'reps' && last !== 'reps' ? ['', 'Tempo', last] : METRICS[metric];
  const points = history.filter((p) => metric !== 'reps' || p.unit === last).map((p) => ({ date: p.date, value: p[metric] })).filter((p) => p.value > 0);
  return (
    <>
      <section className="card">
        <h2>Evolução</h2>
        {loaded && <Segmented label="Medida do gráfico" options={(Object.keys(METRICS) as Metric[]).map((m) => [m, METRICS[m][0]])} value={metric} onChange={setMetric} />}
        {points.length ? <LineChart label={label} unit={unit} points={points} /> : <p className="muted">Sem dados para esta medida.</p>}
        {metric === 'oneRm' && <p className="muted">Estimativa da carga máxima para 1 repetição, calculada das séries de até 12. Não é um teste.</p>}
      </section>
      <section className="card">
        <h2>Histórico</h2>
        {[...history].reverse().slice(0, 20).map((p) => (
          <p key={p.sessionId}><span className="muted">{shortDate(p.date)}</span><br />{p.sets.map((s) => setText(s.reps, p.unit, s.loadKg)).join(' · ')}</p>
        ))}
      </section>
    </>
  );
}
