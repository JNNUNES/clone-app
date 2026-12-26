'use client';
import { useState, type ReactNode } from 'react';
import { notify } from '@/lib/changes';
import { supabase } from '@/lib/supabase-backend';

/** Entrar ou criar conta. Com confirmacao de e-mail ligada, avisa para abrir o e-mail. */
export function AuthForm({ fixedEmail, children }: { fixedEmail?: string; children?: ReactNode }) {
  const [create, setCreate] = useState(!!fixedEmail);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMessage(null);
    const credentials = { email: fixedEmail ?? email.trim(), password };
    const { data, error } = create
      ? await supabase().auth.signUp({ ...credentials, options: { emailRedirectTo: location.href } })
      : await supabase().auth.signInWithPassword(credentials);
    setBusy(false);
    if (error) setMessage({ ok: false, text: error.code === 'invalid_credentials' ? 'E-mail ou senha incorretos.' : error.message });
    else if (!data.session) setMessage({ ok: true, text: 'Enviamos um e-mail de confirmação. Abra o link para continuar.' });
    else notify();
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2>{create ? 'Criar conta' : 'Entrar'}</h2>
      <label className="field">E-mail<input className="input" type="email" required autoComplete="email" value={fixedEmail ?? email} readOnly={!!fixedEmail} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="field">Senha<input className="input" type="password" required minLength={8} autoComplete={create ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      {children}
      {message && <p className={message.ok ? 'ok' : 'err'} role="status">{message.text}</p>}
      <button className="btn" disabled={busy}>{create ? 'Criar conta' : 'Entrar'}</button>
      <button type="button" className="btn ghost" onClick={() => { setCreate(!create); setMessage(null); }}>{create ? 'Já tenho conta' : 'Criar uma conta'}</button>
    </form>
  );
}
