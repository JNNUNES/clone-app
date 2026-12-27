'use client';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { InviteForm } from '@/components/invite-form';
import { Page, when } from '@/components/ui';
import { pendingInvites, planFor, sessionsOf, studentsOf } from '@/lib/store';
import { backend } from '@/lib/backend';

export default function Alunos() {
  return (
    <Page role="trainer" title="Alunos">
      {(db, me) => (
        <>
          {me.admin && <Link className="btn sec" href="/admin"><ShieldCheck size={18} aria-hidden /> Administração</Link>}
          <InviteForm title="Convidar aluno" send={backend.invite} pending={pendingInvites(db, me.id)} />
          {studentsOf(db, me.id).length === 0 && <p className="muted">Nenhum aluno ainda. Gere um convite para começar.</p>}
          {studentsOf(db, me.id).map((u) => {
            const last = sessionsOf(db, me.id, u.id).find((s) => s.finishedAt);
            const plan = planFor(db, me.id, u.id);
            return (
              <Link key={u.id} className="card" href={`/personal/alunos/${u.id}`}>
                <div className="between">
                  <h2>{u.name}</h2>
                  <span className={`tag ${plan?.status === 'published' ? 'ok' : ''}`}>{!plan ? 'Sem plano' : plan.status === 'published' ? 'Plano publicado' : 'Rascunho'}</span>
                </div>
                <p className="muted">{last ? `Último treino: ${when(last.startedAt)}` : 'Ainda não treinou'}</p>
              </Link>
            );
          })}
        </>
      )}
    </Page>
  );
}
