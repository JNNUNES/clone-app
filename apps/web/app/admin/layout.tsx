import { Suspense, type ReactNode } from 'react';

export default function Layout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<main className="page"><p className="muted">Carregando…</p></main>}>{children}</Suspense>;
}
