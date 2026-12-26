'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Page, when } from '@/components/ui';
import { planFor, sessionsOf, startSession } from '@/lib/store';
import { mutate } from '@/lib/use-db';

export default function Treinos() {
  const router = useRouter();
  return (
    <Page role="student" title="Meus treinos">
      {(db, me) => {
        const plan = planFor(db, me.id, me.id);
        const sessions = sessionsOf(db, me.id, me.id);
        return (
          <>
            {!plan && <p className="card muted">Seu personal ainda não publicou um plano.</p>}
            {plan?.days.map((day) => {
              const open = sessions.find((s) => s.dayId === day.id && !s.finishedAt);
              return (
                <section key={day.id} className="card">
                  <div className="between">
                    <div><h2>{day.name}</h2><p className="muted">{plan.name} · {day.items.length} exercício(s)</p></div>
                    <button className="btn" onClick={() => router.push(`/aluno/treino/${mutate((d) => startSession(d, me.id, day.id))}`)}>{open ? 'Continuar' : 'Começar'}</button>
                  </div>
                </section>
              );
            })}
            {sessions.some((s) => s.finishedAt) && <h2>Histórico</h2>}
            {sessions.filter((s) => s.finishedAt).map((s) => (
              <Link key={s.id} className="card" href={`/aluno/treino/${s.id}/resumo`}>{s.dayName} · {when(s.startedAt)}</Link>
            ))}
          </>
        );
      }}
    </Page>
  );
}
