'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { backend } from '@/lib/backend';
import { userById } from '@/lib/store';
import { ok, refresh, supabase } from '@/lib/supabase-backend';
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
      {!state.actor ? <><h1>IF-APP</h1><AuthForm /><p className="muted">Aluno, personal e administração entram por aqui, cada um com a sua conta. Recebeu um convite? No primeiro acesso, abra o link dele.</p></> : (
        <>
          <h1>Primeiro acesso</h1>
          <form className="card" onSubmit={async (e) => {
            e.preventDefault();
            try { ok(await supabase().rpc('create_org', { org_name: org, person_name: name })); refresh(); }
            catch (err) { setError((err as Error).message); }
          }}>
            <p className="muted">Para quem vai abrir o próprio negócio. Se você é aluno ou vai entrar em uma equipe, abra o link de convite em vez de preencher isto.</p>
            <label className="field">Seu nome<input className="input" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></label>
            <label className="field">Nome do seu negócio<input className="input" required maxLength={80} value={org} onChange={(e) => setOrg(e.target.value)} /></label>
            {error && <p className="err" role="alert">{error}</p>}
            <button className="btn">Começar</button>
          </form>
          <button className="btn ghost" onClick={() => void backend.signOut()}>Sair</button>
          <Link className="btn ghost" href="/conta">Minha conta</Link>
        </>
      )}
    </main>
  );
}
