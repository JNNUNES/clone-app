'use client';
import Entrada from '@/components/entrada';
import EntradaDemo from '@/components/entrada-demo';
import { isDemo } from '@/lib/backend';

export default function Page() { return isDemo ? <EntradaDemo /> : <Entrada />; }
