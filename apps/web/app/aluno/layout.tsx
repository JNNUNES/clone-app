import { Suspense, type ReactNode } from 'react';

// As telas do aluno sao estaticas (o id vai em ?id=) para abrir sem internet; ver public/sw.js.
export default function Layout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<main className="page"><p className="muted">Carregando…</p></main>}>{children}</Suspense>;
}
