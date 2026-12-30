'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChartColumn, ClipboardList, CloudOff, Compass, Dumbbell, LayoutDashboard, LogOut, Ruler, ShieldCheck, UserRound, Users } from 'lucide-react';
import { useSyncExternalStore, type ReactNode } from 'react';
import { userById, type Db, type Role, type User } from '@/lib/store';
import { backend, isDemo } from '@/lib/backend';
import { useDb } from '@/lib/use-db';

export const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const TABS = [
  { href: '/aluno', label: 'Treinos', Icon: ClipboardList },
  { href: '/aluno/atividades', label: 'Atividades', Icon: ChartColumn },
  { href: '/aluno/explorar', label: 'Explorar', Icon: Compass },
  { href: '/aluno/exercicios', label: 'Exercícios', Icon: Dumbbell },
  { href: '/aluno/corpo', label: 'Corpo', Icon: Ruler },
];
const ADMIN_TABS = [
  { href: '/admin', label: 'Painel', Icon: LayoutDashboard },
  { href: '/admin/equipe', label: 'Equipe', Icon: ShieldCheck },
  { href: '/admin/alunos', label: 'Alunos', Icon: Users },
  { href: '/admin/exercicios', label: 'Exercícios', Icon: Dumbbell },
];
function Tabs({ list }: { list: typeof TABS }) {
  const path = usePathname();
  return (
    <nav className="tabs" aria-label="Principal">
      {list.map(({ href, label, Icon }) => {
        const current = href === list[0].href ? path === href : path.startsWith(href);
        return <Link key={href} href={href} aria-current={current ? 'page' : undefined}><Icon size={22} aria-hidden />{label}</Link>;
      })}
    </nav>
  );
}

/** Opcoes lado a lado, uma escolhida. */
export function Segmented<T extends string | number>({ label, options, value, onChange }: { label: string; options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, text]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>)}
    </div>
  );
}

const onlineEvents = (fn: () => void) => { addEventListener('online', fn); addEventListener('offline', fn); return () => { removeEventListener('online', fn); removeEventListener('offline', fn); }; };
function Connection({ pending = 0, offline, syncError }: { pending?: number; offline?: boolean; syncError?: string }) {
  const online = useSyncExternalStore(onlineEvents, () => navigator.onLine, () => true);
  if (online && !offline)
    return syncError ? (
      <div className="notice" role="alert"><span>Um treino não foi enviado: {syncError} Ele continua salvo neste aparelho.</span><button className="btn sec" onClick={() => void backend.flush()}>Tentar de novo</button></div>
    ) : null;
  return <p className="notice" role="status"><CloudOff size={18} aria-hidden /> <span>Sem internet. {pending ? 'Seu treino está salvo neste aparelho e será enviado quando a conexão voltar.' : 'Você pode treinar normalmente.'}</span></p>;
}
async function leave() {
  const left = await backend.flush();
  if (left && !confirm('Há treino que ainda não foi enviado. Sair agora apaga esse treino deste aparelho. Sair mesmo assim?')) return false;
  await backend.signOut();
  return true;
}

/** So mostra o conteudo para o papel certo, ja com os dados carregados. `admin`: area da administracao. `focus` esconde o menu. */
export function Page({ role, admin, title, back, backLabel = 'Voltar', focus, children }: { role: Role; admin?: boolean; title: string; back?: string; backLabel?: string; focus?: boolean; children: (db: Db, me: User) => ReactNode }) {
  const state = useDb();
  const router = useRouter();
  if (!state) return <main className="page"><p className="muted" role="status">Carregando…</p></main>;
  if (state.error) return <main className="page"><p className="err" role="alert">{state.error}</p><button className="btn" onClick={() => location.reload()}>Tentar de novo</button></main>;
  const me = state.actor ? userById(state.db, state.actor) : undefined;
  if (!me || me.role !== role || (admin && !me.admin))
    return <main className="page"><h1>Sem permissão</h1><p className="muted">{admin ? 'Só a administração do negócio vê esta tela.' : `Entre como ${role === 'trainer' ? 'personal' : 'aluno'} para ver esta tela.`}</p><Link className="btn" href="/">Ir para a entrada</Link></main>;
  const tabs = !focus && (admin ? ADMIN_TABS : role === 'student' ? TABS : null);
  return (
    <main className={tabs ? 'page has-tabs' : 'page'}>
      <header className="top">
        <div>
          {back && <Link className="muted back" href={back}>← {backLabel}</Link>}
          <h1>{title}</h1>
          <p className="muted">{admin ? state.db.org?.name : me.name}{isDemo && ' · demonstração'}</p>
        </div>
        <div className="row" style={{ flexWrap: 'nowrap', gap: 0 }}>
        {!isDemo && <Link className="btn ghost" href="/conta" aria-label="Minha conta"><UserRound size={18} aria-hidden /></Link>}
        <button className="btn ghost" onClick={() => { void leave().then((left) => { if (left) router.push('/'); }); }}><LogOut size={18} aria-hidden /> Sair</button>
        </div>
      </header>
      {tabs && <Tabs list={tabs} />}
      {role === 'student' && <Connection {...state} />}
      {children(state.db, me)}
    </main>
  );
}
/** Executa uma acao e mostra o erro, se houver. */
export const run = (action: () => Promise<unknown>) => { action().catch((e: Error) => alert(e.message)); };
export const when = (iso: string) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
/** Aceita data simples (aaaa-mm-dd) ou com hora, sempre no fuso do aparelho. */
export const shortDate = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00` : iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
export const fmt = (n: number, digits = 1) => n.toLocaleString('pt-BR', { maximumFractionDigits: digits });
const UNITS = { reps: 'rep', s: 's', min: 'min' };
/** Ex.: "10 rep × 20 kg", "30 s". */
export const setText = (n: number | null, unit: keyof typeof UNITS, loadKg: number | null) => `${n ?? '–'} ${UNITS[unit]}${loadKg ? ` × ${fmt(loadKg)} kg` : ''}`;
