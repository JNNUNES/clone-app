# clone-app — guia de retomada

**IF-APP**: produto próprio de treinos (aluno, personal, administração), inspirado nos recursos do Gym WP. Responder em português.

Identidade: `replica/design/IF-APP_PALETA_DE_CORES.md` (tema escuro único, destaque turquesa). Cores só por token.

Ler nesta ordem: `replica/recon.md`, `replica/architecture.md`, `replica/features.csv`, `supabase/migrations/`.

## Estado (2026-12-27)
- Feito: reconhecimento (inclui telas vistas em gravações do usuário), arquitetura e design (`replica/design/`; após mudar `tokens.json`, rodar `build.py` e copiar `tokens.css` e `tailwind.css` para `apps/web/app/`).
- Feito: fase 1 como demonstração web em `apps/web` (dados no navegador). Ver `replica/build-log.md`.
- Feito: integração com Supabase, testada só no ambiente local (`replica/backend.md`).
- Feito: telas do aluno Início, Atividades, Explorar, Exercícios, Corpo, rotinas próprias, treino imediato, troca de exercício e treino sem internet (app instalável). Próximas: criar exercício pelo aluno, som no fim do descanso.
- Feito: administração em `/admin` (painel, equipe, alunos, exercícios do negócio). Falta cobrança. Banco hospedado: migrações até 20261227000007 aplicadas (confirmado pelo usuário em 2026-12-27).
- Feito: catálogo com 283 exercícios, desenhos, créditos e lugar para vídeos próprios (`replica/catalogo.md`).
- No ar: Supabase hospedado e Vercel (publica a cada push em `main`). **Migração nova entra no banco hospedado antes do push em `main`.**
- Feito: recuperação de senha (`/senha`). Falta no painel hospedado: SMTP próprio e modelo do e-mail em português (`replica/backend.md`, E-mails).
- Feito: revisão de segurança (`replica/backend.md`). **Migração 20261228000008 ainda precisa ser colada no banco hospedado antes do próximo push em `main`.**
- Pendente: exportar/excluir conta, envio de e-mails (SMTP), termos e privacidade, `replica-test`.
- Decisões a confirmar: fim de `replica/architecture.md`.

## Regras
- Não copiar código, marca, textos, telas ou mídia do Gym WP; não usar conta no app dele (os termos proíbem engenharia reversa).
- Não guardar chaves no repositório.
- Mudou uma migração? Rodar `replica/tests/rls.sql` e o teste `e2e-supabase`. Depois do primeiro deploy, só criar migrações novas.
