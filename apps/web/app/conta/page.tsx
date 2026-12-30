import type { Metadata } from 'next';
import Conta from '@/components/conta';

export const metadata: Metadata = { title: 'Minha conta · IF-APP' };
export default function Page() {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) return <Conta />;
  return <main className="page" style={{ maxWidth: 420 }}><h1>Minha conta</h1><p className="muted">A demonstração não usa conta. Os dados ficam só neste navegador.</p><a className="btn" href="/">Voltar</a></main>;
}
