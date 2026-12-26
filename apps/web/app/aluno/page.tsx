'use client';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Page, run, when } from '@/components/ui';
import { trainedDays } from '@/lib/insights';
import { dayKey, planFor, sessionsOf } from '@/lib/store';
import { backend } from '@/lib/backend';

export default function Treinos() {
  const router = useRouter();
  return (
    <Page role="student" title="Meus treinos">
      {(db, me) => {
        const plan = planFor(db, me.id, me.id);
        const sessions = sessionsOf(db, me.id, me.id);
        const last = sessions.find((s) => s.finishedAt);
        const today = new Date();
        const week = Array.from({ length: 7 }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay() + i));
        const trained = trainedDays(sessions);
        return (
          <>
            <ol className="week" aria-label="Esta semana">
              {week.map((d) => {
                const did = trained.has(dayKey(d));
                return (
                  <li key={d.getDate()} className={did ? 'did' : ''} aria-current={dayKey(d) === dayKey(today) ? 'date' : undefined}>
                    <span>{d.toLocaleDateString('pt-BR', { weekday: 'short' }).slice(0, 3)}</span><b>{d.getDate()}</b>
                    {did ? <Check size={16} aria-label="treinou" /> : <span className="gap" />}
                  </li>
                );
              })}
            </ol>
            {!plan && <p className="card muted">Seu personal ainda não publicou um plano.</p>}
            {plan?.days.map((day) => {
              const open = sessions.find((s) => s.dayId === day.id && !s.finishedAt);
              return (
                <section key={day.id} className="card">
                  <div className="between">
                    <div><h2>{day.name}</h2><p className="muted">{plan.name} · {day.items.length} exercício(s)</p></div>
                    <button className="btn" onClick={() => run(async () => router.push(`/aluno/treino/${await backend.startSession(day.id)}`))}>{open ? 'Continuar' : 'Começar'}</button>
                  </div>
                </section>
              );
            })}
            {last && <Link className="card" href={`/aluno/treino/${last.id}/resumo`}><span className="muted">Último treino</span><b>{last.dayName} · {when(last.startedAt)}</b></Link>}
          </>
        );
      }}
    </Page>
  );
}
