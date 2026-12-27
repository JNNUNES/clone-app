# Catálogo ampliado

Pedido do usuário em 2026-12-27: de 200 a 300 exercícios, mantendo os 64 atuais, com textos próprios em português. **Aprovação dos 5 primeiros antes do resto.**

## Fontes conferidas

| fonte | licença | uso comercial | como usamos |
| --- | --- | --- | --- |
| [everkinetic/data](https://github.com/everkinetic/data) (446bb9a) | CC BY-SA 4.0, `LICENSE.md` do repositório | sim, com crédito; desenho alterado fica sob a mesma licença | desenhos `dist/svg`, sem alteração |
| [yuhonas/free-exercise-db](https://github.com/yuhonas/free-exercise-db) | The Unlicense (dados) | sim | só consulta de músculos e equipamentos |

- As fotos do Free Exercise DB foram tiradas da internet sem licença (o projeto de origem, wrkout, avisa): não usar. A origem dos textos em inglês não é explicada: não traduzir nem copiar.
- Não usar: wger, openGym, Gym visual.
- Everkinetic não identifica o autor de cada desenho; o crédito é ao projeto e ao criador, Greg Priday. Não usar `src/images-png-unknown`.

## Onde fica

- `apps/web/lib/catalog.ts`: nome, músculos, equipamento e instruções (um passo por linha; a última pode ser `Atenção: …`).
- `apps/web/lib/media.ts`: desenho, dado de origem e `video` (vídeo próprio) de cada exercício; autor e licença por fonte. A tela `/creditos` sai daqui.
- `apps/web/public/exercicios/`: desenhos `<código>-1.svg` e `-2.svg`, com a licença.
- Depois de mudar o catálogo: `node scripts/catalogo-sql.mjs ../../supabase/migrations/20261227000007_catalogo.sql` (enquanto essa migração não estiver no banco hospedado; depois, arquivo novo) e atualizar o total em `replica/tests/rls.sql`.

## Regras no app

- Os 64 primeiros (`isBasic`) vêm antes no treino imediato e na janela de adicionar; iniciante não recebe os de `isAdvanced`; alongamento só é trocado por alongamento.
- `needsGear`: exercícios "Peso do corpo" que pedem bola, paralelas, caixa ou roda não entram nos treinos de casa.
- O personal adiciona exercícios por uma janela com busca (`ExercisePicker` sem `current`).

## Vídeos próprios

Pôr o arquivo em `apps/web/public/videos/` (ou usar um endereço https próprio) e preencher `video` na linha do exercício em `lib/media.ts`. O vídeo aparece antes do desenho, na tela do exercício e em "Como fazer" no treino. Só vídeos do usuário ou com licença registrada.

## Situação

- 5 modelos aprovados pelo usuário em 2026-12-27; catálogo completo no mesmo dia: 283 exercícios (64 antigos + 219), 176 com desenho.
- Sem desenho de propósito: 0275 (panturrilha com pessoa nas costas) e 0103 (extensão lombar além da linha do corpo, contra o nosso texto). Desenhos quase iguais também ficaram fora.
- Os textos ainda não foram revisados por um profissional de educação física.
