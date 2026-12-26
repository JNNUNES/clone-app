'use client';
import { useSearchParams, useRouter } from 'next/navigation';
import { newPlan, PlanEditor } from '@/components/plan-editor';
import { Page, run } from '@/components/ui';
import { backend } from '@/lib/backend';
import { routinesOf } from '@/lib/store';

export default function Rotina() {
  const id = useSearchParams().get('id') ?? '';
  const router = useRouter();
  const fresh = id === 'nova';
  return (
    <Page role="student" title={fresh ? 'Nova rotina' : 'Editar rotina'} back="/aluno">
      {(db, me) => {
        const routine = routinesOf(db, me.id, me.id).find((r) => r.id === id);
        if (!routine && !fresh) return <p className="muted">Rotina não encontrada.</p>;
        return (
          <>
            <p className="muted">Seu personal vê suas rotinas, mas só você edita.</p>
            <PlanEditor db={db} initial={routine ?? newPlan(me.id)} nameLabel="Nome da rotina" actions={[{ label: 'Salvar rotina', status: 'published', done: 'Rotina salva.', after: () => router.push('/aluno') }]} />
            {routine && <button className="btn ghost err" onClick={() => { if (confirm(`Apagar a rotina "${routine.name}"? O histórico de treinos continua.`)) run(() => backend.deleteRoutine(id).then(() => router.push('/aluno'))); }}>Apagar rotina</button>}
          </>
        );
      }}
    </Page>
  );
}
