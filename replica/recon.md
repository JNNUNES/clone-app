# Mapa de reconhecimento: produto próprio inspirado no Gym WP

Escopo: área completa de personal e administração + treinos para alunos
Plataformas: web, Android, iPhone e computador
Data: 2026-12-26

## Premissas (confirmar)

- Aluno: celular (Android/iPhone) e web. Personal e administração: as quatro plataformas.
- O Gym WP, pelas fontes abaixo, é um app para quem treina. **Não encontrei nelas área de personal nem de administração**: essa parte é desenho novo, não vem do original.
- Nome, marca, textos, telas, vídeos e planos de treino serão próprios.

## Fontes

| # | fonte | URL | notas |
| --- | --- | --- | --- |
| 1 | site e perguntas frequentes | https://gymwp.app/ | recursos principais |
| 2 | App Store (BR) | https://apps.apple.com/br/app/id1524374229 | recursos, preços, avaliações |
| 3 | Google Play (BR) | https://play.google.com/store/apps/details?id=com.lealApps.pedro.gymWorkoutPlan&hl=pt_BR | recursos, avaliações |
| 4 | termos e privacidade | https://gymwp.app/termos-privacidade-en.html | atualizados em 11/11/2026 |

**Termos:** proíbem copiar o app ou o conteúdo, engenharia reversa e acesso automatizado (item 4.1). Este mapa usa só páginas públicas. Não usar conta no app para este trabalho.

As telas abaixo são **propostas** a partir das descrições públicas; nenhuma foi observada dentro do app.

## Ciclo principal

O personal monta o treino, o aluno executa e registra, o personal acompanha e ajusta.

## Telas

| ID | tela | quem | finalidade | estados |
| --- | --- | --- | --- | --- |
| S01 | Entrar / criar conta / aceitar convite | todos | acesso | erro, convite expirado |
| S02 | Questionário inicial | aluno | objetivo, nível, frequência, local, restrições | incompleto |
| S03 | Treino de hoje | aluno | próximo treino | sem treino, preenchido, offline |
| S04 | Execução do treino | aluno | séries, carga, descanso, pular, trocar | em andamento, pausado, offline |
| S05 | Resumo do treino | aluno | volume, recordes, comentário | |
| S06 | Biblioteca de exercícios | aluno, personal | buscar e ver execução | vazio, sem resultado |
| S07 | Meus treinos / montar treino | aluno | rotina própria ou do personal | vazio |
| S08 | Recuperação muscular | aluno | músculos prontos ou cansados | sem dados |
| S09 | Progresso | aluno | gráficos, histórico, calendário | vazio |
| S10 | Peso, medidas, IMC, gordura | aluno | avaliação corporal | vazio |
| S11 | Painel do personal | personal | alunos, adesão, alertas | sem alunos |
| S12 | Alunos | personal | lista, convite, situação | vazio |
| S13 | Ficha do aluno | personal | histórico, medidas, anotações | |
| S14 | Editor de plano | personal | dias, exercícios, séries, modelos | rascunho, publicado |
| S15 | Modelos de treino | personal | reutilizar planos | vazio |
| S16 | Painel administrativo | admin | indicadores | |
| S17 | Personais e permissões | admin | usuários e papéis | |
| S18 | Catálogo de exercícios | admin | cadastro e mídia | |
| S19 | Planos e cobranças | admin | assinaturas, pagamentos | atrasado, cancelado |
| S20 | Conta e privacidade | todos | dados, exportar, excluir | |

## Fluxos

```
F01 Personal convida aluno:        S12 -> S01 -> S02 -> S13
F02 Personal monta e publica:      S13 -> S14 -> S06 -> publicar
F03 Aluno treina:                  S03 -> S04 -> S05
    casos: sem internet, aparelho ocupado, app fechado no meio
F04 Personal acompanha e ajusta:   S11 -> S13 -> S14
F05 Aluno vê a evolução:           S09 -> S10
F06 Admin gerencia:                S16 -> S17 / S18 / S19
```

## Componentes

Botão, campo, seletor, busca, lista, cartão de exercício, linha de série, cronômetro de descanso, player de demonstração, gráfico, calendário, tabela, aviso, janela de confirmação, menu.

## Modelo de dados inferido (suposições)

```
Organizacao  nome, plano
Usuario      nome, email, papel (admin | personal | aluno)
Vinculo      personal, aluno, situacao
Exercicio    nome, musculos, equipamento, instrucoes, midia
Plano        aluno ou modelo, objetivo, vigencia, situacao
DiaTreino    plano, ordem, nome
Item         dia, exercicio, series, repeticoes, carga, descanso
Sessao       aluno, dia, inicio, fim, comentario
Serie        sessao, exercicio, repeticoes, carga, feita
Medida       aluno, data, peso, circunferencias, gordura
Assinatura   quem paga, plano, situacao
```

## Fora do escopo

- Conteúdo do Gym WP: vídeos, ilustrações, textos, planos prontos, marca.
- Base de usuários e avaliações deles.

## Cuidados

- Dados de saúde são sensíveis pela LGPD: consentimento, acesso restrito, exportação e exclusão.
- Biblioteca de exercícios precisa de mídia própria ou licenciada.

## Tamanho

20 telas, 6 fluxos, 11 entidades. Partes difíceis: uso offline com sincronização, permissões entre admin/personal/aluno, mídia dos exercícios, quatro plataformas.
**Tamanho: XL, fazer em fases.**

1. Personal cria o plano, aluno executa e registra (web responsiva).
2. Android e iPhone, com uso offline.
3. Administração e cobranças.
4. Versão instalável de computador, recuperação muscular, relógio e apps de saúde.
