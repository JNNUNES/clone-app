import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/inter';
import { ServiceWorker } from '@/components/service-worker';
import './globals.css';

export const metadata: Metadata = {
  title: process.env.NEXT_PUBLIC_SUPABASE_URL ? 'IF-APP' : 'IF-APP (demonstração)',
  appleWebApp: { capable: true, title: 'IF-APP', statusBarStyle: 'black' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#0a0a0a', colorScheme: 'dark' };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}<ServiceWorker /></body>
    </html>
  );
}
