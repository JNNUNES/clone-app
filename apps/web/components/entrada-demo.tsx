'use client';
import { useRouter } from 'next/navigation';
import { resetDemo, setActor } from '@/lib/demo-backend';
import { useDb } from '@/lib/use-db';

export default function EntradaDemo() {
  const state = useDb();
  const router = useRouter();
  if (!state) return <main className="page"><p className="muted" role="status">Carregando…</p></main>;
  const enter = (id: string, path: string) => { setActor(id); router.push(path); };
  const others = state.db.users.filter((u) => u.id !== 't1');
  return (
    <main className="page" style={{ maxWidth: 420 }}>
      <h1>IF-APP</h1>
      <p className="muted">Demonstração: os dados ficam só neste navegador e não há senha. Não use dados reais.</p>
      <div className="card">
        <button className="btn" onClick={() => enter('t1', '/personal/alunos')}>Entrar como personal</button>
        {others.map((u) => <button key={u.id} className="btn sec" onClick={() => enter(u.id, u.role === 'trainer' ? '/personal/alunos' : '/aluno')}>Entrar como {u.name} ({u.role === 'trainer' ? 'personal' : 'aluno'})</button>)}
      </div>
      <button className="btn ghost" onClick={() => { if (confirm('Apagar todos os dados da demonstração?')) resetDemo(); }}>Recomeçar demonstração</button>
    </main>
  );
}
