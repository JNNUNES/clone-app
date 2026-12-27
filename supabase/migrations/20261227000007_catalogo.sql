-- Catalogo geral ampliado (gerado de apps/web/lib/catalog.ts por scripts/catalogo-sql.mjs)
insert into exercises (name, equipment, muscles, instructions) values
 ('Supino declinado com barra', 'Barra', array['Peito','Tríceps','Ombros'], 'Deite no banco declinado, prenda os pés e segure a barra com as mãos um pouco além da largura dos ombros.
Desça a barra devagar até a parte de baixo do peito.
Empurre até estender os braços, com as costas apoiadas no banco.
Atenção: peça ajuda a alguém para tirar e devolver a barra ao suporte.'),
 ('Remada cavalinho', 'Máquina', array['Costas','Bíceps','Trapézio'], 'Suba na plataforma, dobre um pouco os joelhos e incline o tronco com a coluna reta.
Puxe a pegada em direção à barriga, levando os cotovelos para trás.
Aproxime as escápulas por um instante e desça até estender os braços.
Atenção: se a lombar arredondar, diminua a carga.'),
 ('Agachamento hack na máquina', 'Máquina', array['Quadríceps','Glúteos','Posterior de coxa'], 'Encoste as costas e os ombros nos apoios e ponha os pés na plataforma, na largura dos ombros.
Solte a trava e desça até onde conseguir manter o quadril apoiado.
Empurre com o pé inteiro até quase estender os joelhos.
Atenção: os joelhos seguem a direção da ponta dos pés, sem cair para dentro.'),
 ('Rosca concentrada', 'Halteres', array['Bíceps','Antebraço'], 'Sentado, afaste as pernas e apoie o braço na parte de dentro da coxa, com o halter perto do chão.
Dobre o cotovelo e leve o halter em direção ao ombro.
Desça devagar até quase estender o braço. Faça um lado e depois o outro.
Atenção: só o antebraço se move; não use o tronco para dar impulso.'),
 ('Abdominal bicicleta', 'Peso do corpo', array['Abdômen'], 'Deitado, tire os ombros do chão, encoste as mãos de leve na cabeça e levante os pés.
Leve um cotovelo em direção ao joelho oposto enquanto estica a outra perna.
Troque de lado em ritmo constante, sem prender a respiração.
Atenção: não puxe o pescoço com as mãos.')
on conflict (name) where org_id is null
  do update set equipment = excluded.equipment, muscles = excluded.muscles, instructions = excluded.instructions;
