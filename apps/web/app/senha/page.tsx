import type { Metadata } from 'next';
import NovaSenha from '@/components/nova-senha';

export const metadata: Metadata = { title: 'Nova senha · IF-APP', referrer: 'no-referrer' };
export default function Page() {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) return <NovaSenha />;
  return <main className="page" style={{ maxWidth: 420 }}><h1>IF-APP</h1><p className="muted">A demonstração não usa senha.</p><a className="btn" href="/">Voltar</a></main>;
}
