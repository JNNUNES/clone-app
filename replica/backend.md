# Backend (Supabase)

Migrações em `supabase/migrations/`. Sem variáveis de ambiente o app roda em demonstração. **Nenhuma chave secreta é usada pelo app.**

## Ligar a um projeto real (feito pelo dono do projeto)

1. Criar um projeto em https://supabase.com (região São Paulo, se disponível).
2. Na raiz do repositório: `npx --prefix apps/web supabase login`, depois `... supabase link` e `... supabase db push`.
   Sem terminal: colar as migrações, em ordem e dentro de uma transação, no SQL Editor, registrando cada versão em `supabase_migrations.schema_migrations` para o `db push` continuar funcionando depois.
3. Copiar `apps/web/.env.example` para `apps/web/.env.local` e preencher a URL do projeto e a chave **publishable**. Nunca a secret/service_role. Na Vercel: importar o repositório com Root Directory `apps/web` e criar as mesmas duas variáveis; cada envio para `main` publica de novo.
4. No painel, Authentication > URL Configuration: definir a Site URL e liberar `<site>/**` em Redirect URLs.
5. Manter a confirmação de e-mail **ligada** (o convite depende de o e-mail ser do aluno). Senha mínima de 8 caracteres.

O envio de e-mail padrão do Supabase só atende e-mails da equipe do projeto (cerca de 2 por hora); configurar SMTP próprio antes de convidar alunos de verdade.

### E-mails

- Confirmar conta: assunto "Confirme o seu e-mail no IF-APP", corpo em `supabase/templates/confirmar-conta.html` (Authentication > Emails > Confirm sign up).
- SMTP próprio com uma conta do Gmail (`smtp.gmail.com`, porta 465, senha de app guardada só no painel): ligado e testado pelo dono em 30/12/2026 com um e-mail fora da equipe, até a troca da senha. Erro 535 em Logs > Auth: endereço ou senha de app errados. Os modelos só podem ser editados depois de ligar o SMTP. Limites: envio diário do Gmail e o limite por hora em Authentication > Rate Limits. Trocar por serviço com domínio próprio quando crescer.
- Recuperar senha: assunto "Criar uma nova senha no IF-APP", corpo em `supabase/templates/recuperar-senha.html` (colar em Authentication > Emails > Reset password). Sem isso o modelo padrão, em inglês, também funciona: a tela aceita os dois formatos de link.
- O link usa `{{ .RedirectTo }}`; por isso `<site>/**` precisa estar em Redirect URLs.
- Mensagens de erro do login em português: `apps/web/lib/auth-errors.ts`.

## Verificação de segurança

- [x] Row level security em todas as tabelas; testado com outro aluno, outro personal e visitante
- [x] Nenhum segredo no código ou no navegador (`.env*` ignorado pelo git)
- [x] Convite: token guardado só como hash, vale 7 dias, uso único, exige o e-mail convidado
- [x] Validação no banco (restrições e funções)
- [x] Projeto hospedado: 18 tabelas, visitante sem acesso a nenhuma, cadastro do personal concluído (27/12/2026)
- [x] Confirmação de e-mail ligada no projeto hospedado e usada no cadastro do personal
- [x] Convite, plano e treino em modo avião testados pelo dono no projeto hospedado, com celular real (27/12/2026; aluno criado pelo painel, sem e-mail)
- [x] Revisão completa em 27/12/2026: `e2e-supabase/seguranca.spec.ts` tenta ler, mudar, apagar e gravar em nome dos outros, tabela por tabela, como aluno, personal, administração, conta sem empresa e visitante
- [x] Permissões mínimas por tabela e limites de tamanho (`20261228000008_seguranca.sql`); tabela nova precisa de grant explícito
- [x] Cabeçalhos de segurança do site (`apps/web/next.config.mjs`): vídeo ou serviço de outro endereço precisa entrar na lista
- [x] No painel: senha mínima 8 e Redirect URLs só com o endereço do site (imagens do dono, 27/12/2026)
- [x] No painel: Secure password change ligado; app testado pelo dono com as regras novas (27/12/2026)
- [ ] Verificação em duas etapas nas contas Supabase, Vercel e GitHub
- [ ] Limites de tentativas (conferir no painel)
- [x] Recuperação de senha (`/senha`): resposta igual para e-mail sem conta, link de uso único gasto só ao salvar, outros aparelhos saem
- [x] SMTP no projeto hospedado
- [x] Modelo de recuperar senha em português no projeto hospedado
- [x] Modelo de confirmar conta em português no projeto hospedado (informado pelo dono, 30/12/2026; falta ver o e-mail chegar)
- [ ] Login com Google/Apple
- [x] Exportar dados, retirar consentimento e excluir conta (`/conta`, `20261230000009_conta.sql`); excluir exige a senha digitada nos últimos 10 minutos, conferida no banco
- [ ] Envio do convite por e-mail
- [ ] Termos e política de privacidade

Se o projeto já recebeu as migrações antes, rodar `supabase db push` de novo aplica só as novas (`20261226000002_aluno.sql`: favoritos, medidas, altura e meta, catálogo; `20261226000003_rotinas.sql`: rotinas do aluno; `20261226000004_troca_imediato.sql`: troca de exercício e treino imediato; `20261226000005_offline.sql`: envio do treino feito sem internet; `20261227000006_administracao.sql`: área de administração). Aplicar antes de publicar a versão do app que as usa.

## Limites conhecidos

- O aluno fica com uma cópia dos próprios dados no navegador (armazenamento local, sem criptografia própria) para treinar sem internet. Sair apaga a cópia. Se a sessão vencer com treino por enviar, a cópia fica guardada até o próximo login dele. Citar isso na política de privacidade.
- `script-src` ainda aceita script na própria página ('unsafe-inline'), porque as páginas são estáticas; o envio de dados para outros sites é bloqueado.
- As anotações privadas do personal não entram no arquivo que o aluno baixa: confirmar na revisão jurídica (LGPD). Cópias de segurança do Supabase e e-mails já enviados não são apagados na hora ao excluir a conta: citar na política de privacidade.
- Qualquer conta nova pode abrir uma empresa própria (isolada das outras). Rever quando houver cobrança.
- Sem internet funcionam: abrir as telas, iniciar, anotar, trocar, encerrar e comentar treinos. Rotinas, medidas e favoritos pedem conexão.
- Precisa de HTTPS (o service worker não roda em HTTP, exceto localhost).
- A tela carrega tudo o que o usuário pode ver de uma vez (até 200 treinos e 500 medidas); paginar antes de crescer.
- Um papel e uma organização por conta na interface.
