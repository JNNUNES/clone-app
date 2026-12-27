'use client';
import Link from 'next/link';
import { useState } from 'react';
import { backend } from '@/lib/backend';
import type { Invite } from '@/lib/store';
import { run } from './ui';

/** Gera o link do convite e lista os pendentes. */
export function InviteForm({ title, send, pending }: { title: string; send: (name: string, email: string) => Promise<string>; pending: Invite[] }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [link, setLink] = useState<{ name: string; token: string } | null>(null);
  return (
    <form className="card" noValidate onSubmit={(e) => {
      e.preventDefault();
      send(name, email).then(
        (token) => { setLink({ name, token }); setName(''); setEmail(''); setError(''); },
        (err: Error) => setError(err.message),
      );
    }}>
      <h2>{title}</h2>
      <div className="row">
        <label className="field">Nome<input className="input" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="field">E-mail<input className="input" type="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <button className="btn">Gerar convite</button>
      </div>
      {error && <p className="err" role="alert">{error}</p>}
      {link && <p role="status">Envie para {link.name}: <Link className="underline break-all" href={`/convite/${link.token}`}>abrir link do convite</Link><br /><span className="muted">Copie o link agora. Ele vale 7 dias.</span></p>}
      <PendingInvites list={pending} onCancel={() => setLink(null)} />
    </form>
  );
}

export function PendingInvites({ list, onCancel }: { list: Invite[]; onCancel?: () => void }) {
  return list.map((i) => (
    <div key={i.id} className="between" style={{ flexWrap: 'nowrap' }}>
      <p className="muted break-words min-w-0">Convite pendente: {i.name} ({i.email})</p>
      <button type="button" className="btn ghost" aria-label={`Cancelar convite de ${i.name}`} onClick={() => {
        if (confirm(`Cancelar o convite de ${i.name}? O link deixa de funcionar.`)) run(async () => { await backend.cancelInvite(i.id); onCancel?.(); });
      }}>Cancelar</button>
    </div>
  ));
}
