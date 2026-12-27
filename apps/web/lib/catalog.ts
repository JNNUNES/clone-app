// Catalogo geral de exercicios, com textos proprios. O primeiro musculo e o principal.
// Mudou aqui? Criar tambem uma migracao em supabase/migrations (o teste confere).

export const MUSCLES = ['Peito', 'Costas', 'Trapézio', 'Ombros', 'Bíceps', 'Tríceps', 'Antebraço', 'Abdômen', 'Lombar',
  'Glúteos', 'Quadríceps', 'Posterior de coxa', 'Adutores', 'Panturrilha', 'Cardio'] as const;
export type Muscle = (typeof MUSCLES)[number];
export const EQUIPMENT = ['Barra', 'Halteres', 'Máquina', 'Polia', 'Kettlebell', 'Elástico', 'Barra fixa', 'Peso do corpo', 'Aparelho de cardio'] as const;
export type Equipment = (typeof EQUIPMENT)[number];
export type Exercise = { id: string; name: string; muscles: Muscle[]; equipment: Equipment; instructions: string;
  /** Criado pela administracao; os demais sao do catalogo geral. */ own?: boolean; /** Fora das buscas; continua nos planos e no historico. */ archived?: boolean };

const ex = (id: string, name: string, equipment: Equipment, muscles: Muscle[], instructions: string): Exercise => ({ id, name, equipment, muscles, instructions });

export const CATALOG: Exercise[] = [
  // Peito
  ex('supino', 'Supino reto', 'Barra', ['Peito', 'Tríceps', 'Ombros'], 'Ombros apoiados no banco, desça a barra até o peito com controle e empurre.'),
  ex('supino-halteres', 'Supino reto com halteres', 'Halteres', ['Peito', 'Tríceps', 'Ombros'], 'Deitado no banco, desça os halteres ao lado do peito e empurre até quase estender os braços.'),
  ex('supino-inclinado', 'Supino inclinado com halteres', 'Halteres', ['Peito', 'Ombros', 'Tríceps'], 'Banco inclinado cerca de 30 graus. Desça até a linha do peito e empurre para cima.'),
  ex('supino-maquina', 'Supino na máquina', 'Máquina', ['Peito', 'Tríceps', 'Ombros'], 'Ajuste o banco para as pegadas ficarem na altura do peito. Empurre sem tirar as costas do encosto.'),
  ex('crucifixo', 'Crucifixo com halteres', 'Halteres', ['Peito', 'Ombros'], 'Cotovelos levemente dobrados, abra os braços até sentir o peito alongar e feche no mesmo arco.'),
  ex('peck-deck', 'Peck deck', 'Máquina', ['Peito'], 'Costas no encosto e cotovelos na altura do peito. Junte os braços à frente e volte devagar.'),
  ex('crossover', 'Crossover', 'Polia', ['Peito', 'Ombros'], 'Um passo à frente das polias, puxe as mãos para baixo e para o centro sem mudar o ângulo dos cotovelos.'),
  ex('flexao', 'Flexão de braços', 'Peso do corpo', ['Peito', 'Tríceps', 'Abdômen'], 'Corpo alinhado da cabeça aos pés. Desça o peito perto do chão e empurre. Apoie os joelhos se precisar.'),
  // Costas
  ex('remada', 'Remada curvada', 'Barra', ['Costas', 'Bíceps', 'Lombar'], 'Tronco inclinado e coluna neutra, puxe o peso em direção ao abdômen.'),
  ex('puxada', 'Puxada na frente', 'Polia', ['Costas', 'Bíceps'], 'Puxe a barra até a altura do queixo levando os cotovelos para baixo.'),
  ex('remada-baixa', 'Remada baixa na polia', 'Polia', ['Costas', 'Bíceps', 'Trapézio'], 'Sentado, tronco firme, puxe a pegada até a barriga e aproxime as escápulas.'),
  ex('remada-unilateral', 'Remada unilateral com halter', 'Halteres', ['Costas', 'Bíceps'], 'Apoie mão e joelho no banco. Puxe o halter em direção ao quadril sem girar o tronco.'),
  ex('remada-maquina', 'Remada na máquina', 'Máquina', ['Costas', 'Bíceps', 'Trapézio'], 'Peito apoiado, puxe as pegadas levando os cotovelos para trás e volte com controle.'),
  ex('barra-fixa', 'Barra fixa', 'Barra fixa', ['Costas', 'Bíceps'], 'Pendurado com os braços estendidos, suba até o queixo passar da barra e desça devagar.'),
  ex('pulldown', 'Pulldown com braços estendidos', 'Polia', ['Costas', 'Tríceps'], 'Em pé, braços quase estendidos, leve a barra da altura dos olhos até as coxas.'),
  ex('encolhimento', 'Encolhimento de ombros', 'Halteres', ['Trapézio'], 'Halteres ao lado do corpo, eleve os ombros em direção às orelhas, segure um instante e desça.'),
  // Ombros
  ex('desenvolvimento', 'Desenvolvimento de ombros', 'Halteres', ['Ombros', 'Tríceps'], 'Empurre os halteres acima da cabeça sem arquear a lombar.'),
  ex('desenvolvimento-maquina', 'Desenvolvimento na máquina', 'Máquina', ['Ombros', 'Tríceps'], 'Costas no encosto, empurre as pegadas para cima e volte até a altura das orelhas.'),
  ex('elevacao-lateral', 'Elevação lateral', 'Halteres', ['Ombros'], 'Cotovelos levemente dobrados, suba os braços pelos lados até a altura dos ombros.'),
  ex('elevacao-lateral-polia', 'Elevação lateral na polia', 'Polia', ['Ombros'], 'De lado para a polia baixa, suba o braço até a altura do ombro sem inclinar o tronco.'),
  ex('elevacao-frontal', 'Elevação frontal', 'Halteres', ['Ombros'], 'Suba os halteres à frente até a altura dos ombros e desça sem balançar.'),
  ex('crucifixo-inverso', 'Crucifixo inverso', 'Halteres', ['Ombros', 'Trapézio'], 'Tronco inclinado à frente, abra os braços para os lados apontando os cotovelos para fora.'),
  ex('face-pull', 'Face pull', 'Polia', ['Ombros', 'Trapézio'], 'Corda na altura do rosto. Puxe em direção à testa abrindo os cotovelos.'),
  // Biceps, triceps e antebraco
  ex('rosca', 'Rosca direta', 'Barra', ['Bíceps', 'Antebraço'], 'Cotovelos junto ao corpo, suba o peso sem balançar o tronco.'),
  ex('rosca-alternada', 'Rosca alternada', 'Halteres', ['Bíceps', 'Antebraço'], 'Um braço por vez, suba o halter girando a palma para cima.'),
  ex('rosca-martelo', 'Rosca martelo', 'Halteres', ['Bíceps', 'Antebraço'], 'Palmas voltadas uma para a outra durante todo o movimento, cotovelos parados.'),
  ex('rosca-scott', 'Rosca Scott na máquina', 'Máquina', ['Bíceps'], 'Braços apoiados no suporte, suba até contrair e desça sem soltar o peso.'),
  ex('triceps-corda', 'Tríceps na polia com corda', 'Polia', ['Tríceps'], 'Cotovelos junto ao corpo, empurre a corda para baixo e afaste as pontas no final.'),
  ex('triceps-frances', 'Tríceps francês', 'Halteres', ['Tríceps'], 'Halter acima da cabeça, desça atrás da nuca dobrando só os cotovelos e estenda.'),
  ex('triceps-testa', 'Tríceps testa', 'Barra', ['Tríceps'], 'Deitado, braços apontados para o teto, desça a barra perto da testa e estenda.'),
  ex('mergulho-banco', 'Mergulho no banco', 'Peso do corpo', ['Tríceps', 'Ombros', 'Peito'], 'Mãos na borda do banco, desça o quadril até os cotovelos dobrarem perto de 90 graus e suba.'),
  ex('rosca-punho', 'Rosca de punho', 'Halteres', ['Antebraço'], 'Antebraços apoiados nas coxas, dobre e estenda só os punhos.'),
  // Abdomen e lombar
  ex('prancha', 'Prancha', 'Peso do corpo', ['Abdômen', 'Lombar'], 'Apoie antebraços e pés e mantenha o corpo alinhado.'),
  ex('prancha-lateral', 'Prancha lateral', 'Peso do corpo', ['Abdômen', 'Glúteos'], 'De lado, apoie o antebraço e os pés e mantenha o quadril alto.'),
  ex('abdominal', 'Abdominal curto', 'Peso do corpo', ['Abdômen'], 'Deitado com os joelhos dobrados, tire os ombros do chão contraindo o abdômen.'),
  ex('elevacao-pernas', 'Elevação de pernas', 'Peso do corpo', ['Abdômen'], 'Deitado, suba as pernas até a vertical e desça sem tirar a lombar do chão.'),
  ex('abdominal-polia', 'Abdominal na polia', 'Polia', ['Abdômen'], 'De joelhos, segure a corda ao lado da cabeça e curve o tronco em direção ao quadril.'),
  ex('extensao-lombar', 'Extensão lombar no banco', 'Peso do corpo', ['Lombar', 'Glúteos', 'Posterior de coxa'], 'Quadril apoiado, desça o tronco e suba até alinhar com as pernas, sem passar da linha.'),
  // Pernas e gluteos
  ex('agachamento', 'Agachamento livre', 'Barra', ['Quadríceps', 'Glúteos', 'Lombar'], 'Pés afastados na largura dos ombros, desça com o tronco firme e suba empurrando o chão.'),
  ex('agachamento-goblet', 'Agachamento goblet', 'Kettlebell', ['Quadríceps', 'Glúteos', 'Abdômen'], 'Segure o peso junto ao peito, desça entre os joelhos e suba com o tronco ereto.'),
  ex('agachamento-corpo', 'Agachamento sem peso', 'Peso do corpo', ['Quadríceps', 'Glúteos'], 'Desça como se fosse sentar, joelhos na direção dos pés, e volte a ficar em pé.'),
  ex('leg-press', 'Leg press', 'Máquina', ['Quadríceps', 'Glúteos'], 'Desça a plataforma sem tirar o quadril do banco e empurre sem travar os joelhos.'),
  ex('cadeira-extensora', 'Cadeira extensora', 'Máquina', ['Quadríceps'], 'Joelho alinhado ao eixo da máquina. Estenda as pernas e desça com controle.'),
  ex('afundo', 'Afundo', 'Halteres', ['Quadríceps', 'Glúteos'], 'Dê um passo à frente, desça até os dois joelhos dobrarem e volte empurrando o pé da frente.'),
  ex('bulgaro', 'Agachamento búlgaro', 'Halteres', ['Quadríceps', 'Glúteos'], 'Pé de trás no banco, desça na vertical com o peso no pé da frente.'),
  ex('subida-banco', 'Subida no banco', 'Halteres', ['Quadríceps', 'Glúteos'], 'Suba no banco com o pé inteiro apoiado e desça devagar com a mesma perna.'),
  ex('terra', 'Levantamento terra', 'Barra', ['Posterior de coxa', 'Glúteos', 'Lombar', 'Costas'], 'Barra perto das canelas e coluna neutra. Empurre o chão e estenda quadril e joelhos juntos.'),
  ex('terra-romeno', 'Levantamento terra romeno', 'Barra', ['Posterior de coxa', 'Glúteos', 'Lombar'], 'Joelhos levemente dobrados, leve o quadril para trás mantendo a barra junto ao corpo.'),
  ex('mesa-flexora', 'Mesa flexora', 'Máquina', ['Posterior de coxa'], 'Deitado de bruços, puxe o rolo em direção aos glúteos e volte sem deixar o peso bater.'),
  ex('cadeira-flexora', 'Cadeira flexora', 'Máquina', ['Posterior de coxa'], 'Sentado com as coxas presas, dobre os joelhos puxando o rolo para baixo.'),
  ex('elevacao-pelvica', 'Elevação pélvica', 'Barra', ['Glúteos', 'Posterior de coxa'], 'Costas no banco e barra no quadril. Suba até alinhar tronco e coxas e contraia os glúteos.'),
  ex('ponte', 'Ponte de glúteos', 'Peso do corpo', ['Glúteos', 'Posterior de coxa'], 'Deitado com os pés no chão, eleve o quadril, segure um instante e desça.'),
  ex('gluteo-polia', 'Coice na polia', 'Polia', ['Glúteos'], 'Tornozelo preso à polia baixa, leve a perna para trás sem arquear a lombar.'),
  ex('swing', 'Swing com kettlebell', 'Kettlebell', ['Glúteos', 'Posterior de coxa', 'Lombar'], 'Leve o quadril para trás e estenda com força. O peso sobe pelo impulso, não pelos braços.'),
  ex('cadeira-abdutora', 'Cadeira abdutora', 'Máquina', ['Glúteos'], 'Sentado, afaste os joelhos contra o apoio e volte devagar.'),
  ex('caminhada-elastico', 'Passada lateral com elástico', 'Elástico', ['Glúteos'], 'Elástico acima dos joelhos, semiagachado, dê passos curtos para o lado.'),
  ex('cadeira-adutora', 'Cadeira adutora', 'Máquina', ['Adutores'], 'Sentado, aproxime os joelhos contra o apoio e volte com controle.'),
  ex('agachamento-sumo', 'Agachamento sumô', 'Halteres', ['Adutores', 'Glúteos', 'Quadríceps'], 'Pés bem afastados e pontas para fora. Desça segurando o halter entre as pernas.'),
  ex('panturrilha-pe', 'Panturrilha em pé', 'Máquina', ['Panturrilha'], 'Ponta dos pés no degrau, suba o máximo que puder e desça até alongar.'),
  ex('panturrilha-sentado', 'Panturrilha sentado', 'Máquina', ['Panturrilha'], 'Joelhos sob o apoio, eleve os calcanhares, segure um instante e desça.'),
  // Cardio
  ex('esteira', 'Esteira', 'Aparelho de cardio', ['Cardio', 'Panturrilha'], 'Comece caminhando e aumente o ritmo aos poucos. Use a trava de segurança.'),
  ex('bicicleta', 'Bicicleta ergométrica', 'Aparelho de cardio', ['Cardio', 'Quadríceps'], 'Ajuste o banco para o joelho ficar pouco dobrado no ponto mais baixo do pedal.'),
  ex('eliptico', 'Elíptico', 'Aparelho de cardio', ['Cardio'], 'Pés inteiros nos pedais, empurre e puxe as alças em ritmo constante.'),
  ex('remo', 'Remo ergométrico', 'Aparelho de cardio', ['Cardio', 'Costas', 'Quadríceps'], 'Empurre com as pernas, incline o tronco e puxe a alça. Volte na ordem inversa.'),
  // Ampliacao de 2026-12: um passo por linha
  ex('supino-declinado', 'Supino declinado com barra', 'Barra', ['Peito', 'Tríceps', 'Ombros'],
    'Deite no banco declinado, prenda os pés e segure a barra com as mãos um pouco além da largura dos ombros.\nDesça a barra devagar até a parte de baixo do peito.\nEmpurre até estender os braços, com as costas apoiadas no banco.\nAtenção: peça ajuda a alguém para tirar e devolver a barra ao suporte.'),
  ex('remada-cavalinho', 'Remada cavalinho', 'Máquina', ['Costas', 'Bíceps', 'Trapézio'],
    'Suba na plataforma, dobre um pouco os joelhos e incline o tronco com a coluna reta.\nPuxe a pegada em direção à barriga, levando os cotovelos para trás.\nAproxime as escápulas por um instante e desça até estender os braços.\nAtenção: se a lombar arredondar, diminua a carga.'),
  ex('hack-maquina', 'Agachamento hack na máquina', 'Máquina', ['Quadríceps', 'Glúteos', 'Posterior de coxa'],
    'Encoste as costas e os ombros nos apoios e ponha os pés na plataforma, na largura dos ombros.\nSolte a trava e desça até onde conseguir manter o quadril apoiado.\nEmpurre com o pé inteiro até quase estender os joelhos.\nAtenção: os joelhos seguem a direção da ponta dos pés, sem cair para dentro.'),
  ex('rosca-concentrada', 'Rosca concentrada', 'Halteres', ['Bíceps', 'Antebraço'],
    'Sentado, afaste as pernas e apoie o braço na parte de dentro da coxa, com o halter perto do chão.\nDobre o cotovelo e leve o halter em direção ao ombro.\nDesça devagar até quase estender o braço. Faça um lado e depois o outro.\nAtenção: só o antebraço se move; não use o tronco para dar impulso.'),
  ex('abdominal-bicicleta', 'Abdominal bicicleta', 'Peso do corpo', ['Abdômen'],
    'Deitado, tire os ombros do chão, encoste as mãos de leve na cabeça e levante os pés.\nLeve um cotovelo em direção ao joelho oposto enquanto estica a outra perna.\nTroque de lado em ritmo constante, sem prender a respiração.\nAtenção: não puxe o pescoço com as mãos.'),
];

/** Meta sugerida ao adicionar: tempo para cardio e pranchas, repeticoes para o resto. */
export const defaultTarget = (e: Exercise) =>
  e.equipment === 'Aparelho de cardio' ? { sets: 1, reps: '15 min', restSeconds: 0 }
  : e.name.startsWith('Prancha') ? { sets: 3, reps: '30 s', restSeconds: 60 }
  : { sets: 3, reps: '10', restSeconds: 90 };
