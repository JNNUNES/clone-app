'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Page, when } from '@/components/ui';
import { sessionById, setComment, volumeKg } from '@/lib/store';
import { mutate } from '@/lib/use-db';

export default function Resumo() {
  const { id } = useParams<{ id: string }>();
  return (
    <Page role="student" title="Resumo do treino" back="/aluno">
      {(db, me) => {
        const s = sessionById(db, me.id, id);
        if (!s?.finishedAt) return <p className="muted">Resumo indisponível.</p>;
        const count = (st: string) => s.logs.filter((l) => l.status === st).length;
        const minutes = Math.max(1, Math.round((Date.parse(s.finishedAt) - Date.parse(s.startedAt)) / 60000));
        return (
          <>
            <div className="card">
              <h2>{s.dayName}</h2>
              <p className="muted">{when(s.startedAt)} · {minutes} min</p>
              <p>{count('done')} série(s) feitas · {count('skipped')} pulada(s) · {volumeKg(s)} kg de volume</p>
            </div>
            <label className="field">Comentário para o personal
              <textarea className="input" rows={3} maxLength={500} defaultValue={s.comment} onBlur={(e) => mutate((d) => setComment(d, me.id, id, e.target.value))} />
            </label>
            <Link className="btn" href="/aluno">Concluir</Link>
          </>
        );
      }}
    </Page>
  );
}
