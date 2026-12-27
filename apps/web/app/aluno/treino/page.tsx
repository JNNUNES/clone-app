'use client';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { ExerciseMedia, Steps } from '@/components/exercise-media';
import { ExercisePicker } from '@/components/exercise-picker';
import { Page, run } from '@/components/ui';
import { replacement } from '@/lib/quick';
import { activeExercises, pendingSets, repUnit, sessionById, sessionsOf, type Db, type Exercise, type Item, type Session } from '@/lib/store';
import { backend } from '@/lib/backend';

export default function TreinoPage() {
  const id = useSearchParams().get('id') ?? '';
  return (
    <Page role="student" title="Treino" back="/aluno" focus>
      {(db, me) => {
        const s = sessionById(db, me.id, id);
        if (!s) return <p className="muted">Treino não encontrado.</p>;
        if (s.finishedAt) return <Link className="btn" href={`/aluno/treino/resumo?id=${id}`}>Treino encerrado. Ver resumo</Link>;
        return <Treino db={db} s={s} />;
      }}
    </Page>
  );
}

const COLUMN = { reps: 'Repetições', s: 'Segundos', min: 'Minutos' };
const done = (s: Session, item: Item) => s.logs.filter((l) => l.exerciseId === item.exerciseId && l.status === 'done').length;

function Treino({ db, s }: { db: Db; s: Session }) {
  const router = useRouter();
  const [currentId, setCurrentId] = useState('');
  const [swapping, setSwapping] = useState(false);
  const [restEnd, setRestEnd] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [skipped, setSkipped] = useState<string[]>([]);
  useEffect(() => { if (!restEnd) return; const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, [restEnd]);

  const item = s.items.find((i) => i.exerciseId === currentId) ?? s.items.find((i) => done(s, i) < i.sets) ?? s.items[0];
  const current = s.items.indexOf(item);
  const exercise = db.exercises.find((e) => e.id === item.exerciseId);
  const left = Math.max(0, Math.ceil((restEnd - now) / 1000));

  const skip = () => {
    setSkipped((x) => [...x, item.exerciseId]);
    const order = s.items.map((_, k) => (current + 1 + k) % s.items.length);
    const next = order.find((k) => k !== current && done(s, s.items[k]) < s.items[k].sets);
    if (next !== undefined) setCurrentId(s.items[next].exerciseId);
  };
  const swap = (to: Exercise) => {
    setSwapping(false);
    run(() => backend.swapExercise(s.id, item.exerciseId, replacement(to, item, sessionsOf(db, s.studentId, s.studentId))).then(() => setCurrentId(to.id)));
  };
  const discard = () => {
    if (confirm('Descartar este treino? As séries já anotadas nele serão apagadas.')) run(() => backend.discardSession(s.id).then(() => router.push('/aluno')));
  };
  const finish = () => {
    const n = pendingSets(s);
    if (n > 0 && !confirm(`Ainda há ${n} série(s) por fazer. Encerrar mesmo assim?`)) return;
    run(() => backend.finishSession(s.id).then(() => router.push(`/aluno/treino/resumo?id=${s.id}`)));
  };

  return (
    <>
      <nav className="row" aria-label="Exercícios do treino">
        {s.items.map((i, k) => (
          <button key={i.exerciseId} className={`btn ${k === current ? '' : 'sec'}`} aria-current={k === current} onClick={() => setCurrentId(i.exerciseId)}>
            {done(s, i) >= i.sets && <Check size={16} aria-label="feito" />}
            {db.exercises.find((e) => e.id === i.exerciseId)?.name}
            {done(s, i) < i.sets && skipped.includes(i.exerciseId) && ' (depois)'}
          </button>
        ))}
      </nav>
      <section className="card">
        <div><h2>{exercise?.name}</h2>{exercise && <details><summary className="muted">Como fazer</summary><div className="how"><ExerciseMedia key={exercise.id} exercise={exercise} /><Steps text={exercise.instructions} /></div></details>}<p className="muted">Meta: {item.sets} × {item.reps}</p>{item.swappedFrom && <p className="muted">No lugar de {db.exercises.find((e) => e.id === item.swappedFrom)?.name}, só neste treino.</p>}</div>
        <div className="sets muted"><span>Nº</span><span>Carga (kg)</span><span>{COLUMN[repUnit(item.reps)]}</span><span /></div>
        {Array.from({ length: item.sets }, (_, k) => (
          <SetRow key={`${item.exerciseId}-${k}`} item={item} s={s} n={k + 1} onDone={(reps, loadKg) => {
            setCurrentId(item.exerciseId);
            run(() => backend.logSet(s.id, { exerciseId: item.exerciseId, setNumber: k + 1, reps, loadKg, status: 'done' }));
            if (item.restSeconds) { setNow(Date.now()); setRestEnd(Date.now() + item.restSeconds * 1000); }
          }} />
        ))}
      </section>
      {done(s, item) < item.sets && (
        <div className="filters">
          <button className="btn sec" onClick={() => setSwapping(true)}>Trocar exercício</button>
          {s.items.length > 1 && <button className="btn sec" onClick={skip}>Pular e fazer depois</button>}
        </div>
      )}
      <button className="btn" onClick={finish}>Encerrar treino</button>
      <button className="btn ghost err" onClick={discard}>Descartar treino</button>
      {swapping && exercise && (
        <ExercisePicker exercises={activeExercises(db)} current={exercise} onPick={swap} onClose={() => setSwapping(false)}
          exclude={s.items.map((i) => i.exerciseId).filter((x) => x !== item.swappedFrom)} first={item.swappedFrom}
          note={done(s, item) > 0 ? 'As séries já feitas ficam no exercício atual. As que faltam passam para o novo, só neste treino.' : 'A troca vale só para este treino.'} />
      )}
      {restEnd > 0 && (
        <div className="timer" role="timer">
          <span>{left ? 'Descanso' : 'Descanso terminado'}</span>
          <b>{String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}</b>
          <button className="btn" onClick={() => setRestEnd(0)}>Fechar</button>
        </div>
      )}
    </>
  );
}

function SetRow({ item, s, n, onDone }: { item: Item; s: Session; n: number; onDone: (reps: number | null, loadKg: number | null) => void }) {
  const log = s.logs.find((l) => l.exerciseId === item.exerciseId && l.setNumber === n);
  const [load, setLoad] = useState(String(log?.loadKg ?? item.loadKg ?? '').replace('.', ','));
  const [reps, setReps] = useState(String(log?.reps ?? (parseInt(item.reps, 10) || '')));
  const num = (v: string) => (v.trim() === '' ? null : Number(v.replace(',', '.')));
  const l = num(load), r = num(reps);
  const valid = (l === null || l >= 0) && (r === null || (Number.isInteger(r) && r >= 0));
  return (
    <div className="sets">
      <b>{n}</b>
      <input className="input" inputMode="decimal" aria-label={`Carga da série ${n}`} value={load} onChange={(e) => setLoad(e.target.value)} />
      <input className="input" inputMode="numeric" aria-label={`${COLUMN[repUnit(item.reps)]} da série ${n}`} value={reps} onChange={(e) => setReps(e.target.value)} />
      <button className={`btn ${log ? 'sec' : ''}`} disabled={!valid} aria-label={`${log ? 'Atualizar' : 'Concluir'} série ${n}`} onClick={() => onDone(r, l)}>
        {log ? <><Check size={16} aria-hidden /> Feita</> : 'Concluir'}
      </button>
    </div>
  );
}
