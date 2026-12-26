'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Page, when } from '@/components/ui';
import { pendingInvites, planFor, sessionsOf, studentsOf } from '@/lib/store';
import { backend } from '@/lib/backend';

export default function Alunos() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [link, setLink] = useState<{ name: string; token: string } | null>(null);
  return (
    <Page role="trainer" title="Alunos">
      {(db, me) => (
        <>
          <form className="card" noValidate onSubmit={(e) => {
            e.preventDefault();
            backend.invite(name, email).then(
              (token) => { setLink({ name, token }); setName(''); setEmail(''); setError(''); },
              (err: Error) => setError(err.message),
            );
          }}>
            <h2>Convidar aluno</h2>
            <div className="row">
              <label className="field">Nome<input className="input" value={name} onChange={(e) => setName(e.target.value)} /></label>
              <label className="field">E-mail<input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
              <button className="btn">Gerar convite</button>
            </div>
            {error && <p className="err" role="alert">{error}</p>}
            {pendingInvites(db, me.id).map((i) => (
              <p key={i.email} className="muted">Convite pendente: {i.name} ({i.email})</p>
            ))}
            {link && <p role="status">Envie para {link.name}: <Link className="underline break-all" href={`/convite/${link.token}`}>abrir link do convite</Link><br /><span className="muted">Copie o link agora. Ele vale 7 dias.</span></p>}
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
