-- Telas do aluno: favoritos, medidas (uma por dia), altura e meta, catalogo de exercicios.
create table exercise_favorites (
  user_id uuid not null references profiles(id) on delete cascade,
  exercise_id uuid not null references exercises(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, exercise_id)
);
create index on exercise_favorites (exercise_id);
alter table exercise_favorites enable row level security;
-- o exists passa pela politica de exercises: so favorita o que pode ver
create policy favorite_self on exercise_favorites for all using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from exercises e where e.id = exercise_id));
revoke all on exercise_favorites from anon;
grant select, insert, update, delete on exercise_favorites to authenticated;

alter table student_profiles
  add column height_mm int check (height_mm between 1000 and 2500),
  add column weight_goal_grams int check (weight_goal_grams between 20000 and 400000);

alter table measurements
  add constraint measurements_one_per_day unique (student_id, measured_on),
  add constraint measurements_girths_object check (jsonb_typeof(girths_mm) = 'object' and length(girths_mm::text) < 1000);

-- Catalogo geral (gerado de apps/web/lib/catalog.ts): atualiza os que existem pelo nome e inclui os demais
create unique index exercises_general_name on exercises (name) where org_id is null;
insert into exercises (name, equipment, muscles, instructions) values
 ('Supino reto', 'Barra', array['Peito','Tríceps','Ombros'], 'Ombros apoiados no banco, desça a barra até o peito com controle e empurre.'),
 ('Supino reto com halteres', 'Halteres', array['Peito','Tríceps','Ombros'], 'Deitado no banco, desça os halteres ao lado do peito e empurre até quase estender os braços.'),
 ('Supino inclinado com halteres', 'Halteres', array['Peito','Ombros','Tríceps'], 'Banco inclinado cerca de 30 graus. Desça até a linha do peito e empurre para cima.'),
 ('Supino na máquina', 'Máquina', array['Peito','Tríceps','Ombros'], 'Ajuste o banco para as pegadas ficarem na altura do peito. Empurre sem tirar as costas do encosto.'),
 ('Crucifixo com halteres', 'Halteres', array['Peito','Ombros'], 'Cotovelos levemente dobrados, abra os braços até sentir o peito alongar e feche no mesmo arco.'),
 ('Peck deck', 'Máquina', array['Peito'], 'Costas no encosto e cotovelos na altura do peito. Junte os braços à frente e volte devagar.'),
 ('Crossover', 'Polia', array['Peito','Ombros'], 'Um passo à frente das polias, puxe as mãos para baixo e para o centro sem mudar o ângulo dos cotovelos.'),
 ('Flexão de braços', 'Peso do corpo', array['Peito','Tríceps','Abdômen'], 'Corpo alinhado da cabeça aos pés. Desça o peito perto do chão e empurre. Apoie os joelhos se precisar.'),
 ('Remada curvada', 'Barra', array['Costas','Bíceps','Lombar'], 'Tronco inclinado e coluna neutra, puxe o peso em direção ao abdômen.'),
 ('Puxada na frente', 'Polia', array['Costas','Bíceps'], 'Puxe a barra até a altura do queixo levando os cotovelos para baixo.'),
 ('Remada baixa na polia', 'Polia', array['Costas','Bíceps','Trapézio'], 'Sentado, tronco firme, puxe a pegada até a barriga e aproxime as escápulas.'),
 ('Remada unilateral com halter', 'Halteres', array['Costas','Bíceps'], 'Apoie mão e joelho no banco. Puxe o halter em direção ao quadril sem girar o tronco.'),
 ('Remada na máquina', 'Máquina', array['Costas','Bíceps','Trapézio'], 'Peito apoiado, puxe as pegadas levando os cotovelos para trás e volte com controle.'),
 ('Barra fixa', 'Barra fixa', array['Costas','Bíceps'], 'Pendurado com os braços estendidos, suba até o queixo passar da barra e desça devagar.'),
 ('Pulldown com braços estendidos', 'Polia', array['Costas','Tríceps'], 'Em pé, braços quase estendidos, leve a barra da altura dos olhos até as coxas.'),
 ('Encolhimento de ombros', 'Halteres', array['Trapézio'], 'Halteres ao lado do corpo, eleve os ombros em direção às orelhas, segure um instante e desça.'),
 ('Desenvolvimento de ombros', 'Halteres', array['Ombros','Tríceps'], 'Empurre os halteres acima da cabeça sem arquear a lombar.'),
 ('Desenvolvimento na máquina', 'Máquina', array['Ombros','Tríceps'], 'Costas no encosto, empurre as pegadas para cima e volte até a altura das orelhas.'),
 ('Elevação lateral', 'Halteres', array['Ombros'], 'Cotovelos levemente dobrados, suba os braços pelos lados até a altura dos ombros.'),
 ('Elevação lateral na polia', 'Polia', array['Ombros'], 'De lado para a polia baixa, suba o braço até a altura do ombro sem inclinar o tronco.'),
 ('Elevação frontal', 'Halteres', array['Ombros'], 'Suba os halteres à frente até a altura dos ombros e desça sem balançar.'),
 ('Crucifixo inverso', 'Halteres', array['Ombros','Trapézio'], 'Tronco inclinado à frente, abra os braços para os lados apontando os cotovelos para fora.'),
 ('Face pull', 'Polia', array['Ombros','Trapézio'], 'Corda na altura do rosto. Puxe em direção à testa abrindo os cotovelos.'),
 ('Rosca direta', 'Barra', array['Bíceps','Antebraço'], 'Cotovelos junto ao corpo, suba o peso sem balançar o tronco.'),
 ('Rosca alternada', 'Halteres', array['Bíceps','Antebraço'], 'Um braço por vez, suba o halter girando a palma para cima.'),
 ('Rosca martelo', 'Halteres', array['Bíceps','Antebraço'], 'Palmas voltadas uma para a outra durante todo o movimento, cotovelos parados.'),
 ('Rosca Scott na máquina', 'Máquina', array['Bíceps'], 'Braços apoiados no suporte, suba até contrair e desça sem soltar o peso.'),
 ('Tríceps na polia com corda', 'Polia', array['Tríceps'], 'Cotovelos junto ao corpo, empurre a corda para baixo e afaste as pontas no final.'),
 ('Tríceps francês', 'Halteres', array['Tríceps'], 'Halter acima da cabeça, desça atrás da nuca dobrando só os cotovelos e estenda.'),
 ('Tríceps testa', 'Barra', array['Tríceps'], 'Deitado, braços apontados para o teto, desça a barra perto da testa e estenda.'),
 ('Mergulho no banco', 'Peso do corpo', array['Tríceps','Ombros','Peito'], 'Mãos na borda do banco, desça o quadril até os cotovelos dobrarem perto de 90 graus e suba.'),
 ('Rosca de punho', 'Halteres', array['Antebraço'], 'Antebraços apoiados nas coxas, dobre e estenda só os punhos.'),
 ('Prancha', 'Peso do corpo', array['Abdômen','Lombar'], 'Apoie antebraços e pés e mantenha o corpo alinhado.'),
 ('Prancha lateral', 'Peso do corpo', array['Abdômen','Glúteos'], 'De lado, apoie o antebraço e os pés e mantenha o quadril alto.'),
 ('Abdominal curto', 'Peso do corpo', array['Abdômen'], 'Deitado com os joelhos dobrados, tire os ombros do chão contraindo o abdômen.'),
 ('Elevação de pernas', 'Peso do corpo', array['Abdômen'], 'Deitado, suba as pernas até a vertical e desça sem tirar a lombar do chão.'),
 ('Abdominal na polia', 'Polia', array['Abdômen'], 'De joelhos, segure a corda ao lado da cabeça e curve o tronco em direção ao quadril.'),
 ('Extensão lombar no banco', 'Peso do corpo', array['Lombar','Glúteos','Posterior de coxa'], 'Quadril apoiado, desça o tronco e suba até alinhar com as pernas, sem passar da linha.'),
 ('Agachamento livre', 'Barra', array['Quadríceps','Glúteos','Lombar'], 'Pés afastados na largura dos ombros, desça com o tronco firme e suba empurrando o chão.'),
 ('Agachamento goblet', 'Kettlebell', array['Quadríceps','Glúteos','Abdômen'], 'Segure o peso junto ao peito, desça entre os joelhos e suba com o tronco ereto.'),
 ('Agachamento sem peso', 'Peso do corpo', array['Quadríceps','Glúteos'], 'Desça como se fosse sentar, joelhos na direção dos pés, e volte a ficar em pé.'),
 ('Leg press', 'Máquina', array['Quadríceps','Glúteos'], 'Desça a plataforma sem tirar o quadril do banco e empurre sem travar os joelhos.'),
 ('Cadeira extensora', 'Máquina', array['Quadríceps'], 'Joelho alinhado ao eixo da máquina. Estenda as pernas e desça com controle.'),
 ('Afundo', 'Halteres', array['Quadríceps','Glúteos'], 'Dê um passo à frente, desça até os dois joelhos dobrarem e volte empurrando o pé da frente.'),
 ('Agachamento búlgaro', 'Halteres', array['Quadríceps','Glúteos'], 'Pé de trás no banco, desça na vertical com o peso no pé da frente.'),
 ('Subida no banco', 'Halteres', array['Quadríceps','Glúteos'], 'Suba no banco com o pé inteiro apoiado e desça devagar com a mesma perna.'),
 ('Levantamento terra', 'Barra', array['Posterior de coxa','Glúteos','Lombar','Costas'], 'Barra perto das canelas e coluna neutra. Empurre o chão e estenda quadril e joelhos juntos.'),
 ('Levantamento terra romeno', 'Barra', array['Posterior de coxa','Glúteos','Lombar'], 'Joelhos levemente dobrados, leve o quadril para trás mantendo a barra junto ao corpo.'),
 ('Mesa flexora', 'Máquina', array['Posterior de coxa'], 'Deitado de bruços, puxe o rolo em direção aos glúteos e volte sem deixar o peso bater.'),
 ('Cadeira flexora', 'Máquina', array['Posterior de coxa'], 'Sentado com as coxas presas, dobre os joelhos puxando o rolo para baixo.'),
 ('Elevação pélvica', 'Barra', array['Glúteos','Posterior de coxa'], 'Costas no banco e barra no quadril. Suba até alinhar tronco e coxas e contraia os glúteos.'),
 ('Ponte de glúteos', 'Peso do corpo', array['Glúteos','Posterior de coxa'], 'Deitado com os pés no chão, eleve o quadril, segure um instante e desça.'),
 ('Coice na polia', 'Polia', array['Glúteos'], 'Tornozelo preso à polia baixa, leve a perna para trás sem arquear a lombar.'),
 ('Swing com kettlebell', 'Kettlebell', array['Glúteos','Posterior de coxa','Lombar'], 'Leve o quadril para trás e estenda com força. O peso sobe pelo impulso, não pelos braços.'),
 ('Cadeira abdutora', 'Máquina', array['Glúteos'], 'Sentado, afaste os joelhos contra o apoio e volte devagar.'),
 ('Passada lateral com elástico', 'Elástico', array['Glúteos'], 'Elástico acima dos joelhos, semiagachado, dê passos curtos para o lado.'),
 ('Cadeira adutora', 'Máquina', array['Adutores'], 'Sentado, aproxime os joelhos contra o apoio e volte com controle.'),
 ('Agachamento sumô', 'Halteres', array['Adutores','Glúteos','Quadríceps'], 'Pés bem afastados e pontas para fora. Desça segurando o halter entre as pernas.'),
 ('Panturrilha em pé', 'Máquina', array['Panturrilha'], 'Ponta dos pés no degrau, suba o máximo que puder e desça até alongar.'),
 ('Panturrilha sentado', 'Máquina', array['Panturrilha'], 'Joelhos sob o apoio, eleve os calcanhares, segure um instante e desça.'),
 ('Esteira', 'Aparelho de cardio', array['Cardio','Panturrilha'], 'Comece caminhando e aumente o ritmo aos poucos. Use a trava de segurança.'),
 ('Bicicleta ergométrica', 'Aparelho de cardio', array['Cardio','Quadríceps'], 'Ajuste o banco para o joelho ficar pouco dobrado no ponto mais baixo do pedal.'),
 ('Elíptico', 'Aparelho de cardio', array['Cardio'], 'Pés inteiros nos pedais, empurre e puxe as alças em ritmo constante.'),
 ('Remo ergométrico', 'Aparelho de cardio', array['Cardio','Costas','Quadríceps'], 'Empurre com as pernas, incline o tronco e puxe a alça. Volte na ordem inversa.')
on conflict (name) where org_id is null
  do update set equipment = excluded.equipment, muscles = excluded.muscles, instructions = excluded.instructions;
