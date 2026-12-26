'use client';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { acceptInvite } from '@/lib/store';
import { mutate, setActor } from '@/lib/demo-backend';
import { useDb } from '@/lib/use-db';

export default function ConviteDemo() {
  const { token } = useParams<{ token: string }>();
  const state = useDb();
  const router = useRouter();
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  if (!state) return <main className="page"><p className="muted" role="status">Carregando…</p></main>;
  const inv = state.db.invites.find((i) => i.token === token && !i.acceptedAt);
  if (!inv) return <main className="page"><h1>Convite indisponível</h1><p className="muted">Ele já foi usado ou não existe neste navegador.</p><Link className="btn" href="/">Ir para a entrada</Link></main>;
  return (
    <main className="page" style={{ maxWidth: 420 }}>
      <h1>Olá, {inv.name}</h1>
      <form className="card" onSubmit={(e) => {
        e.preventDefault();
        try { setActor(mutate((db) => acceptInvite(db, token, consent))); router.push('/aluno'); }
        catch (err) { setError((err as Error).message); }
      }}>
        <label className="row" style={{ alignItems: 'start', flexWrap: 'nowrap' }}>
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span className="muted">Tenho 18 anos ou mais e aceito que meu personal veja os treinos, o peso e as medidas que eu registrar.</span>
        </label>
        {error && <p className="err" role="alert">{error}</p>}
        <button className="btn">Aceitar convite</button>
      </form>
    </main>
  );
}
