# Registro de construção

## 2026-12-26 — fase 1 (web, demonstração)

| tela | situação | o que falta |
| --- | --- | --- |
| S01 entrada e convite | parcial | login real, e-mail do convite, link válido em outro aparelho |
| S12 alunos | parcial | busca, encerrar vínculo |
| S13 ficha do aluno | feito | |
| S14 editor de plano | feito | modelos (S15), reordenar |
| S03 treinos do aluno | feito | |
| S04 execução | parcial | som no fim do descanso, trocar exercício, uso sem internet |
| S05 resumo | feito | recordes |

Dados de demonstração em `localStorage` (`apps/web/lib/store.ts`); não é segurança real. Componentes sem página isolada: usam as classes de `app/globals.css`.

Supabase: o treino guarda uma cópia dos itens do dia (`sessions.items`). Ver `backend.md`.
