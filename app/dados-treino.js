// Exercícios. r: faixa de repetições (ou segundos, se u='s'). p: salto de carga em kg. t: trocas possíveis.
// u: 'kg' carga total na máquina/barra · 'hal' kg em cada halter · 'corpo' peso do corpo · 's' segundos
export const EX = {
  agacho:   { n:'Agachamento livre', r:[6,10], p:5, u:'kg', d:'Pés na largura do ombro, joelho acompanha a ponta do pé. Desça até a coxa ficar paralela e suba empurrando o chão.', t:['hack','leg'] },
  hack:     { n:'Agachamento no hack', r:[8,12], p:5, u:'kg', d:'Costas coladas no encosto. Desça devagar, sem tirar o calcanhar da plataforma.', t:['agacho','leg'] },
  leg:      { n:'Leg press', r:[8,12], p:10, u:'kg', d:'Desça até onde a lombar continua colada no banco. Não trave o joelho em cima.', t:['hack','bulgaro'] },
  bulgaro:  { n:'Agachamento búlgaro', r:[8,12], p:2, u:'hal', d:'Pé de trás no banco, tronco levemente à frente. Faça as duas pernas antes de seguir.', t:['leg','hack'] },
  stiff:    { n:'Stiff com halteres', r:[8,12], p:2, u:'hal', d:'Joelho semiflexionado e quadril para trás. Pare quando sentir a posterior esticar, com a coluna reta.', t:['flexora','pelvica'] },
  flexora:  { n:'Mesa flexora', r:[10,15], p:5, u:'kg', d:'Quadril colado no banco. Suba forte, segure 1 segundo e desça em 3.', t:['stiff','pelvica'] },
  pelvica:  { n:'Elevação pélvica', r:[8,12], p:5, u:'kg', d:'Escápulas no banco, queixo para baixo. Suba até alinhar ombro, quadril e joelho e segure 1 segundo.', t:['flexora','stiff'] },
  panturr:  { n:'Panturrilha em pé', r:[10,15], p:5, u:'kg', d:'Desça o calcanhar até esticar bem, pausa embaixo, suba o máximo. Protege sua canela na corrida.', t:['panturrleg'] },
  panturrleg:{ n:'Panturrilha no leg press', r:[12,15], p:10, u:'kg', d:'Só a ponta do pé na plataforma. Amplitude completa, sem quicar.', t:['panturr'] },
  supreto:  { n:'Supino reto', r:[6,10], p:2.5, u:'kg', d:'Escápulas para trás e para baixo. Barra toca a linha do mamilo, cotovelo a uns 45 graus do corpo.', t:['supmaq','suphalt'] },
  suphalt:  { n:'Supino reto com halteres', r:[8,12], p:2, u:'hal', d:'Desça até o halter ficar na altura do peito e suba sem bater um no outro.', t:['supreto','supmaq'] },
  supinc:   { n:'Supino inclinado com halteres', r:[8,12], p:2, u:'hal', d:'Banco a 30 graus. Desça em 2 segundos, peito aberto. É o principal para a parte de cima do peitoral.', t:['supincmaq','supmaq'] },
  supincmaq:{ n:'Supino inclinado na máquina', r:[8,12], p:5, u:'kg', d:'Ajuste o banco para a pegada ficar na parte alta do peito. Escápulas presas no encosto.', t:['supinc','supmaq'] },
  supmaq:   { n:'Supino na máquina', r:[8,12], p:5, u:'kg', d:'Pegada na linha do meio do peito. Não deixe os pesos encostarem entre as repetições.', t:['supreto','flexao'] },
  flexao:   { n:'Flexão de braço', r:[10,20], p:0, u:'corpo', d:'Corpo em linha reta, peito perto do chão. Ficou fácil: pés no banco.', t:['supmaq','supinc'] },
  cross:    { n:'Crucifixo na polia', r:[12,15], p:2.5, u:'kg', d:'Um passo à frente, cotovelo levemente dobrado. Junte as mãos na frente do peito e segure 1 segundo.', t:['voador','flexao'] },
  voador:   { n:'Voador (peck deck)', r:[12,15], p:5, u:'kg', d:'Peito aberto, cotovelo na altura do ombro. Volte devagar.', t:['cross','flexao'] },
  rempeito: { n:'Remada com peito apoiado', r:[8,12], p:2, u:'hal', d:'Deite de bruços no banco inclinado. Puxe o halter na direção do quadril e aperte as costas.', t:['serrote','rembaixa'] },
  serrote:  { n:'Remada unilateral (serrote)', r:[8,12], p:2, u:'hal', d:'Mão e joelho no banco, coluna reta. Puxe com o cotovelo, não com a mão. Faça os dois lados.', t:['rempeito','rembaixa'] },
  rembaixa: { n:'Remada baixa', r:[8,12], p:5, u:'kg', d:'Tronco parado. Puxe até o umbigo, junte as escápulas e volte esticando as costas.', t:['rempeito','serrote'] },
  puxada:   { n:'Puxada na frente', r:[8,12], p:5, u:'kg', d:'Incline pouco para trás, barra até a clavícula. Comece descendo o ombro, depois dobre o braço.', t:['barra','puxneutra'] },
  puxneutra:{ n:'Puxada com triângulo', r:[8,12], p:5, u:'kg', d:'Pegada fechada e neutra. Cotovelos apontam para baixo, sem balançar o tronco.', t:['puxada','barra'] },
  barra:    { n:'Barra fixa (ou graviton)', r:[5,10], p:0, u:'corpo', d:'Desça até esticar o braço. Se não chegar a 5 repetições, use o graviton.', t:['puxada','puxneutra'] },
  desenv:   { n:'Desenvolvimento com halteres', r:[8,12], p:2, u:'hal', d:'Sentado, lombar apoiada. Halteres descem até a altura da orelha.', t:['desenvmaq','lateral'] },
  desenvmaq:{ n:'Desenvolvimento na máquina', r:[8,12], p:5, u:'kg', d:'Pegada na altura do ombro. Suba sem travar o cotovelo com força.', t:['desenv','lateral'] },
  lateral:  { n:'Elevação lateral', r:[12,15], p:1, u:'hal', d:'Suba até a linha do ombro, com o cotovelo guiando. Se precisar de impulso, diminua o peso.', t:['latpolia'] },
  latpolia: { n:'Elevação lateral na polia', r:[12,15], p:2.5, u:'kg', d:'Polia embaixo, cabo passando por trás do corpo. Um braço de cada vez.', t:['lateral'] },
  face:     { n:'Face pull', r:[12,15], p:2.5, u:'kg', d:'Corda na altura do rosto. Puxe abrindo as mãos, como se mostrasse os bíceps. Melhora a postura.', t:['crucinv'] },
  crucinv:  { n:'Crucifixo inverso', r:[12,15], p:1, u:'hal', d:'Tronco inclinado, braços quase esticados. Abra até a linha do ombro.', t:['face'] },
  roscapol: { n:'Rosca direta na polia', r:[10,15], p:2.5, u:'kg', d:'Cotovelo parado ao lado do corpo. Desça até esticar.', t:['roscahal'] },
  roscahal: { n:'Rosca com halteres', r:[10,12], p:1, u:'hal', d:'Gire a palma para cima enquanto sobe. Sem balanço.', t:['roscapol'] },
  tricorda: { n:'Tríceps na corda', r:[10,15], p:2.5, u:'kg', d:'Cotovelo colado no corpo. No fim, abra a corda e segure 1 segundo.', t:['trifran'] },
  trifran:  { n:'Tríceps francês com halter', r:[10,12], p:2, u:'kg', d:'Um halter atrás da cabeça, cotovelos apontando para cima. Desça devagar.', t:['tricorda'] },
  prancha:  { n:'Prancha', r:[30,60], p:0, u:'s', d:'Glúteo e abdômen contraídos, quadril alinhado. Passou de 60 segundos: ponha uma anilha nas costas.', t:['deadbug','abpolia'] },
  deadbug:  { n:'Dead bug', r:[10,12], p:0, u:'corpo', d:'De costas, lombar colada no chão. Estenda braço e perna opostos sem perder o contato. Conte por lado.', t:['prancha','abpolia'] },
  abpolia:  { n:'Abdominal na polia', r:[10,15], p:2.5, u:'kg', d:'Ajoelhado, enrole a coluna levando o cotovelo à coxa. O quadril não se mexe.', t:['elevperna','prancha'] },
  elevperna:{ n:'Elevação de pernas', r:[8,15], p:0, u:'corpo', d:'Na paralela ou no banco. Suba enrolando o quadril, sem embalo.', t:['abpolia','deadbug'] },
};
// Cada trinca junta três exercícios que não disputam o mesmo músculo e ficam perto um do outro na academia.
export const TREINOS = {
  A: { n:'Treino A', foco:'Perna, peito e costas', dia:'Segunda', min:43, tri:[
    { n:'Força', desc:120, onde:'Agachamento com halteres e banco ao lado', ex:['agacho','rempeito','lateral'] },
    { n:'Peito e posterior', desc:90, onde:'Só halteres e um banco', ex:['supinc','stiff','prancha'] },
    { n:'Polia', desc:60, onde:'Uma polia só', ex:['puxada','tricorda','abpolia'] } ] },
  B: { n:'Treino B', foco:'Peito, costas e ombro', dia:'Quarta', min:43, tri:[
    { n:'Força', desc:120, onde:'Supino, remada e panturrilha', ex:['supreto','rembaixa','panturr'] },
    { n:'Coxa e ombro', desc:90, onde:'Leg press com halteres por perto', ex:['leg','desenv','elevperna'] },
    { n:'Polia', desc:60, onde:'Crossover', ex:['cross','face','roscapol'] } ] },
  C: { n:'Treino C', foco:'Costas, peito e glúteo', dia:'Sexta', min:42, tri:[
    { n:'Força', desc:120, onde:'Puxada e supino inclinado', ex:['puxneutra','supincmaq','deadbug'] },
    { n:'Glúteo e costas', desc:90, onde:'Um banco, barra e halteres', ex:['pelvica','serrote','lateral'] },
    { n:'Braço e posterior', desc:60, onde:'Mesa flexora com halteres ao lado', ex:['flexora','roscahal','trifran'] } ] },
  D: { n:'Treino extra', foco:'Superiores, opcional', dia:'Quinta, se sobrar energia', min:26, extra:true, tri:[
    { n:'Peito, costas e ombro', desc:90, onde:'Máquinas', ex:['supmaq','puxada','lateral'] },
    { n:'Braço e abdômen', desc:60, onde:'Uma polia só', ex:['roscapol','tricorda','abpolia'] } ] },
};
export const AQUECER = 'Aquecimento de 4 a 5 minutos: 2 minutos de bicicleta ou esteira e uma volta leve da primeira trinca, com metade da carga.';

// Ritmos em segundos por km, a partir dos tempos atuais de 5 km e 10 km.
export const RITMOS = {
  leve:  { n:'Leve', f:[420,470], d:'Dá para conversar em frases inteiras. Mais lento que seu 10 km atual, de propósito.' },
  ritmo: { n:'Ritmo', f:[355,375], d:'Forte e controlado. Você fala só palavras soltas.' },
  prova: { n:'Prova', f:[360,375], d:'O ritmo que você quer sustentar nos 10 km.' },
  forte: { n:'Forte', f:[325,340], d:'Perto do seu ritmo de 5 km. Termine cada tiro sabendo que faria mais um.' },
};
// v: voltas por trinca · rir: repetições que sobram ao parar · q: terça · l: quinta · g: longo
const Q = (n, km, r, ...p) => ({ n, km, r, p });
export const SEMANAS = [
  { v:2, rir:3, nota:'Adaptação. Duas voltas por trinca para acertar carga e fila de aparelhos.', q:Q('8 tiros de 1 min',5,'forte','10 min leve','8 × 1 min forte, com 1min30 de trote','5 min leve'), l:{km:4.5}, g:{km:8} },
  { v:3, rir:3, nota:'Três voltas. Carga ainda confortável.', q:Q('6 × 400 m',6,'forte','10 min leve','6 × 400 m forte, com 1min30 de trote','8 min leve'), l:{km:5}, g:{km:9} },
  { v:3, rir:2, nota:'Comece a subir carga quando bater o topo da faixa.', q:Q('3 × 6 min',6,'ritmo','10 min leve','3 × 6 min no ritmo, com 2 min de trote','8 min leve'), l:{km:5}, g:{km:10} },
  { v:3, rir:2, nota:'Semana mais cheia do primeiro bloco.', q:Q('5 × 800 m',7.5,'forte','10 min leve','5 × 800 m forte, com 2 min de trote','8 min leve'), l:{km:5}, g:{km:11} },
  { v:2, rir:3, nota:'Descarga. Menos volume para o corpo absorver o treino. Não pule.', q:Q('Leve com acelerações',5,'leve','4 km leve','6 acelerações de 20 s, voltando andando','Solte até fechar 5 km'), l:{km:4}, g:{km:8} },
  { v:3, rir:2, nota:'Volta da descarga. Carga igual ou acima da semana 4.', q:Q('2 × 10 min',6,'ritmo','10 min leve','2 × 10 min no ritmo, com 3 min de trote','8 min leve'), l:{km:6}, g:{km:12} },
  { v:3, rir:2, nota:'Maior semana de corrida. Durma mais.', q:Q('5 × 1 km',8.5,'forte','10 min leve','5 × 1 km forte, com 2 min de trote','8 min leve'), l:{km:6}, g:{km:12, x:'Últimos 3 km no ritmo de prova'} },
  { v:3, rir:1, nota:'Pico na musculação. Última semana para buscar carga.', q:Q('25 min contínuos',6.5,'ritmo','10 min leve','25 min no ritmo, sem parar','8 min leve'), l:{km:6}, g:{km:13} },
  { v:3, rir:2, nota:'Começa a reduzir a corrida. Mantenha a carga, sem inventar.', q:Q('3 × 1,5 km',8,'prova','10 min leve','3 × 1,5 km no ritmo de prova, com 3 min de trote','8 min leve'), l:{km:5}, g:{km:9} },
  { v:2, rir:4, nota:'Semana da prova. Só A e B, leves. Na sexta, descanso.', q:Q('4 × 400 m soltos',4.5,'prova','10 min leve','4 × 400 m no ritmo de prova, com 1min30 de trote','8 min leve'), l:{km:3, x:'Com 4 acelerações de 15 s no fim'}, g:{km:10, prova:true} },
];
export const MANUTENCAO = { v:3, rir:2, nota:'Prova feita. Ritmo de manutenção até você marcar a próxima.', q:Q('3 × 6 min',6,'ritmo','10 min leve','3 × 6 min no ritmo, com 2 min de trote','8 min leve'), l:{km:5}, g:{km:9} };

export const PLANOS = {
  ideal:    { n:'Ideal', sub:'O que eu recomendo', def:'Cerca de 350 kcal abaixo do gasto, na média da semana', perda:[.25,.55], txt:'Mais arroz e batata nos dias de treino e no longão, menos no descanso. A proteína é a mesma todo dia. O déficit fica abaixo de 500 kcal, faixa em que ainda dá para ganhar músculo.' },
  apertada: { n:'Apertada', sub:'Seca mais rápido', def:'Cerca de 650 kcal abaixo do gasto', perda:[.45,.85], txt:'Use por no máximo 4 semanas seguidas e volte para a Ideal pelo menos 2 semanas antes da prova. Nesse déficit a meta é manter músculo, não ganhar. Se a corrida ou a carga caírem por uma semana, saia dela.' },
  mediana:  { n:'Mediana', sub:'Mais solta', def:'Cerca de 200 kcal abaixo do gasto', perda:[.05,.35], txt:'Boa para festas, viagem ou semanas puxadas no trabalho. A gordura cai devagar, com mais folga para comer e treinar forte.' },
};
export const SUPLEMENTOS = [
  { id:'creatina', n:'Creatina', q:'3 a 5 g, todo dia', v:'Mantenha', d:'É o suplemento com melhor evidência para força e massa magra. O horário não importa; o que conta é não falhar. Pode subir 1 kg na balança, de água no músculo.' },
  { id:'multi', n:'Multivitamínico', q:'1 ao dia', v:'Opcional', d:'Não atrapalha. Com as refeições daqui, dificilmente faz falta.' },
  { id:'shot', n:'Shot da manhã', q:'Sempre cedo', v:'Atenção à cafeína', d:'O guaraná em pó tem de 2% a 15% de cafeína, conforme o produto. Veja a dose no rótulo, some com o café e fique abaixo de 400 mg por dia. Uva, gengibre e maca não têm prova boa de que queimem gordura.' },
  { id:'arginina', n:'Arginina', q:'Pode cortar', v:'Pouco efeito', d:'Os estudos com pessoas treinadas não mostram ganho de força. Quando o pote acabar, use o dinheiro em whey ou comida.' },
];
export const BASE = [
  { t:'Séries combinadas rendem o mesmo em menos tempo', d:'Meta-análise de 2025: sem diferença detectável em massa e força contra séries tradicionais, com sessão mais curta. A maior parte dos estudos é com pares de exercícios; em trincas a evidência é menor. O cansaço é maior, por isso a trinca pesada tem 2 minutos de descanso.', u:'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12011898/' },
  { t:'Correr não anula o ganho de massa', d:'Meta-análise de 2022: treinar força e aeróbico juntos não prejudicou hipertrofia nem força máxima. Força e corrida ficam em dias alternados aqui.', u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC9474354' },
  { t:'Déficit acima de 500 kcal trava o ganho de massa', d:'Meta-regressão de 2022. É a razão de a dieta Ideal ficar perto de 350 kcal. O corte de 500 é uma estimativa, não um limite exato.', u:'https://pubmed.ncbi.nlm.nih.gov/34623696/' },
  { t:'Mais proteína protege o músculo no déficit', d:'Revisão de 2025 com 29 estudos: quanto mais proteína, melhor a massa magra se mantém. Aqui são cerca de 2 g por quilo de peso.', u:'https://openrepository.aut.ac.nz/handle/10292/18694' },
  { t:'O metabolismo acelera pouco', d:'Musculação aumentou o gasto em repouso em cerca de 96 kcal por dia, na média. Ajuda, mas quem seca a gordura é o conjunto de treino, corrida e prato.', u:'https://research.bond.edu.au/en/publications/the-effect-of-exercise-interventions-on-resting-metabolic-rate-a-/' },
  { t:'Abdominal não queima pochete', d:'Meta-análise com 1.158 pessoas: treinar um músculo não reduz a gordura em cima dele. Barriga, flancos e peito secam junto com o resto.', u:'https://doi.org/10.5114/HM.2022.110373' },
  { t:'Força pesada melhora a corrida', d:'Revisão de 2024 com 652 corredores: treino com carga alta melhorou a economia de corrida.', u:'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11052887/' },
  { t:'Valores dos alimentos', d:'Tabela TACO, 4ª edição, NEPA/Unicamp. Whey, goma, tilápia, macarrão cozido e pasta de amendoim usam valores médios de rótulo.', u:'https://www.nescon.medicina.ufmg.br/biblioteca/imagem/1549.pdf' },
];
