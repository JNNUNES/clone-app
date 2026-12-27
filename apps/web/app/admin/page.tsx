'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Page } from '@/components/ui';
import { backend } from '@/lib/backend';
import { useStats } from '@/lib/use-db';
import { MIN_FOR_TOTALS, trainersOf, trainersOfStudent, type Db } from '@/lib/store';

export default function Painel() {
  return <Page role="trainer" admin title="Administração" back="/personal/alunos" backLabel="Meus alunos">{(db) => <Conteudo db={db} />}</Page>;
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
function Conteudo({ db }: { db: Db }) {
  const { stats, error } = useStats(db);
  const students = db.users.filter((u) => u.role === 'student');
  const alone = students.filter((u) => !trainersOfStudent(db, u.id).length).length;
  const invites = db.invites.filter((i) => !i.acceptedAt);
  const waiting = (role: string) => invites.filter((i) => i.role === role).length;
  const todo = [
    alone > 0 && { href: '/admin/alunos', text: count(alone, 'aluno sem personal', 'alunos sem personal') },
    !!stats?.withoutPlan.length && { href: '/admin/alunos', text: count(stats.withoutPlan.length, 'aluno sem plano publicado', 'alunos sem plano publicado') },
    waiting('student') > 0 && { href: '/admin/alunos', text: count(waiting('student'), 'convite de aluno sem resposta', 'convites de alunos sem resposta') },
    waiting('trainer') > 0 && { href: '/admin/equipe', text: count(waiting('trainer'), 'convite de personal sem resposta', 'convites de personais sem resposta') },
  ].filter((x) => !!x);
  return (
    <>
      <div className="stats">
        <div><span className="muted">Alunos</span><b>{students.length - alone}</b></div>
        <div><span className="muted">Personais</span><b>{trainersOf(db).length}</b></div>
        {stats?.workouts30 != null && <div><span className="muted">Treinos em 30 dias</span><b>{stats.workouts30}</b></div>}
        {stats?.active7 != null && <div><span className="muted">Treinaram em 7 dias</span><b>{stats.active7}</b></div>}
      </div>
      {error && <p className="err" role="alert">{error}</p>}
      {stats && stats.workouts30 === null && <p className="muted">O total de treinos aparece a partir de {MIN_FOR_TOTALS} alunos, para não mostrar o treino de uma pessoa só.</p>}
      <section className="card">
        <h2>Pendências</h2>
        {todo.length === 0 && <p className="muted">Nada pendente.</p>}
        {todo.map((t) => <div key={t.text} className="day"><span>{t.text}</span><Link className="link" href={t.href} aria-label={`Ver: ${t.text}`}>Ver</Link></div>)}
      </section>
      <Nome key={db.org?.name} name={db.org?.name ?? ''} />
      <p className="muted">A administração vê a equipe e os alunos, mas não os treinos, as medidas nem as anotações de cada um. Isso fica só com o personal responsável.</p>
    </>
  );
}

function Nome({ name }: { name: string }) {
  const [value, setValue] = useState(name);
  const [error, setError] = useState('');
  return (
    <form className="card" onSubmit={(e) => { e.preventDefault(); backend.renameOrg(value).then(() => setError(''), (err: Error) => setError(err.message)); }}>
      <label className="field">Nome do negócio<input className="input" maxLength={80} value={value} onChange={(e) => setValue(e.target.value)} /></label>
      {error && <p className="err" role="alert">{error}</p>}
      <button className="btn sec" disabled={value.trim() === name}>Salvar nome</button>
    </form>
  );
}
