'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Page, when } from '@/components/ui';
import { invite, pendingInvites, planFor, sessionsOf, studentsOf } from '@/lib/store';
import { mutate } from '@/lib/use-db';

export default function Alunos() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  return (
    <Page role="trainer" title="Alunos">
      {(db, me) => (
        <>
          <form className="card" noValidate onSubmit={(e) => {
            e.preventDefault();
            try { mutate((d) => invite(d, me.id, name, email)); setName(''); setEmail(''); setError(''); }
            catch (err) { setError((err as Error).message); }
          }}>
            <h2>Convidar aluno</h2>
            <div className="row">
              <label className="field">Nome<input className="input" value={name} onChange={(e) => setName(e.target.value)} /></label>
              <label className="field">E-mail<input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
              <button className="btn">Gerar convite</button>
            </div>
            {error && <p className="err" role="alert">{error}</p>}
            {pendingInvites(db, me.id).map((i) => (
              <p key={i.token} className="muted">Convite pendente de {i.name}: <Link className="underline" href={`/convite/${i.token}`}>abrir link do convite</Link></p>
            ))}
          </form>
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
