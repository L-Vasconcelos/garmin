// Exercícios. r: faixa de repetições (ou segundos, se u='s'). p: salto de carga em kg.
// m: músculo principal · s: músculos que ajudam · q: equipamento · c: 1 se move várias articulações · x: articulações que sofrem mais
// u: 'kg' carga total na máquina/barra · 'hal' kg em cada halter · 'corpo' peso do corpo · 's' segundos
// uni: feito um lado por vez ('perna', 'braço' ou 'lado'), então a série dura quase o dobro · alt: alterna os lados na mesma série, sem tempo extra
// aq: aquecimento, não conta como série da semana · dica: linha curta para exercício sem carga
export const EX = {
  agacho:   { n:'Agachamento livre', r:[6,10], p:5, u:'kg', d:'Pés na largura do ombro, joelho acompanha a ponta do pé. Desça até a coxa ficar paralela e suba empurrando o chão.', m:'quad', s:['glut'], q:'barra', c:1, x:['joelho','lombar'] },
  hack:     { n:'Agachamento no hack', r:[8,12], p:5, u:'kg', d:'Costas coladas no encosto. Desça devagar, sem tirar o calcanhar da plataforma.', m:'quad', s:['glut'], q:'maq', c:1, x:['joelho'] },
  leg:      { n:'Leg press', r:[8,12], p:10, u:'kg', d:'Desça até onde a lombar continua colada no banco. Não trave o joelho em cima.', m:'quad', s:['glut'], q:'maq', c:1, x:['joelho'] },
  bulgaro:  { n:'Agachamento búlgaro', r:[8,12], p:2, u:'hal', d:'Pé de trás no banco, tronco levemente à frente. Faça as duas pernas antes de seguir.', m:'quad', s:['glut'], q:'hal', c:1, x:['joelho'], uni:'perna' },
  stiff:    { n:'Stiff com halteres', r:[8,12], p:2, u:'hal', d:'Joelho semiflexionado e quadril para trás. Pare quando sentir a posterior esticar, com a coluna reta.', m:'post', s:['glut'], q:'hal', c:1, x:['lombar'] },
  flexora:  { n:'Mesa flexora', r:[10,15], p:5, u:'kg', d:'Quadril colado no banco. Suba forte, segure 1 segundo e desça em 3.', m:'post', s:[], q:'maq', c:0, x:[] },
  pelvica:  { n:'Elevação pélvica', r:[8,12], p:5, u:'kg', d:'Escápulas no banco, queixo para baixo. Suba até alinhar ombro, quadril e joelho e segure 1 segundo.', m:'glut', s:['post'], q:'barra', c:1, x:[] },
  panturr:  { n:'Panturrilha em pé', r:[10,15], p:5, u:'kg', d:'Desça o calcanhar até esticar bem, pausa embaixo, suba o máximo. Protege sua canela na corrida.', m:'pant', s:[], q:'maq', c:0, x:[] },
  panturrleg:{ n:'Panturrilha no leg press', r:[12,15], p:10, u:'kg', d:'Só a ponta do pé na plataforma. Amplitude completa, sem quicar.', m:'pant', s:[], q:'maq', c:0, x:[] },
  supreto:  { n:'Supino reto', r:[6,10], p:2.5, u:'kg', d:'Escápulas para trás e para baixo. Barra toca a linha do mamilo, cotovelo a uns 45 graus do corpo.', m:'peito', s:['tri','ombro'], q:'barra', c:1, x:['ombro','punho'] },
  suphalt:  { n:'Supino reto com halteres', r:[8,12], p:2, u:'hal', d:'Desça até o halter ficar na altura do peito e suba sem bater um no outro.', m:'peito', s:['tri','ombro'], q:'hal', c:1, x:[] },
  supinc:   { n:'Supino inclinado com halteres', r:[8,12], p:2, u:'hal', d:'Banco a 30 graus. Desça em 2 segundos, peito aberto. É o principal para a parte de cima do peitoral.', m:'peito', s:['ombro','tri'], q:'hal', c:1, x:[] },
  supincmaq:{ n:'Supino inclinado na máquina', r:[8,12], p:5, u:'kg', d:'Ajuste o banco para a pegada ficar na parte alta do peito. Escápulas presas no encosto.', m:'peito', s:['ombro','tri'], q:'maq', c:1, x:[] },
  supmaq:   { n:'Supino na máquina', r:[8,12], p:5, u:'kg', d:'Pegada na linha do meio do peito. Não deixe os pesos encostarem entre as repetições.', m:'peito', s:['tri','ombro'], q:'maq', c:1, x:[] },
  flexao:   { n:'Flexão de braço', r:[10,20], p:0, u:'corpo', d:'Corpo em linha reta, peito perto do chão. Ficou fácil: pés no banco.', m:'peito', s:['tri','ombro'], q:'corpo', c:1, x:['punho'] },
  cross:    { n:'Crucifixo na polia', r:[12,15], p:2.5, u:'kg', d:'Um passo à frente, cotovelo levemente dobrado. Junte as mãos na frente do peito e segure 1 segundo.', m:'peito', s:[], q:'polia', c:0, x:[] },
  voador:   { n:'Voador (peck deck)', r:[12,15], p:5, u:'kg', d:'Peito aberto, cotovelo na altura do ombro. Volte devagar.', m:'peito', s:[], q:'maq', c:0, x:['ombro'] },
  rempeito: { n:'Remada com peito apoiado', r:[8,12], p:2, u:'hal', d:'Deite de bruços no banco inclinado. Puxe o halter na direção do quadril e aperte as costas.', m:'costas', s:['bic','ombrot'], q:'hal', c:1, x:[] },
  serrote:  { n:'Remada unilateral (serrote)', r:[8,12], p:2, u:'hal', d:'Mão e joelho no banco, coluna reta. Puxe com o cotovelo, não com a mão. Faça os dois lados.', m:'costas', s:['bic'], q:'hal', c:1, x:[], uni:'braço' },
  rembaixa: { n:'Remada baixa', r:[8,12], p:5, u:'kg', d:'Tronco parado. Puxe até o umbigo, junte as escápulas e volte esticando as costas.', m:'costas', s:['bic'], q:'polia', c:1, x:['lombar'] },
  puxada:   { n:'Puxada na frente', r:[8,12], p:5, u:'kg', d:'Incline pouco para trás, barra até a clavícula. Comece descendo o ombro, depois dobre o braço.', m:'costas', s:['bic'], q:'polia', c:1, x:[] },
  puxneutra:{ n:'Puxada com triângulo', r:[8,12], p:5, u:'kg', d:'Pegada fechada e neutra. Cotovelos apontam para baixo, sem balançar o tronco.', m:'costas', s:['bic'], q:'polia', c:1, x:[] },
  barra:    { n:'Barra fixa (ou graviton)', r:[5,10], p:0, u:'corpo', d:'Desça até esticar o braço. Se não chegar a 5 repetições, use o graviton.', m:'costas', s:['bic'], q:'corpo', c:1, x:['ombro'] },
  desenv:   { n:'Desenvolvimento com halteres', r:[8,12], p:2, u:'hal', d:'Sentado, lombar apoiada. Halteres descem até a altura da orelha.', m:'ombro', s:['tri'], q:'hal', c:1, x:['ombro'] },
  desenvmaq:{ n:'Desenvolvimento na máquina', r:[8,12], p:5, u:'kg', d:'Pegada na altura do ombro. Suba sem travar o cotovelo com força.', m:'ombro', s:['tri'], q:'maq', c:1, x:['ombro'] },
  lateral:  { n:'Elevação lateral', r:[12,15], p:1, u:'hal', d:'Suba até a linha do ombro, com o cotovelo guiando. Se precisar de impulso, diminua o peso.', m:'ombro', s:[], q:'hal', c:0, x:[] },
  latpolia: { n:'Elevação lateral na polia', r:[12,15], p:2.5, u:'kg', d:'Polia embaixo, cabo passando por trás do corpo. Um braço de cada vez.', m:'ombro', s:[], q:'polia', c:0, x:[], uni:'braço' },
  face:     { n:'Face pull', r:[12,15], p:2.5, u:'kg', d:'Corda na altura do rosto. Puxe abrindo as mãos, como se mostrasse os bíceps. Melhora a postura.', m:'ombrot', s:[], q:'polia', c:0, x:[] },
  crucinv:  { n:'Crucifixo inverso', r:[12,15], p:1, u:'hal', d:'Tronco inclinado, braços quase esticados. Abra até a linha do ombro.', m:'ombrot', s:[], q:'hal', c:0, x:[] },
  roscapol: { n:'Rosca direta na polia', r:[10,15], p:2.5, u:'kg', d:'Cotovelo parado ao lado do corpo. Desça até esticar.', m:'bic', s:[], q:'polia', c:0, x:[] },
  roscahal: { n:'Rosca com halteres', r:[10,12], p:1, u:'hal', d:'Gire a palma para cima enquanto sobe. Sem balanço.', m:'bic', s:[], q:'hal', c:0, x:[] },
  tricorda: { n:'Tríceps na corda', r:[10,15], p:2.5, u:'kg', d:'Cotovelo colado no corpo. No fim, abra a corda e segure 1 segundo.', m:'tri', s:[], q:'polia', c:0, x:[] },
  trifran:  { n:'Tríceps francês com halter', r:[10,12], p:2, u:'kg', d:'Um halter atrás da cabeça, cotovelos apontando para cima. Desça devagar.', m:'tri', s:[], q:'hal', c:0, x:['ombro'] },
  prancha:  { n:'Prancha', r:[30,60], p:0, u:'s', d:'Glúteo e abdômen contraídos, quadril alinhado. Passou de 60 segundos: ponha uma anilha nas costas.', m:'abd', s:[], q:'corpo', c:0, x:[] },
  deadbug:  { n:'Dead bug', r:[10,12], p:0, u:'corpo', d:'De costas, lombar colada no chão. Estenda braço e perna opostos sem perder o contato. Conte por lado.', m:'abd', s:[], q:'corpo', c:0, x:[], uni:'lado', alt:1 },
  abpolia:  { n:'Abdominal na polia', r:[10,15], p:2.5, u:'kg', d:'Ajoelhado, enrole a coluna levando o cotovelo à coxa. O quadril não se mexe.', m:'abd', s:[], q:'polia', c:0, x:[] },
  elevperna:{ n:'Elevação de pernas', r:[8,15], p:0, u:'corpo', d:'Na paralela ou no banco. Suba enrolando o quadril, sem embalo.', m:'abd', s:[], q:'corpo', c:0, x:['lombar'] },
  caixa: { n:'Agachamento na caixa', r:[10,15], p:2, u:'hal', d:'Banco atrás de você, na altura do joelho ou um pouco acima. Sente devagar, sem despencar, e levante. Use só a amplitude sem dor.', m:'quad', s:['glut'], q:'hal', c:1, x:[] },
  goblet: { n:'Agachamento goblet', r:[10,15], p:2, u:'kg', d:'Um halter junto ao peito. Desça entre as pernas, tronco alto, calcanhar no chão.', m:'quad', s:['glut'], q:'hal', c:1, x:['joelho'] },
  afundo: { n:'Afundo com halteres', r:[10,12], p:2, u:'hal', d:'Passo longo para trás, joelho da frente parado em cima do pé. Faça as duas pernas antes de seguir.', m:'quad', s:['glut'], q:'hal', c:1, x:['joelho'], uni:'perna' },
  extensora: { n:'Cadeira extensora', r:[12,15], p:5, u:'kg', d:'Encosto ajustado para o joelho ficar na linha do eixo da máquina. Suba, segure 1 segundo, desça em 3.', m:'quad', s:[], q:'maq', c:0, x:['joelho'] },
  isoquad: { n:'Cadeira na parede', r:[30,60], p:0, u:'s', d:'Costas na parede, joelho perto de 90 graus ou menos, se incomodar. Segure sem apoiar a mão na coxa.', m:'quad', s:[], q:'corpo', c:0, x:[] },
  agmochila: { n:'Agachamento com mochila', r:[12,20], p:0, u:'corpo', d:'Mochila pesada junto ao peito. Desça em 3 segundos e suba forte.', m:'quad', s:['glut'], q:'corpo', c:1, x:['joelho'] },
  ponte: { n:'Ponte de glúteo com uma perna', r:[10,15], p:0, u:'corpo', d:'De costas, um pé no chão e a outra perna esticada. Suba o quadril e segure 1 segundo. Conte por lado.', m:'glut', s:['post'], q:'corpo', c:0, x:[], uni:'perna' },
  desliza: { n:'Flexora deslizando no chão', r:[8,12], p:0, u:'corpo', d:'De costas, calcanhares sobre um pano. Quadril alto, deslize os pés para longe devagar e puxe de volta.', m:'post', s:['glut'], q:'corpo', c:0, x:[] },
  panturruni: { n:'Panturrilha em um pé só', r:[12,20], p:0, u:'corpo', d:'Na ponta de um degrau. Desça até esticar, pausa, suba o máximo. Conte por lado.', m:'pant', s:[], q:'corpo', c:0, x:[], uni:'perna' },
  flexpes: { n:'Flexão com os pés no banco', r:[8,15], p:0, u:'corpo', d:'Pés no banco, corpo em linha reta. Exige mais da parte de cima do peito.', m:'peito', s:['tri','ombro'], q:'corpo', c:1, x:['punho','ombro'] },
  reminv: { n:'Remada invertida', r:[8,12], p:0, u:'corpo', d:'Barra baixa, fita ou mesa firme. Corpo reto, puxe o peito até ela. Mais deitado, mais difícil.', m:'costas', s:['bic','ombrot'], q:'corpo', c:1, x:[] },
  pike: { n:'Flexão pike', r:[6,12], p:0, u:'corpo', d:'Quadril alto, corpo em V. Desça a cabeça entre as mãos e empurre.', m:'ombro', s:['tri'], q:'corpo', c:1, x:['ombro','punho'] },
  latgarrafa: { n:'Elevação lateral com garrafas', r:[15,20], p:0, u:'corpo', d:'Duas garrafas cheias. Suba até a linha do ombro e desça em 3 segundos.', m:'ombro', s:[], q:'corpo', c:0, x:[] },
  ychao: { n:'Elevação em Y de bruços', r:[12,15], p:0, u:'corpo', d:'De bruços, braços em Y com o polegar para cima. Suba os braços apertando as escápulas.', m:'ombrot', s:[], q:'corpo', c:0, x:[] },
  martelo: { n:'Rosca martelo', r:[10,12], p:1, u:'hal', d:'Palmas viradas uma para a outra o tempo todo. Cotovelo parado.', m:'bic', s:[], q:'hal', c:0, x:[] },
  rosmochila: { n:'Rosca com mochila', r:[12,15], p:0, u:'corpo', d:'Segure a alça da mochila com as duas mãos. Suba sem balançar o tronco.', m:'bic', s:[], q:'corpo', c:0, x:[] },
  flexfech: { n:'Flexão com mãos fechadas', r:[8,15], p:0, u:'corpo', d:'Mãos embaixo do peito, cotovelo raspando o corpo. Ficou difícil: joelhos no chão.', m:'tri', s:['peito'], q:'corpo', c:1, x:['punho'] },
  triban: { n:'Tríceps no banco', r:[10,15], p:0, u:'corpo', d:'Mãos no banco atrás do corpo. Desça até o cotovelo fazer 90 graus, ombro longe da orelha.', m:'tri', s:[], q:'corpo', c:0, x:['ombro','punho'] },
  pranchalat: { n:'Prancha lateral', r:[20,45], p:0, u:'s', d:'Apoio no antebraço, quadril alto, corpo em linha. Conte o tempo por lado.', m:'abd', s:[], q:'corpo', c:0, x:[], uni:'lado' },
  subida: { n:'Subida no banco', r:[8,12], p:2, u:'hal', d:'Banco na altura do joelho ou um pouco abaixo. Suba empurrando com o pé de cima, sem pegar impulso com o de baixo, e desça devagar. Termine uma perna antes de trocar.', m:'quad', s:['glut'], q:'hal', c:1, x:['joelho'], uni:'perna' },
  stiffuni: { n:'Stiff em uma perna', r:[8,12], p:2, u:'hal', d:'Apoie uma perna, joelho levemente dobrado, e leve a outra para trás enquanto o tronco desce. Quadril reto, coluna reta. Sem equilíbrio: encoste a ponta do pé de trás no chão.', m:'post', s:['glut'], q:'hal', c:1, x:['lombar'], uni:'perna' },
  flexorauni: { n:'Mesa flexora, uma perna', r:[10,15], p:2.5, u:'kg', d:'Quadril colado no banco e uma perna de cada vez. Suba forte, segure 1 segundo e desça em 3.', m:'post', s:[], q:'maq', c:0, x:[], uni:'perna' },
  pelvicauni: { n:'Elevação pélvica em uma perna', r:[8,12], p:2, u:'kg', d:'Escápulas no banco, um pé no chão e o outro no ar. Halter apoiado no quadril. Suba até alinhar o corpo, segure 1 segundo e não deixe o quadril girar.', m:'glut', s:['post'], q:'hal', c:1, x:[], uni:'perna' },
  abdutora: { n:'Cadeira abdutora', r:[12,15], p:5, u:'kg', d:'Costas no encosto. Abra as pernas até onde der, segure 1 segundo e volte devagar. Firma o quadril na corrida.', m:'glut', s:[], q:'maq', c:0, x:[] },
  pantsent: { n:'Panturrilha sentado', r:[12,15], p:5, u:'kg', d:'Apoio em cima do joelho. Desça o calcanhar até esticar, pausa, suba o máximo. Sentado, pega o músculo que mais trabalha na corrida leve.', m:'pant', s:[], q:'maq', c:0, x:[] },
  pontape: { n:'Ponta do pé', r:[15,20], p:0, u:'corpo', d:'De costas para a parede, pés um pouco à frente e joelhos esticados. Levante os dedos o máximo que der, segure 1 segundo e desça devagar. Ficou fácil: afaste mais os pés da parede.', m:'canela', s:[], q:'corpo', c:0, x:[], dica:'De costas para a parede, levante os dedos' },
  saltinhos: { n:'Saltinhos no lugar', r:[15,15], p:0, u:'corpo', d:'Pés juntos, joelho quase reto. Saltos baixos e rápidos, como se o chão queimasse. Dor na canela ou no calcanhar: pule este.', m:'pant', s:[], q:'corpo', c:0, x:['joelho'], aq:1, dica:'Pés juntos, baixos e rápidos' },
};
// Faixas do plano aprovado, só onde diferem da faixa geral do exercício. Um treino montado no questionário não usa estas.
export const FAIXAS = { subida:[8,8], pranchalat:[30,30], pelvicauni:[8,10], deadbug:[10,10], flexorauni:[10,10], agacho:[5,6], bulgaro:[6,8], stiffuni:[8,8], panturr:[6,10] };
// Blocos de 1 ou 2 exercícios na mesma seção da academia: faz um, faz o outro e descansa.
// h: altura da anilha na barra da semana · rir: repetições que sobram ao parar
export const TREINOS = {
  A: { foco:'Perna, uma de cada vez', txt:'Perna, uma de cada vez, quadril e canela.', min:46, h:108, rir:3, tri:[
    { n:'Banco e halteres', desc:60, ex:['subida','pranchalat'] },
    { n:'Banco e colchonete', desc:60, ex:['pelvicauni','deadbug'] },
    { n:'Aparelhos de perna', desc:60, ex:['flexorauni','pantsent'] },
    { n:'Quadril e canela', desc:45, ex:['abdutora','pontape'] } ] },
  B: { foco:'Superiores', txt:'Peito, costas, ombro e tríceps.', min:44, h:92, rir:2, tri:[
    { n:'Banco e halteres', desc:90, ex:['suphalt','serrote'] },
    { n:'Banco inclinado', desc:75, ex:['supinc','lateral'] },
    { n:'Polia alta', desc:60, ex:['puxada','tricorda'] },
    { n:'Polias', desc:60, ex:['cross','rembaixa'] } ] },
  C: { foco:'Perna pesada', txt:'Perna pesada, o treino que mais ajuda a corrida.', min:45, h:146, rir:2, tri:[
    { n:'Aquecimento', desc:45, ex:['saltinhos'] },
    { n:'Barra livre', desc:150, ex:['agacho'] },
    { n:'Banco e halteres', desc:90, ex:['bulgaro','pontape'] },
    { n:'Halteres', desc:60, ex:['stiffuni'] },
    { n:'Aparelhos de perna', desc:60, ex:['panturr'] } ] },
};
// Treinos curtos para quem quer 4 ou 5 dias de musculação. Só superiores, para a perna continuar com a mesma carga por causa da corrida.
// Completam o que A, B e C treinam menos. A D foge do que a B cansou na véspera e do que puxa o quadril, porque à noite tem corrida forte.
export const EXTRAS = {
  D: { foco:'Bíceps, ombro de trás e abdômen', txt:'Bíceps, ombro de trás e abdômen, sem cansar a perna.', min:30, h:80, rir:2, tri:[
    { n:'Polias', desc:60, ex:['face','abpolia'] },
    { n:'Banco e halteres', desc:60, ex:['roscahal','crucinv'] },
    { n:'Halteres e colchonete', desc:60, ex:['martelo','prancha'] } ] },
  E: { foco:'Ombro, costas e braço', txt:'Ombro, costas e braço completo, sem cansar a perna.', min:31, h:80, rir:2, tri:[
    { n:'Banco e halteres', desc:75, ex:['desenv','rempeito'] },
    { n:'Halteres', desc:60, ex:['trifran','lateral'] },
    { n:'Polias', desc:60, ex:['roscapol','tricorda'] } ] },
};
export const AQUECER = 'Antes, aqueça de 4 a 5 minutos: 2 minutos de bicicleta ou esteira e uma série leve do primeiro exercício, com metade da carga.';

// Ritmos de corrida. A faixa de cada um, em segundos por km, sai dos tempos de 5 e 10 km da pessoa (plano.js).
export const RITMOS = {
  leve:  { n:'Leve', d:'Dá para conversar em frases inteiras. Mais lento que seu 10 km atual, de propósito.' },
  ritmo: { n:'Firme', d:'Forte e controlado. Você fala só palavras soltas.' },
  forte: { n:'Forte', d:'Perto do seu ritmo de 5 km. Termine cada tiro sabendo que faria mais um.' },
  teste: { n:'Teste', d:'O ritmo do seu 5 km atual. Comece nele e acelere no último km, se der.' },
};
// Bloco de 6 semanas. v: séries por exercício · q: forte · l: leve · g: longa · x: coringa, opcional e fora da soma da semana
const Q = (n, km, r, meio, antes, depois) => ({ n, km, r, meio, antes, depois });
const FIM = 'Na semana 6, menos volume e um teste de 5 km.';
export const INICIO = '2027-01-04';
export const SEMANAS = [
  { v:2, nota:`Adaptação: 2 séries em cada exercício, para acertar as cargas. ${FIM}`, l:{km:7}, q:Q('8 tiros de 1 min',5,'forte','Trote 1min30 entre eles.',10,5), g:{km:8.5}, x:{km:4} },
  { v:3, nota:FIM, l:{km:7}, q:Q('6 tiros de 400 m',6,'forte','Trote 1min30 entre eles.',10,8), g:{km:9}, x:{km:4} },
  { v:3, nota:FIM, l:{km:7}, q:Q('4 tiros de 800 m',6.5,'forte','Trote 2 min entre eles.',10,8), g:{km:9.5}, x:{km:4} },
  { v:3, nota:FIM, l:{km:7}, q:Q('5 tiros de 800 m',7.5,'forte','Trote 2 min entre eles.',10,8), g:{km:10}, x:{km:5} },
  { v:3, nota:FIM, l:{km:5.5}, q:Q('2 vezes 10 min em ritmo firme',6,'ritmo','Trote 3 min entre eles.',10,8), g:{km:10}, x:{km:5} },
  { v:2, nota:'Semana de alívio: 2 séries em cada exercício, corridas curtas e um teste de 5 km.', l:{km:4}, q:{ n:'Corrida leve', km:4, r:'leve' }, g:{km:6, teste:true}, x:null },
];
// Antes do bloco começar: musculação de adaptação e a semana de corridas completa, com menos tiros que na semana 1.
export const ZERO = { v:2, nota:'Até lá, use 2 séries por exercício na musculação. As corridas já valem.', l:{km:7}, q:Q('6 tiros de 1 min',4,'forte','Trote 1min30 entre eles.',10,5), g:{km:8}, x:{km:4} };
// Depois da semana 6, até a pessoa começar outro bloco: repete as quantidades da semana 3.
export const MANUTENCAO = { ...SEMANAS[2], nota:'Bloco completo. Enquanto o próximo não começa, a semana repete as quantidades da semana 3.' };
export const BLOCOS = [
  ['Base', 'Acostumar a perna e aumentar a longa, sempre menos de 10% por vez.'],
  ['Resistência', 'Mais tempo em ritmo firme.'],
  ['Velocidade', 'Tiros mais longos para baixar o tempo dos 5 km.'],
];

export const PLANOS = {
  ideal:    { n:'Ideal', sub:'O que eu recomendo', def:'Cerca de 350 kcal abaixo do gasto, na média da semana', perda:[.25,.55], txt:'Mais arroz e batata nos dias de treino e na corrida longa, menos no descanso. A proteína é a mesma todo dia. O déficit fica abaixo de 500 kcal, faixa em que ainda dá para ganhar músculo.' },
  apertada: { n:'Apertada', sub:'Seca mais rápido', def:'Cerca de 650 kcal abaixo do gasto', perda:[.45,.85], txt:'Use por no máximo 4 semanas seguidas e volte para a Ideal na semana do teste de 5 km. Nesse déficit a meta é manter músculo, não ganhar. Se a corrida ou a carga caírem por uma semana, saia dela.' },
  mediana:  { n:'Mediana', sub:'Mais solta', def:'Cerca de 200 kcal abaixo do gasto', perda:[.05,.35], txt:'Boa para festas, viagem ou semanas puxadas no trabalho. A gordura cai devagar, com mais folga para comer e treinar forte.' },
};
export const SUPLEMENTOS = [
  { id:'creatina', n:'Creatina', q:'3 a 5 g, todo dia', v:'Mantenha', d:'É o suplemento com melhor evidência para força e massa magra. O horário não importa; o que conta é não falhar. Pode subir 1 kg na balança, de água no músculo.' },
  { id:'multi', n:'Multivitamínico', q:'1 ao dia', v:'Opcional', d:'Não atrapalha. Com as refeições daqui, dificilmente faz falta.' },
  { id:'shot', n:'Shot da manhã', q:'Sempre cedo', v:'Atenção à cafeína', d:'O guaraná em pó tem de 2% a 15% de cafeína, conforme o produto. Veja a dose no rótulo, some com o café e fique abaixo de 400 mg por dia. Uva, gengibre e maca não têm prova boa de que queimem gordura.' },
  { id:'arginina', n:'Arginina', q:'Pode cortar', v:'Pouco efeito', d:'Os estudos com pessoas treinadas não mostram ganho de força. Quando o pote acabar, use o dinheiro em whey ou comida.' },
];
// Estudos do plano de corrida e força, conferidos em 28/12/2026. f: autor, revista e ano.
export const ESTUDOS = [
  { t:'Força pesada melhora o tempo', d:'Carga de 80% do máximo ou mais melhorou os tempos de prova. A revisão reuniu 38 estudos e 894 corredores.', f:'Llanos-Lagos, Sports Medicine, 2024', u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC11258194/' },
  { t:'Saltos ajudam no seu ritmo', d:'Até 12 km por hora, saltos melhoraram a economia de corrida. Por isso os saltinhos na musculação C, em dose pequena.', f:'Llanos-Lagos, Sports Medicine, 2024', u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC11052887/' },
  { t:'Perna cansada pede 48 horas', d:'Nas primeiras sessões de perna, o estudo sugere esperar 48 horas para correr. Eram só 12 homens, sem prática de musculação. É o ponto fraco do plano: a corrida leve cai no mesmo dia da musculação A.', f:'Doma, Applied Physiology, 2017', u:'https://doi.org/10.1139/apnm-2017-0214' },
  { t:'Pé e tornozelo fortes protegem', d:'Em um ano, quem não fez os exercícios teve 2,4 vezes mais lesões. O estudo treinou pé e tornozelo; só para a canela, a prova é fraca.', f:'Taddei, American Journal of Sports Medicine, 2020', u:'https://doi.org/10.1177/0363546520969205' },
  { t:'Aumentar demais machuca', d:'Correr de 10% a 30% além da maior corrida do último mês elevou as lesões em 64%. Foram 5.205 corredores.', f:'Frandsen, British Journal of Sports Medicine, 2025', u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC12421110/' },
  { t:'Três corridas já trazem evolução', d:'Três treinos moderados renderam o mesmo que quatro, com 17% menos tempo. Foram 38 corredores, por 8 semanas.', f:'Festa, Frontiers in Sports, 2020', u:'https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2019.00070/full' },
  { t:'Uma perna ou duas: empate', d:'Em 27 corredores, saltos com uma perna e com as duas melhoraram igual. Por isso o plano usa os dois jeitos.', f:'International Journal of Strength and Conditioning', u:'https://journal.iusca.org/index.php/Journal/article/view/36' },
];
// Estudos da comida e do ganho de músculo.
export const BASE = [
  { t:'Pares rendem o mesmo em menos tempo', d:'Meta-análise de 2025: sem diferença detectável em massa e força contra séries tradicionais, com sessão mais curta. A maior parte dos estudos é com pares de exercícios, como aqui.', u:'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12011898/' },
  { t:'Correr não anula o ganho de massa', d:'Meta-análise de 2022: treinar força e aeróbico juntos não prejudicou hipertrofia nem força máxima. Aqui, a perna pesada não cai na véspera da corrida forte.', u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC9474354' },
  { t:'Déficit acima de 500 kcal trava o ganho de massa', d:'Meta-regressão de 2022. É a razão de o corte da dieta Ideal nunca passar de 500 kcal. O corte de 500 é uma estimativa, não um limite exato.', u:'https://pubmed.ncbi.nlm.nih.gov/34623696/' },
  { t:'De onde vêm as suas calorias', d:'O gasto em repouso sai da fórmula de Mifflin e St Jeor, de 1990, com peso, altura, idade e sexo. Ela foi feita com 498 pessoas de 19 a 78 anos. O gasto de cada dia é uma estimativa para este plano, e a balança corrige a diferença.', u:'https://pubmed.ncbi.nlm.nih.gov/2305711/' },
  { t:'Mais proteína protege o músculo no déficit', d:'Revisão de 2025 com 29 estudos: quanto mais proteína, melhor a massa magra se mantém. Aqui são cerca de 2 g por quilo de peso.', u:'https://openrepository.aut.ac.nz/handle/10292/18694' },
  { t:'O metabolismo acelera pouco', d:'Musculação aumentou o gasto em repouso em cerca de 96 kcal por dia, na média. Ajuda, mas quem seca a gordura é o conjunto de treino, corrida e prato.', u:'https://research.bond.edu.au/en/publications/the-effect-of-exercise-interventions-on-resting-metabolic-rate-a-/' },
  { t:'Abdominal não queima pochete', d:'Meta-análise com 1.158 pessoas: treinar um músculo não reduz a gordura em cima dele. Barriga, flancos e peito secam junto com o resto.', u:'https://doi.org/10.5114/HM.2022.110373' },
  { t:'Valores dos alimentos', d:'Tabela TACO, 4ª edição, NEPA/Unicamp. Whey, goma, tilápia, macarrão cozido e pasta de amendoim usam valores médios de rótulo.', u:'https://www.nescon.medicina.ufmg.br/biblioteca/imagem/1549.pdf' },
];
