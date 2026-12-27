'use client';
import { useState } from 'react';
import { authError } from '@/lib/auth-errors';
import { supabase } from '@/lib/supabase-backend';

/** Pede o link para criar outra senha. A resposta e a mesma quando o e-mail nao tem conta. */
export function ForgotForm({ initial = '', onBack }: { initial?: string; onBack?: () => void }) {
  const [email, setEmail] = useState(initial);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form className="card" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true); setMessage(null);
      const { error } = await supabase().auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/senha` });
      setBusy(false);
      setMessage(error ? { ok: false, text: authError(error) }
        : { ok: true, text: 'Se houver uma conta com este e-mail, o link chega em alguns minutos. Confira também o spam.' });
    }}>
      <h2>Esqueci minha senha</h2>
      <p className="muted">Enviamos um link para você criar outra senha.</p>
      <label className="field">E-mail<input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      {message && <p className={message.ok ? 'ok' : 'err'} role="status">{message.text}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Enviando…' : 'Enviar link'}</button>
      {onBack && <button type="button" className="btn ghost" onClick={onBack}>Voltar para entrar</button>}
    </form>
  );
}
