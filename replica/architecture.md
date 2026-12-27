# Arquitetura (nome provisório: clone-app)

Base: `recon.md` e `features.csv`. Data: 2026-12-26. Nada de aplicativo foi programado ainda.

## Tecnologia

| camada | escolha | motivo |
| --- | --- | --- |
| web | Next.js (App Router) + TypeScript + Tailwind | uma base para aluno, personal e administração |
| banco | Postgres no Supabase | regras de acesso por linha no próprio banco |
| login | Supabase Auth (e-mail, Google, Apple) | pronto e integrado ao banco |
| arquivos | Supabase Storage | mídia dos exercícios |
| celular | Expo (React Native), fase 2 | Android e iPhone com um código |
| offline | SQLite no aparelho + fila de envio, fase 2 | treinar sem sinal |
| computador | web instalável (PWA); app nativo só se necessário | evita uma terceira base |
| pagamentos | Stripe Checkout + Portal, fase 3 | não lidamos com cartão |
| e-mail | Resend | convites e avisos |
| tarefas | Vercel Cron | alertas e limpeza |
| hospedagem | Vercel | simples e barata no começo |

Estrutura: `apps/web`, `apps/mobile` (fase 2), `packages/shared` (tipos e validações).

## Banco

`supabase/migrations/`: 17 tabelas, todas com row level security. Testes em `replica/tests/rls.sql` e `apps/web/e2e-supabase`.

- Aluno: os próprios dados e os planos publicados para ele.
- Personal: apenas alunos com vínculo ativo.
- Administração: usuários, vínculos, catálogo e assinatura, sempre por funções do banco (`set_trainer`, `set_admin`, `remove_trainer`, `invite_trainer`). **Não vê dados de saúde nem treinos.**
- Convites: funções no banco. Webhooks do Stripe e exclusão de conta: pelo servidor (fase futura).
- As rotas `/api/orgs`, `/api/invites*` e `/api/plans/:id/publish` da tabela abaixo viraram funções do banco (`create_org`, `create_invite`, `accept_invite`, `save_plan`).

## API

Leituras e gravações simples vão direto ao Supabase, protegidas pelas regras. Estas passam pelo servidor:

| método e rota | faz | quem | entrada | saída | fluxo |
| --- | --- | --- | --- | --- | --- |
| POST /api/orgs | cria organização e o primeiro admin | usuário logado | nome | organização | F06 |
| POST /api/invites | convida personal ou aluno | admin, personal | e-mail, papel | convite | F01 |
| POST /api/invites/accept | cria papel e vínculo | convidado | token | vínculo | F01 |
| POST /api/plans/:id/publish | valida e publica | personal | id | plano | F02 |
| POST /api/sync | envia sessões e séries (idempotente) | aluno | lote | confirmados | F03 |
| GET /api/account/export | exporta os dados | o próprio | | arquivo | |
| DELETE /api/account | exclui conta e dados | o próprio | confirmação | | |
| POST /api/billing/checkout | abre o pagamento | admin | plano | URL | F06 |
| POST /api/webhooks/stripe | atualiza assinatura | Stripe, assinatura verificada | evento | 200 | F06 |

Tarefas diárias: avisar o personal sobre aluno parado ou plano vencendo; apagar convites vencidos.

## Pontos delicados

- **Fuso:** horários em UTC (`timestamptz`), exibidos no fuso do usuário.
- **Sincronização:** ids gerados no aparelho; reenvio não duplica. Conflito na mesma série: vale o último envio.
- **Plano editado:** o histórico guarda o exercício, não o item do plano, então não se perde.
- **LGPD:** consentimento separado para dados de saúde, exportação e exclusão.
- **Excluir conta:** remove os dados do usuário em cascata; planos criados ficam sem autor.
- **E-mail:** configurar SPF, DKIM e DMARC.

## Ordem de construção

1. **Fatia vertical (web):** S01, S12, S14, S03, S04, S05, S13. Login, convite, plano, execução e acompanhamento.
2. **Celular:** Expo, offline e sincronização; depois progresso, medidas e biblioteca.
3. **Administração e cobranças:** S16 a S19.
4. **Extras:** PWA no computador, recuperação muscular, relógio e apps de saúde.

## Decisões a confirmar

1. Quem paga: assumido que o personal ou a academia assina a plataforma. A cobrança do aluno pelo personal fica de fora.
2. Administração sem acesso a dados de saúde.
3. Idade mínima e alunos menores de idade (exigiria consentimento do responsável).
