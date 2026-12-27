'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeftRight, Trash2 } from 'lucide-react';
import { ExercisePicker } from '@/components/exercise-picker';
import { Page, Segmented } from '@/components/ui';
import { backend } from '@/lib/backend';
import { MUSCLES, type Exercise, type Muscle } from '@/lib/catalog';
import { estimateMinutes } from '@/lib/insights';
import { GOALS, LEVELS } from '@/lib/programs';
import { DEFAULT_PREFS, DURATIONS, KITS, quickWorkout, replacement, type Prefs } from '@/lib/quick';
import { activeExercises, favoritesOf, sessionsOf, type Db, type Item } from '@/lib/store';

const KEY = 'treino-imediato'; // ultimas escolhas, so neste aparelho
function savedPrefs(): Prefs {
  try {
    const p = { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } as Prefs;
    if (DURATIONS.includes(p.minutes) && p.kit in KITS && LEVELS.includes(p.level) && GOALS.includes(p.goal) && p.muscles.every((m) => MUSCLES.includes(m))) return p;
  } catch {}
  return DEFAULT_PREFS;
}

export default function Imediato() {
  return (
    <Page role="student" title="Treino imediato" back="/aluno">
      {(db, me) => {
        const open = sessionsOf(db, me.id, me.id).find((s) => !s.finishedAt && !s.dayId);
        if (open) return <section className="card"><p>Você já tem um treino aberto.</p><Link className="btn" href={`/aluno/treino?id=${open.id}`}>Continuar treino</Link></section>;
        return <Montar db={db} student={me.id} />;
      }}
    </Page>
  );
}

function Montar({ db, student }: { db: Db; student: string }) {
  const router = useRouter();
  const sessions = sessionsOf(db, student, student);
  const make = (p: Prefs, variant: number) => quickWorkout(activeExercises(db), p, sessions, favoritesOf(db, student), variant);
  const [state, setState] = useState(() => { const prefs = savedPrefs(); return { prefs, variant: 0, items: make(prefs, 0) }; });
  const [swapping, setSwapping] = useState<Item | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { prefs, items } = state;

  const change = (patch: Partial<Prefs>, variant = 0) => {
    const next = { ...prefs, ...patch };
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
    setState({ prefs: next, variant, items: make(next, variant) });
  };
  const setItems = (next: Item[]) => setState({ ...state, items: next });
  const find = (id: string) => db.exercises.find((e) => e.id === id)!;
  const toggle = (m: Muscle) => change({ muscles: prefs.muscles.includes(m) ? prefs.muscles.filter((x) => x !== m) : [...prefs.muscles, m] });
  const minutes = estimateMinutes({ items });
  const left = prefs.muscles.filter((m) => !items.some((i) => find(i.exerciseId).muscles.includes(m)));
  const start = () => {
    setBusy(true); setError('');
    backend.startQuick(items).then((id) => router.push(`/aluno/treino?id=${id}`), (e: Error) => { setBusy(false); setError(e.message); });
  };

  return (
    <>
      <section className="card">
        <div className="field">Tempo<Segmented label="Tempo" options={DURATIONS.map((d) => [d, `${d} min`])} value={prefs.minutes} onChange={(minutes) => change({ minutes })} /></div>
        <div className="field">Nível<Segmented label="Nível" options={LEVELS.map((l) => [l, l])} value={prefs.level} onChange={(level) => change({ level })} /></div>
        <div className="filters">
          <label className="field">Equipamento<select className="input" value={prefs.kit} onChange={(e) => change({ kit: e.target.value })}>{Object.keys(KITS).map((k) => <option key={k}>{k}</option>)}</select></label>
          <label className="field">Objetivo<select className="input" value={prefs.goal} onChange={(e) => change({ goal: e.target.value as Prefs['goal'] })}>{GOALS.map((g) => <option key={g}>{g}</option>)}</select></label>
        </div>
        <details>
          <summary>Músculos: {prefs.muscles.length ? prefs.muscles.join(', ') : 'corpo todo'}</summary>
          <div className="chips" style={{ marginTop: 'var(--sp-3)' }}>
            {MUSCLES.map((m) => <button key={m} className={`btn ${prefs.muscles.includes(m) ? '' : 'sec'}`} aria-pressed={prefs.muscles.includes(m)} onClick={() => toggle(m)}>{m}</button>)}
          </div>
        </details>
      </section>

      <section className="card">
        <div className="between">
          <div><h2>Seu treino</h2><p className="muted" role="status">{items.length} {items.length === 1 ? 'exercício' : 'exercícios'} · cerca de {minutes} min</p></div>
          <button className="btn sec" onClick={() => change({}, state.variant + 1)}>Gerar outro</button>
        </div>
        {left.length > 0 && <p className="muted">Ficou de fora: {left.join(', ')}. Aumente o tempo ou mude o equipamento.</p>}
        {items.length === 0 && left.length === 0 && <p className="muted">Lista vazia. Toque em “Gerar outro”.</p>}
        {items.length > 0 && left.length === 0 && minutes < prefs.minutes * 0.7 && <p className="muted">Com essas escolhas o treino fica mais curto que {prefs.minutes} min. Some outro músculo ou equipamento.</p>}
        <ul className="list" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
          {items.map((i) => {
            const e = find(i.exerciseId);
            return (
              <li key={i.exerciseId} className="day">
                <Link href={`/aluno/exercicios/ver?id=${e.id}`}><b>{e.name}</b><br /><span className="muted">{i.sets} × {i.reps}{i.loadKg !== null && ` · ${String(i.loadKg).replace('.', ',')} kg`}{i.restSeconds > 0 && ` · descanso ${i.restSeconds} s`}</span></Link>
                <span style={{ flex: 'none' }}>
                  <button className="btn ghost icon" aria-label={`Trocar ${e.name}`} onClick={() => setSwapping(i)}><ArrowLeftRight size={18} aria-hidden /></button>
                  <button className="btn ghost icon" aria-label={`Tirar ${e.name}`} onClick={() => setItems(items.filter((x) => x !== i))}><Trash2 size={18} aria-hidden /></button>
                </span>
              </li>
            );
          })}
        </ul>
        {error && <p className="err" role="alert">{error}</p>}
        <button className="btn" disabled={busy || items.length === 0} onClick={start}>Começar treino</button>
        <p className="muted">Sugestão automática, sem avaliação individual. Aqueça antes. Se você tem dor, lesão ou problema de saúde, fale antes com um profissional.</p>
      </section>
      {swapping && (
        <ExercisePicker exercises={activeExercises(db)} current={find(swapping.exerciseId)} exclude={items.map((i) => i.exerciseId)} onClose={() => setSwapping(null)}
          onPick={(to: Exercise) => { setItems(items.map((i) => (i === swapping ? replacement(to, i, sessions) : i))); setSwapping(null); }} />
      )}
    </>
  );
}
