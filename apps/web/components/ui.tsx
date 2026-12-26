'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import type { ReactNode } from 'react';
import { userById, type Db, type Role, type User } from '@/lib/store';
import { setActor, useDb } from '@/lib/use-db';

/** So mostra o conteudo para o papel certo, ja com os dados carregados. */
export function Page({ role, title, back, children }: { role: Role; title: string; back?: string; children: (db: Db, me: User) => ReactNode }) {
  const state = useDb();
  const router = useRouter();
  if (!state) return <main className="page"><p className="muted" role="status">Carregando…</p></main>;
  const me = state.actor ? userById(state.db, state.actor) : undefined;
  if (!me || me.role !== role)
    return <main className="page"><h1>Sem permissão</h1><p className="muted">Entre como {role === 'trainer' ? 'personal' : 'aluno'} para ver esta tela.</p><Link className="btn" href="/">Ir para a entrada</Link></main>;
  return (
    <main className="page">
      <header className="top">
        <div>
          {back && <Link className="muted back" href={back}>← Voltar</Link>}
          <h1>{title}</h1>
          <p className="muted">{me.name} · demonstração</p>
        </div>
        <button className="btn ghost" onClick={() => { setActor(null); router.push('/'); }}><LogOut size={18} aria-hidden /> Sair</button>
      </header>
      {children(state.db, me)}
    </main>
  );
}
export const when = (iso: string) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
