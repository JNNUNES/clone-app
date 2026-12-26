'use client';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { backend } from '@/lib/backend';
import { notify } from '@/lib/changes';
import { ok, supabase } from '@/lib/supabase-backend';
import { useDb } from '@/lib/use-db';
import { AuthForm } from './auth-form';

export default function Convite() {
  const { token } = useParams<{ token: string }>();
  const state = useDb();
  const router = useRouter();
  const [info, setInfo] = useState<{ name: string; email: string } | null | undefined>(undefined);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    supabase().rpc('invite_info', { token }).then(({ data, error }) => { if (error) setError(error.message); setInfo(data?.[0] ?? null); });
  }, [token]);

  if (!state || info === undefined) return <main className="page"><p className="muted" role="status">Carregando…</p></main>;
  if (!info) return <main className="page"><h1>Convite indisponível</h1><p className="muted">{error || 'Ele venceu, já foi usado ou o link está incompleto.'}</p><Link className="btn" href="/">Ir para a entrada</Link></main>;
  return (
    <main className="page" style={{ maxWidth: 420 }}>
      <h1>Olá, {info.name}</h1>
      {!state.actor ? <AuthForm fixedEmail={info.email} /> : (
        <form className="card" onSubmit={async (e) => {
          e.preventDefault();
          try { ok(await supabase().rpc('accept_invite', { token, health_consent: consent })); notify(); router.push('/aluno'); }
          catch (err) { setError((err as Error).message); }
        }}>
          <label className="row" style={{ alignItems: 'start', flexWrap: 'nowrap' }}>
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span className="muted">Tenho 18 anos ou mais e aceito que meu personal veja os treinos, o peso e as medidas que eu registrar.</span>
          </label>
          {error && <p className="err" role="alert">{error}</p>}
          <button className="btn">Aceitar convite</button>
          <button type="button" className="btn ghost" onClick={() => void backend.signOut()}>Usar outra conta</button>
        </form>
      )}
    </main>
  );
}
