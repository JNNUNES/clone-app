'use client';
import Convite from '@/components/convite';
import ConviteDemo from '@/components/convite-demo';
import { isDemo } from '@/lib/backend';

export default function Page() { return isDemo ? <ConviteDemo /> : <Convite />; }
