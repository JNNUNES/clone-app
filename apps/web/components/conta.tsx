'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { authError } from '@/lib/auth-errors';
import { backend } from '@/lib/backend';
import { trainersOfStudent, userById } from '@/lib/store';
import { ok, refresh, supabase } from '@/lib/supabase-backend';
import { useDb } from '@/lib/use-db';

/** Baixar os dados, retirar o consentimento e excluir a conta. Serve para todos os papeis. */
export default function Conta() {
  const state = useDb();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ at: 'data' | 'consent' | 'delete'; ok: boolean; text: string } | null>(null);
  const [deleted, setDeleted] = useState(false);
  const actor = state?.actor;
  useEffect(() => { if (actor) void supabase().auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? '')); }, [actor]);

  if (deleted) return <main className="page" style={{ maxWidth: 420 }}><h1>Conta excluída</h1><p>Sua conta e os seus dados foram apagados do IF-APP.</p><a className="btn" href="/">Ir para a entrada</a></main>;
  if (!state) return <main className="page"><p className="muted" role="status">Carregando…</p></main>;
  if (state.error) return <main className="page"><p className="err" role="alert">{state.error}</p><button className="btn" onClick={() => location.reload()}>Tentar de novo</button></main>;
  if (!actor) return <main className="page"><h1>Minha conta</h1><p className="muted">Entre para ver a sua conta.</p><Link className="btn" href="/">Ir para a entrada</Link></main>;

  const me = userById(state.db, actor), student = me?.role === 'student', coaches = trainersOfStudent(state.db, actor);
  const act = async (at: NonNullable<typeof message>['at'], done: string, fn: () => Promise<unknown>) => {
    setBusy(true); setMessage(null);
    try { await fn(); setMessage({ at, ok: true, text: done }); } catch (e) { setMessage({ at, ok: false, text: (e as Error).message }); }
    setBusy(false);
  };
  const note = (at: string) => message?.at === at && <p className={message.ok ? 'ok' : 'err'} role={message.ok ? 'status' : 'alert'}>{message.text}</p>;
  const pending = async () => { if (await backend.flush()) throw new Error('Há treino que ainda não foi enviado. Conecte à internet e tente de novo.'); };

  const download = () => act('data', 'Arquivo baixado. Procure em Downloads.', async () => {
    await pending();
    const data = ok(await supabase().rpc('export_my_data'));
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'meus-dados-if-app.json' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  });
  const revoke = () => {
    if (!confirm('Retirar a autorização? O personal deixa de ver os seus treinos e medidas agora. Para voltar, ele precisa mandar um convite novo.')) return;
    void act('consent', 'Autorização retirada. Nenhum personal vê mais os seus dados.', async () => { ok(await supabase().rpc('revoke_health_consent')); refresh(); });
  };
  const remove = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirm('Excluir a conta para sempre? Não dá para desfazer.')) return;
    void act('delete', '', async () => {
      const { error } = await supabase().auth.signInWithPassword({ email, password }); // o banco exige senha digitada agora
      if (error) throw new Error(error.code === 'invalid_credentials' ? 'Senha incorreta.' : authError(error));
      ok(await supabase().rpc('delete_account'));
      setDeleted(true);
      await backend.signOut(); // apaga a copia deste aparelho
    });
  };

  return (
    <main className="page" style={{ maxWidth: 560 }}>
      <header><Link className="muted back" href="/">← Voltar</Link><h1>Minha conta</h1><p className="muted break-all">{[me?.name, email].filter(Boolean).join(' · ')}</p></header>
      <section className="card">
        <h2>Baixar meus dados</h2>
        <p className="muted">{student ? 'Um arquivo com o seu perfil, treinos, medidas, planos, favoritos e autorizações.' : 'Um arquivo com o seu perfil, o seu papel no negócio e as suas autorizações. Os dados dos alunos não entram.'}</p>
        {note('data')}
        <button className="btn sec" disabled={busy} onClick={() => void download()}>Baixar meus dados</button>
      </section>
      {student && (
        <section className="card">
          <h2>Quem vê meus dados</h2>
          <p className="muted">{coaches.length ? `${coaches.map((t) => t.name).join(' e ')} vê os seus treinos, peso e medidas. Você pode retirar essa autorização e continuar usando o app sozinho.` : 'Nenhum personal vê os seus treinos e medidas.'}</p>
          {note('consent')}
          {coaches.length > 0 && <button className="btn sec" disabled={busy} onClick={revoke}>Retirar autorização</button>}
        </section>
      )}
      <form className="card" onSubmit={remove}>
        <h2>Excluir conta</h2>
        <p className="muted">{student ? 'Apaga para sempre o seu perfil, treinos, medidas, rotinas, planos e as anotações do personal sobre você.' : 'Apaga para sempre o seu perfil, o seu acesso e as suas anotações sobre os alunos. Os planos que você montou continuam com eles.'} Se quiser guardar uma cópia, baixe os dados antes.</p>
        <label className="field">Sua senha<input className="input" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {note('delete')}
        <button className="btn sec err" disabled={busy}>Excluir minha conta</button>
      </form>
    </main>
  );
}
