# Registro de construção

## 2026-12-26 — fase 1 (web, demonstração)

| tela | situação | o que falta |
| --- | --- | --- |
| S01 entrada e convite | parcial | login real, e-mail do convite, link válido em outro aparelho |
| S12 alunos | parcial | busca, encerrar vínculo |
| S13 ficha do aluno | feito | |
| S14 editor de plano | feito | modelos (S15), reordenar |
| S03 treinos do aluno | feito | |
| S04 execução | parcial | som no fim do descanso |
| S05 resumo | feito | recordes |

Dados de demonstração em `localStorage` (`apps/web/lib/store.ts`); não é segurança real. Componentes sem página isolada: usam as classes de `app/globals.css`.

## 2026-12-26 — telas do aluno

| tela | situação | o que falta |
| --- | --- | --- |
| V01 início | sim | |
| V06, V09, V10 exercícios | parcial | mídia própria ou licenciada, criar exercício |
| V11, V12 atividades e histórico | parcial | exportar, resumo do mês, registro manual |
| V13 recuperação muscular | não | |
| V15 corpo | parcial | fotos, dobras cutâneas |
| V02 a V05, V07, V08 explorar e rotinas | parcial | `/aluno/explorar` e `/aluno/rotinas` feitos; `/aluno/imediato` e troca no treino feitos; falta criar exercício |

Rotina própria = plano com `created_by = student_id`: o aluno edita, o personal só vê. Troca e treino imediato: `apps/web/lib/quick.ts` (sugestões) e `store.ts` (regras); treino imediato = sessão sem `day_id`, uma aberta por vez. Planos prontos em `apps/web/lib/programs.ts` (texto nosso; ficam no app, não no banco).

Catálogo: `apps/web/lib/catalog.ts` é a fonte; mudou, criar migração (o teste unitário confere). Cálculos em `lib/insights.ts`.

Sem internet: `public/sw.js` guarda as telas do aluno (estáticas, id em `?id=`; tela nova do aluno entra na lista `PAGES`); `lib/offline.ts` guarda dados e fila; `sync_session` recebe o estado completo do treino. Toda ação de treino passa por essa fila, com ou sem conexão.

Supabase: o treino guarda uma cópia dos itens do dia (`sessions.items`). Ver `backend.md`.

## 2026-12-27 — administração

| tela | situação | o que falta |
| --- | --- | --- |
| S16 painel | parcial | evolução no tempo |
| S17 equipe e alunos | feito | |
| S18 exercícios do negócio | feito | mídia |
| S19 cobrança | não | |

- Administrador é um personal com o papel `admin` (`User.admin`). Quem cria o negócio tem os dois papéis.
- Não vê treinos, medidas nem anotações de alunos de outros. O painel usa `org_stats`, que só devolve totais de treino com 5 alunos ou mais.
- Trocar o personal encerra o vínculo antigo. Sem personal, o aluno mantém app, plano e histórico. O aluno vê no início quem é o personal dele.
- Consentimento na versão `2` (`components/invite-terms.tsx`): fala do personal responsável e da troca dentro da equipe. Mudou o texto? Mudar a versão em `accept_invite`.
- Exercício arquivado sai das buscas (`activeExercises`) e continua nos planos e no histórico.
