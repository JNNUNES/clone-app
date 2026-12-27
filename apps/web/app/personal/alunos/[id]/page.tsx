'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { fmt, Page, run, setText, shortDate, when } from '@/components/ui';
import { bodyOf, GIRTHS, logUnit, measurementsOf, notesFor, planFor, routinesOf, sessionsOf, trains, userById, volumeKg } from '@/lib/store';
import { backend } from '@/lib/backend';

export default function Ficha() {
  const { id } = useParams<{ id: string }>();
  const [note, setNote] = useState('');
  return (
    <Page role="trainer" title="Ficha do aluno" back="/personal/alunos">
      {(db, me) => {
        if (!trains(db, me.id, id)) return <p className="muted">Aluno não encontrado.</p>;
        const plan = planFor(db, me.id, id);
        const sessions = sessionsOf(db, me.id, id);
        const measure = measurementsOf(db, me.id, id)[0];
        const goal = bodyOf(db, me.id, id)?.weightGoalKg;
        const name = (x: string) => db.exercises.find((e) => e.id === x)?.name ?? x;
        return (
          <>
            <div className="card">
              <div className="between">
                <div><h2>{userById(db, id)?.name}</h2><p className="muted">{plan ? `${plan.name} · ${plan.status === 'published' ? 'publicado' : 'rascunho'}` : 'Sem plano'}</p></div>
                <Link className="btn" href={`/personal/alunos/${id}/plano`}>{plan ? 'Editar plano' : 'Montar plano'}</Link>
              </div>
            </div>
            {measure && (
              <div className="card">
                <h2>Medidas de {shortDate(measure.date)}</h2>
                <p>{[
                  measure.weightKg !== null && `Peso ${fmt(measure.weightKg)} kg${goal ? ` (meta ${fmt(goal)} kg)` : ''}`,
                  measure.bodyFatPct !== null && `Gordura ${fmt(measure.bodyFatPct)}%`,
                  ...Object.entries(measure.girthsCm).map(([k, v]) => `${GIRTHS[k] ?? k} ${fmt(v)} cm`),
                ].filter(Boolean).join(' · ')}</p>
              </div>
            )}
            {routinesOf(db, me.id, id).map((r) => (
              <details key={r.id} className="card">
                <summary>Rotina do aluno: {r.name}</summary>
                {r.days.map((d) => <p key={d.id}><b>{d.name}</b><br /><span className="muted">{d.items.map((i) => `${name(i.exerciseId)} ${i.sets} × ${i.reps}`).join(' · ')}</span></p>)}
              </details>
            ))}
            <h2>Treinos</h2>
            {sessions.length === 0 && <p className="muted">Nenhum treino registrado.</p>}
            {sessions.map((s) => (
              <details key={s.id} className="card">
                <summary>{s.dayName} · {when(s.startedAt)} · {s.finishedAt ? `${volumeKg(s)} kg de volume` : 'em andamento'}</summary>
                <ul className="muted">
                  {s.logs.map((l) => <li key={l.exerciseId + l.setNumber}>{name(l.exerciseId)}, série {l.setNumber}: {l.status === 'done' ? setText(l.reps, logUnit(s, l.exerciseId), l.loadKg) : 'pulada'}</li>)}
                </ul>
                {s.items.filter((i) => i.swappedFrom).map((i) => <p key={i.exerciseId} className="muted">Trocou {name(i.swappedFrom!)} por {name(i.exerciseId)}</p>)}
                {s.comment && <p>“{s.comment}”</p>}
              </details>
            ))}
            <form className="card" onSubmit={(e) => { e.preventDefault(); if (!note.trim()) return; run(() => backend.addNote(id, note).then(() => setNote(''))); }}>
              <h2>Anotações privadas</h2>
              {notesFor(db, me.id, id).map((n) => <p key={n.id}><span className="muted">{when(n.createdAt)}</span><br />{n.body}</p>)}
              <label className="field">Nova anotação<textarea className="input" rows={3} maxLength={4000} value={note} onChange={(e) => setNote(e.target.value)} /></label>
              <button className="btn sec">Salvar anotação</button>
            </form>
          </>
        );
      }}
    </Page>
  );
}
