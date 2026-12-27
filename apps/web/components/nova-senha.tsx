'use client';
import { useEffect, useState } from 'react';
import { authError } from '@/lib/auth-errors';
import * as offline from '@/lib/offline';
import { refresh, supabase } from '@/lib/supabase-backend';
import { ForgotForm } from './forgot-form';

const FLAG = 'if-app:nova-senha'; // esta aba chegou por um link de recuperacao ja validado
type Step = 'loading' | 'ask' | 'expired' | 'new' | 'done';

/** Chegada do link do e-mail. Dois formatos: o nosso (#token_hash, gasto so ao salvar, para que
 *  leitores automaticos de e-mail nao o invalidem) e o padrao do Supabase (#access_token, ja com sessao). */
export default function NovaSenha() {
  const [step, setStep] = useState<Step>('loading');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const hash = new URLSearchParams(location.hash.slice(1)), recovery = hash.get('type') === 'recovery';
    void (async () => {
      if (hash.get('token_hash')) { setToken(hash.get('token_hash')!); return setStep('new'); }
      if (hash.get('error') || hash.get('error_code')) return setStep('expired');
      if (!recovery && !sessionStorage.getItem(FLAG)) return setStep('ask');
      const { data } = await supabase().auth.getSession(); // aqui o cliente le o #access_token
      if (data.session) sessionStorage.setItem(FLAG, '1');
      setStep(data.session ? 'new' : 'expired');
    })();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (password !== again) return setError('As duas senhas estão diferentes.');
    setBusy(true); setError('');
    const auth = supabase().auth;
    if (token) {
      const { error: bad } = await auth.verifyOtp({ type: 'recovery', token_hash: token });
      if (bad?.code === 'otp_expired') { setBusy(false); return setStep('expired'); }
      if (bad) { setBusy(false); return setError(authError(bad)); }
      setToken(''); sessionStorage.setItem(FLAG, '1');
      history.replaceState(null, '', location.pathname);
    }
    const { data, error: bad } = await auth.updateUser({ password });
    if (bad) { setBusy(false); return setError(authError(bad)); }
    sessionStorage.removeItem(FLAG);
    await auth.signOut({ scope: 'others' }); // quem estava com a senha antiga em outro aparelho sai
    const last = offline.lastUser(localStorage);
    if (last && last !== data.user.id) offline.lock(localStorage); // aparelho usado antes por outra pessoa
    refresh();
    setEmail(data.user.email ?? '');
    setStep('done');
  }

  return (
    <main className="page" style={{ maxWidth: 420 }}>
      <h1>IF-APP</h1>
      {step === 'loading' && <p className="muted" role="status">Carregando…</p>}
      {step === 'expired' && <p className="err" role="alert">Este link venceu ou já foi usado. Peça um novo.</p>}
      {(step === 'ask' || step === 'expired') && <><ForgotForm /><a className="btn ghost" href="/">Voltar para entrar</a></>}
      {step === 'new' && (
        <form className="card" onSubmit={save}>
          <h2>Criar nova senha</h2>
          <label className="field">Nova senha<input className="input" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          <label className="field">Repita a nova senha<input className="input" type="password" required minLength={8} autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} /></label>
          <p className="muted">Pelo menos 8 caracteres. Os outros aparelhos vão precisar entrar de novo.</p>
          {error && <p className="err" role="alert">{error}</p>}
          <button className="btn" disabled={busy}>{busy ? 'Salvando…' : 'Salvar nova senha'}</button>
        </form>
      )}
      {step === 'done' && (
        <section className="card">
          <h2>Senha alterada</h2>
          <p>Conta: <b className="break-all">{email}</b></p>
          <p>Você já está conectado neste navegador. Se usa o app instalado no celular, entre nele com a senha nova.</p>
          <a className="btn" href="/">Continuar</a>
        </section>
      )}
    </main>
  );
}
