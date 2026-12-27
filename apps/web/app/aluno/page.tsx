'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Zap } from 'lucide-react';
import { Page, run, WEEKDAYS, when } from '@/components/ui';
import { backend } from '@/lib/backend';
import { estimateMinutes, trainedDays } from '@/lib/insights';
import { dayKey, planFor, routinesOf, sessionsOf, trainersOfStudent, type Plan, type Session } from '@/lib/store';

export default function Treinos() {
  return (
    <Page role="student" title="Meus treinos">
      {(db, me) => {
        const plan = planFor(db, me.id, me.id);
        const coach = trainersOfStudent(db, me.id).map((u) => u.name).join(' e ');
        const routines = routinesOf(db, me.id, me.id);
        const sessions = sessionsOf(db, me.id, me.id);
        const last = sessions.find((s) => s.finishedAt);
        const days = new Set([plan, ...routines].flatMap((p) => p?.days.map((d) => d.id) ?? []));
        const loose = sessions.filter((s) => !s.finishedAt && !days.has(s.dayId)); // imediato, ou dia que saiu do plano
        return (
          <>
            <Semana sessions={sessions} plans={plan ? [plan, ...routines] : routines} />
            {loose.map((s) => (
              <div key={s.id} className="card day"><div><b>{s.dayName}</b><p className="muted">Aberto em {when(s.startedAt)}</p></div><Link className="btn" href={`/aluno/treino?id=${s.id}`}>Continuar</Link></div>
            ))}
            {!loose.some((s) => !s.dayId) && <Link className="card" href="/aluno/imediato"><b><Zap size={18} aria-hidden style={{ display: 'inline', verticalAlign: '-3px' }} /> Treino imediato</b><span className="muted">Diga o tempo e o equipamento e receba um treino pronto.</span></Link>}
            <div className="between"><h2>Plano do personal</h2>{coach && <span className="muted">{coach}</span>}</div>
            {plan ? <Dias plan={plan} sessions={sessions} /> : <p className="card muted">{coach ? 'Seu personal ainda não publicou um plano.' : 'Você está sem personal no momento. Suas rotinas e seu histórico continuam aqui.'}</p>}
            <div className="between"><h2>Minhas rotinas</h2><Link className="link" href="/aluno/explorar">Ver planos prontos</Link></div>
            {routines.map((r) => <Dias key={r.id} plan={r} sessions={sessions} />)}
            <Link className="btn sec" href="/aluno/rotinas/editar?id=nova">Criar rotina</Link>
            {last && <Link className="card" href={`/aluno/treino/resumo?id=${last.id}`}><span className="muted">Último treino</span><b>{last.dayName} · {when(last.startedAt)}</b></Link>}
          </>
        );
      }}
    </Page>
  );
}

function Dias({ plan, sessions }: { plan: Plan; sessions: Session[] }) {
  const router = useRouter();
  return (
    <section className="card">
      <div className="between"><h3><b>{plan.name}</b></h3>{plan.own && <Link className="link" aria-label={`Editar ${plan.name}`} href={`/aluno/rotinas/editar?id=${plan.id}`}>Editar</Link>}</div>
      {plan.days.map((day) => {
        const open = sessions.some((s) => s.dayId === day.id && !s.finishedAt);
        const today = day.weekday === new Date().getDay();
        return (
          <div key={day.id} className="day">
            <div>
              <b>{day.name}</b> {today && <span className="tag ok">Hoje</span>}
              <p className="muted">{[!today && day.weekday != null && WEEKDAYS[day.weekday], `${day.items.length} ${day.items.length === 1 ? 'exercício' : 'exercícios'}`, `cerca de ${estimateMinutes(day)} min`].filter(Boolean).join(' · ')}</p>
            </div>
            <button className={`btn ${open || today ? '' : 'sec'}`} onClick={() => run(async () => router.push(`/aluno/treino?id=${await backend.startSession(day.id)}`))}>{open ? 'Continuar' : 'Começar'}</button>
          </div>
        );
      })}
    </section>
  );
}

function Semana({ sessions, plans }: { sessions: Session[]; plans: Plan[] }) {
  const today = new Date();
  const trained = trainedDays(sessions);
  const planned = new Set(plans.flatMap((p) => p.days.map((d) => d.weekday)));
  return (
    <ol className="week" aria-label="Esta semana">
      {Array.from({ length: 7 }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay() + i)).map((d) => {
        const did = trained.has(dayKey(d));
        return (
          <li key={d.getDate()} className={did ? 'did' : ''} aria-current={dayKey(d) === dayKey(today) ? 'date' : undefined}>
            <span>{WEEKDAYS[d.getDay()].slice(0, 3)}</span><b>{d.getDate()}</b>
            {did ? <Check size={16} role="img" aria-label="treinou" /> : planned.has(d.getDay()) ? <span className="planned" role="img" aria-label="treino previsto" /> : <span className="gap" />}
          </li>
        );
      })}
    </ol>
  );
}
