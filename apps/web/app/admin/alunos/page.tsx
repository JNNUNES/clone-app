'use client';
import { useState } from 'react';
import { PendingInvites } from '@/components/invite-form';
import { Page, run } from '@/components/ui';
import { backend } from '@/lib/backend';
import { useStats } from '@/lib/use-db';
import { plainText, trainersOf, trainersOfStudent, type Db, type User } from '@/lib/store';

const NONE = 'nenhum';
export default function AlunosAdmin() {
  return <Page role="trainer" admin title="Todos os alunos">{(db) => <Conteudo db={db} />}</Page>;
}

function Conteudo({ db }: { db: Db }) {
  const [q, setQ] = useState('');
  const [who, setWho] = useState('');
  const { stats } = useStats(db);
  const coaches = trainersOf(db);
  const students = db.users.filter((u) => u.role === 'student').map((u) => ({ u, by: trainersOfStudent(db, u.id) }))
    .sort((a, b) => a.u.name.localeCompare(b.u.name, 'pt-BR'));
  const found = students.filter(({ u, by }) => plainText(u.name).includes(plainText(q)) && (!who || (who === NONE ? !by.length : by.some((t) => t.id === who))));
  const invites = db.invites.filter((i) => i.role === 'student' && !i.acceptedAt);
  const move = (u: User, by: User[], id: string) => {
    const to = coaches.find((t) => t.id === id), old = by.filter((t) => t.id !== id).map((t) => t.name).join(' e ');
    const text = to
      ? `Passar ${u.name} para ${to.name}? ${old ? `O plano continua. ${old} deixa de ver os treinos e as medidas.` : 'Esse personal passa a ver os treinos e as medidas.'}`
      : `Deixar ${u.name} sem personal? Ninguém da equipe verá os treinos e as medidas. O app, o plano e o histórico continuam com o aluno.`;
    if (confirm(text)) run(() => backend.setTrainer(u.id, to?.id ?? null));
  };
  return (
    <>
      {students.length > 0 && (
        <div className="filters">
          <label className="field">Buscar<input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <label className="field">Mostrar
            <select className="input" value={who} onChange={(e) => setWho(e.target.value)}>
              <option value="">Todos</option><option value={NONE}>Sem personal</option>
              {coaches.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
        </div>
      )}
      <p className="muted" role="status">{students.length === 0 ? 'Nenhum aluno ainda. Cada personal convida os seus em Meus alunos.' : `${found.length} ${found.length === 1 ? 'aluno' : 'alunos'}`}</p>
      <ul className="list">
        {found.map(({ u, by }) => (
          <li key={u.id} className="card">
            <div className="between"><h2>{u.name}</h2>{by.length > 0 && stats?.withoutPlan.includes(u.id) && <span className="tag">Sem plano</span>}</div>
            <label className="field">Personal
              <select className="input" aria-label={`Personal de ${u.name}`} value={by.length > 1 ? '' : by[0]?.id ?? NONE} onChange={(e) => move(u, by, e.target.value)}>
                {by.length > 1 && <option value="" disabled>{by.map((t) => t.name).join(' e ')}</option>}
                <option value={NONE}>Sem personal</option>
                {coaches.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </label>
          </li>
        ))}
      </ul>
      {invites.length > 0 && <section className="card"><h2>Convites sem resposta</h2><PendingInvites list={invites} /></section>}
    </>
  );
}
