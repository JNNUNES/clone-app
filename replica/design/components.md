# Componentes

Ícones: Lucide (ISC). Fonte: Inter (OFL). Sem imagens, ícones ou textos do Gym WP. Cores só por token.

Regras gerais: foco visível de 2px em `accent`; alvos de toque de 48px (`touch`) na execução do treino; cor nunca é o único aviso (usar texto ou ícone); respeitar "reduzir movimento". Quebras: celular até 767px; a partir de 1024px o painel usa barra lateral.

| componente | variantes | estados | telas |
| --- | --- | --- | --- |
| Botão | primário, secundário, fantasma, perigo | normal, hover, pressionado, foco, desativado, carregando (mantém o rótulo) | todas |
| Campo | texto, número, senha, área | vazio, preenchido, foco, erro com mensagem, desativado | S01, S02, S10, S14 |
| Seletor | menu, segmentado | fechado, aberto, selecionado, erro | S02, S14 |
| Busca | com filtros | vazia, carregando, sem resultado | S06, S12, S18 |
| Cartão de exercício | treino, biblioteca | pendente, atual, feito, pulado | S03, S04, S06 |
| Linha de série | executar, editar | pendente, feita, pulada, salvando, offline | S04, S14 |
| Cronômetro de descanso | barra fixa | contando, pausado, terminado (som e texto) | S04 |
| Demonstração | imagem, vídeo | carregando, sem mídia | S04, S06 |
| Lista e tabela | cartões no celular, tabela no computador | vazia, carregando, erro | S12, S17, S19 |
| Selo de situação | neutro, sucesso, alerta, perigo | | S11, S12, S19 |
| Indicador | número com rótulo | carregando, sem dados | S05, S11, S16 |
| Gráfico | linha, barras | vazio, carregando; com tabela alternativa | S09, S10 |
| Calendário | mês | dia com treino, hoje, selecionado | S09 |
| Aviso | informativo, erro, offline | visível, dispensado | todas |
| Janela de confirmação | comum, destrutiva | aberta, enviando; Esc fecha e o foco volta | S12, S14, S20 |
| Navegação | barra inferior (aluno), lateral (painel) | item atual | todas |

Este é o desenho dos componentes. Eles serão programados no começo da fase 1; `preview.html` mostra a aparência.
