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

## Situação

- 5 prontos, aguardando aprovação: supino declinado com barra, remada cavalinho, agachamento hack na máquina, rosca concentrada, abdominal bicicleta.
- Depois: os demais, e desenhos também nos 64 atuais quando houver um igual.
