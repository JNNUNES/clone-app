'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { backend } from '@/lib/backend';
import { notify } from '@/lib/changes';
import { userById } from '@/lib/store';
import { ok, supabase } from '@/lib/supabase-backend';
import { useDb } from '@/lib/use-db';
import { AuthForm } from './auth-form';

export default function Entrada() {
  const state = useDb();
  const router = useRouter();
  const [org, setOrg] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const role = state?.actor && state.db ? userById(state.db, state.actor)?.role : undefined;
  useEffect(() => { if (role) router.replace(role === 'trainer' ? '/personal/alunos' : '/aluno'); }, [role, router]);

  if (!state || role) return <main className="page"><p className="muted" role="status">Carregando…</p></main>;
  return (
    <main className="page" style={{ maxWidth: 420 }}>
      {state.error && <p className="err" role="alert">{state.error}</p>}
      {!state.actor ? <><h1>Treinos</h1><AuthForm /><p className="muted">É aluno? Abra o link de convite do seu personal.</p></> : (
        <>
          <h1>Primeiro acesso</h1>
          <form className="card" onSubmit={async (e) => {
            e.preventDefault();
            try { ok(await supabase().rpc('create_org', { org_name: org, person_name: name })); notify(); }
            catch (err) { setError((err as Error).message); }
          }}>
            <p className="muted">Para personais. Se você é aluno, abra o link de convite em vez de preencher isto.</p>
            <label className="field">Seu nome<input className="input" required value={name} onChange={(e) => setName(e.target.value)} /></label>
            <label className="field">Nome do seu negócio<input className="input" required value={org} onChange={(e) => setOrg(e.target.value)} /></label>
            {error && <p className="err" role="alert">{error}</p>}
            <button className="btn">Começar</button>
          </form>
          <button className="btn ghost" onClick={() => void backend.signOut()}>Sair</button>
        </>
      )}
    </main>
  );
}
