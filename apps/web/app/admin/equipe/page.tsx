'use client';
import { InviteForm } from '@/components/invite-form';
import { Page, run } from '@/components/ui';
import { backend } from '@/lib/backend';
import { studentsOf, trainersOf } from '@/lib/store';

export default function Equipe() {
  return (
    <Page role="trainer" admin title="Equipe">
      {(db, me) => (
        <>
          <InviteForm title="Convidar personal" send={backend.inviteTrainer} pending={db.invites.filter((i) => i.role === 'trainer' && !i.acceptedAt)} />
          {trainersOf(db).map((u) => {
            const n = studentsOf(db, u.id).length;
            return (
              <section key={u.id} className="card" aria-label={u.name}>
                <div className="between"><h2>{u.name}{u.id === me.id && ' (você)'}</h2>{u.admin && <span className="tag ok">Administração</span>}</div>
                <p className="muted">{n === 0 ? 'Sem alunos' : n === 1 ? '1 aluno' : `${n} alunos`}</p>
                {u.id !== me.id && (
                  <div className="row">
                    <button className="btn sec" onClick={() => {
                      if (confirm(u.admin ? `Tirar ${u.name} da administração? O acesso como personal continua.` : `Dar a ${u.name} acesso à administração? Vai poder convidar, trocar alunos de personal e tirar acessos.`))
                        run(() => backend.setAdmin(u.id, !u.admin));
                    }}>{u.admin ? 'Tirar da administração' : 'Tornar administrador'}</button>
                    <button className="btn ghost err" onClick={() => {
                      if (n) alert(`Passe ${n === 1 ? 'o aluno' : 'os alunos'} de ${u.name} para outro personal antes de tirar o acesso. Isso fica em Alunos.`);
                      else if (confirm(`Tirar o acesso de ${u.name}? A pessoa sai da equipe na hora.`)) run(() => backend.removeTrainer(u.id));
                    }}>Tirar acesso</button>
                  </div>
                )}
              </section>
            );
          })}
        </>
      )}
    </Page>
  );
}
