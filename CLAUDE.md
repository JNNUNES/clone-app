# clone-app — guia de retomada

Produto próprio de treinos (aluno, personal, administração), inspirado nos recursos públicos do Gym WP. Responder em português.

Ler nesta ordem: `replica/recon.md`, `replica/architecture.md`, `replica/features.csv`, `supabase/migrations/`.

## Estado (2026-12-26)
- Feito: reconhecimento, arquitetura e design (`replica/design/`; cores neutras até `replica-brand`; rodar `build.py` após mudar `tokens.json`).
- Feito: fase 1 como demonstração web em `apps/web` (dados no navegador). Ver `replica/build-log.md`.
- Feito: integração com Supabase, testada só no ambiente local (`replica/backend.md`).
- Pendente: projeto Supabase hospedado (o usuário cria), exportar/excluir conta, e-mail de convite, `replica-test`.
- Decisões a confirmar: fim de `replica/architecture.md`.

## Regras
- Não copiar código, marca, textos, telas ou mídia do Gym WP; não usar conta no app dele (os termos proíbem engenharia reversa).
- Não guardar chaves no repositório.
- Mudou uma migração? Rodar `replica/tests/rls.sql` e o teste `e2e-supabase`. Depois do primeiro deploy, só criar migrações novas.
