# clone-app — guia de retomada

Produto próprio de treinos (aluno, personal, administração), inspirado nos recursos públicos do Gym WP. Responder em português.

Ler nesta ordem: `replica/recon.md`, `replica/architecture.md`, `replica/features.csv`, `replica/schema.sql`.

## Estado (2026-12-26)
- Feito: reconhecimento, arquitetura e design (`replica/design/`; cores neutras até `replica-brand`; rodar `build.py` após mudar `tokens.json`).
- Feito: fase 1 como demonstração web em `apps/web` (dados no navegador). Ver `replica/build-log.md`.
- Pendente: backend real (`replica-backend`, Supabase) e depois testes (`replica-test`).
- Decisões a confirmar: fim de `replica/architecture.md`.

## Regras
- Não copiar código, marca, textos, telas ou mídia do Gym WP; não usar conta no app dele (os termos proíbem engenharia reversa).
- Não guardar chaves no repositório.
- Mudou `schema.sql`? Rodar `replica/tests/rls.sql` em um banco descartável.
