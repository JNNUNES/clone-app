'use client';
import { useParams } from 'next/navigation';
import { newPlan, PlanEditor } from '@/components/plan-editor';
import { Page } from '@/components/ui';
import { planFor, trains, userById } from '@/lib/store';

export default function EditorPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <Page role="trainer" title="Plano de treino" back={`/personal/alunos/${id}`}>
      {(db, me) => {
        if (!trains(db, me.id, id)) return <p className="muted">Aluno não encontrado.</p>;
        const plan = planFor(db, me.id, id);
        const published = plan?.status === 'published';
        return <PlanEditor db={db} initial={plan ?? newPlan(id)} nameLabel="Nome do plano" actions={[
          { label: published ? 'Publicar alterações' : 'Publicar para o aluno', status: 'published', done: `Publicado. ${userById(db, id)?.name} já pode treinar.` },
          ...(published ? [] : [{ label: 'Salvar rascunho', status: 'draft' as const, done: 'Rascunho salvo.' }]),
        ]} />;
      }}
    </Page>
  );
}
