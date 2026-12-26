# clone-app

Projeto para criar apps próprios com as 11 skills Replica, instaladas em `.claude/skills/`.

As skills recriam o que um app faz, com código, nome, visual e textos próprios, sem copiar código, logo ou conteúdo do original.

## Ordem de uso

1. `/replica-recon` — mapeia telas, fluxos, dados e funcionalidades
2. `/replica-architect` — tecnologia, banco e API
3. `/replica-design` — cores, fontes e componentes
4. `/replica-build` — constrói tela por tela
5. `/replica-backend` — login, banco, pagamentos, e-mails
6. `/replica-test` — procura bugs
7. `/replica-diff` — nota de completude e o que falta
8. `/replica-entrepreneur` — reclamações reais dos usuários do original
9. `/replica-brand` — nome e identidade próprios
10. `/replica-launch` — página de vendas, preços e lojas
11. `/replica-deploy` — publica no seu domínio

Cada etapa grava seus arquivos na pasta `replica/`.

## Origem

Skills de [Jakeschincariol/replica-skill](https://github.com/Jakeschincariol/replica-skill) (commit 77c9436), licença MIT em `.claude/skills/replica-recon/LICENSE`.

## Rodar a demonstração (fase 1)

Precisa de Node 22.18 ou mais novo.

```bash
cd apps/web
npm install
npm run dev
```

Abra http://localhost:3000. Testes: `npm test` e, após `npm run build`, `npm run e2e`.

## Com banco de dados

Para um projeto real, ver `replica/backend.md`. Para testar localmente (precisa de Docker), na raiz:

```bash
npx --prefix apps/web supabase start
```

Use a URL e a chave publishable mostradas em `apps/web/.env.local`, faça `npm run build` e rode `npx playwright test -c playwright.supabase.config.ts`.
