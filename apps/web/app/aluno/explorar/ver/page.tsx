'use client';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { BodyMap } from '@/components/body-map';
import { Page } from '@/components/ui';
import { backend } from '@/lib/backend';
import type { Muscle } from '@/lib/catalog';
import { estimateMinutes } from '@/lib/insights';
import { programPlan, PROGRAMS, type Program } from '@/lib/programs';
import type { Db } from '@/lib/store';

export default function PlanoPronto() {
  const id = useSearchParams().get('id') ?? '';
  const program = PROGRAMS.find((p) => p.id === id);
  return (
    <Page role="student" title={program?.name ?? 'Plano'} back="/aluno/explorar">
      {(db, me) => (program ? <Detalhe db={db} student={me.id} program={program} /> : <p className="muted">Plano não encontrado.</p>)}
    </Page>
  );
}

function Detalhe({ db, student, program }: { db: Db; student: string; program: Program }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const plan = useMemo(() => programPlan(program, db.exercises, student), [program, db.exercises, student]);
  const find = (id: string) => db.exercises.find((e) => e.id === id)!;
  return (
    <>
      <section className="card">
        <p>{program.about}</p>
        <p className="tags">{[`${program.days.length} dias`, program.level, program.goal, program.place, program.focus].map((t) => <span key={t} className="tag">{t}</span>)}</p>
        <button className="btn" disabled={busy} onClick={() => { setBusy(true); backend.savePlan(plan).then(() => router.push('/aluno'), (e: Error) => { setBusy(false); alert(e.message); }); }}>Copiar para minhas rotinas</button>
        <p className="muted">Modelo geral, sem avaliação individual. Se você tem dor, lesão ou problema de saúde, fale antes com um profissional.</p>
      </section>
      {plan.days.map((day) => {
        const level: Partial<Record<Muscle, number>> = {};
        for (const i of day.items) find(i.exerciseId).muscles.forEach((m, n) => { level[m] = Math.max(level[m] ?? 0, n ? 0.25 : 1); });
        return (
          <section key={day.id} className="card">
            <div><h2>{day.name}</h2><p className="muted">{day.items.length} exercícios · cerca de {estimateMinutes(day)} min</p></div>
            <div className="split">
              <BodyMap level={level} />
              <ul>
                {day.items.map((i) => <li key={i.exerciseId}><Link href={`/aluno/exercicios/ver?id=${i.exerciseId}`}><b>{find(i.exerciseId).name}</b><br /><span className="muted">{i.sets} × {i.reps}{i.restSeconds > 0 && ` · descanso ${i.restSeconds} s`}</span></Link></li>)}
              </ul>
            </div>
          </section>
        );
      })}
    </>
  );
}
