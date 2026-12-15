// Gera app/dados-dieta.js: ajusta as porções de cada refeição até bater com a meta de cada perfil
// e confere TODAS as combinações possíveis de refeições no dia.
// Uso: node ferramentas/gerar-dieta.mjs
import { writeFileSync } from 'node:fs';
import { PARTES, GRUPO, porcao, soma as somar } from '../app/porcoes.js';

// Por 100 g: [kcal, proteína, gordura, carboidrato]. f: 'TACO' (4ª ed., NEPA/UNICAMP) ou 'rótulo' (média de embalagem/USDA).
// passo/min/max em gramas. med: medida caseira [gramas, singular, plural].
const A = {
  arroz:   { n:'Arroz branco cozido', v:[128,2.5,.2,28.1], f:'TACO', med:[25,'colher de sopa','colheres de sopa'] },
  feijao:  { n:'Feijão carioca cozido', v:[76,4.8,.5,13.6], f:'TACO', med:[90,'concha','conchas'] },
  feijaop: { n:'Feijão preto cozido', v:[77,4.5,.5,14], f:'TACO', med:[90,'concha','conchas'] },
  lentilha:{ n:'Lentilha cozida', v:[93,6.3,.5,16.3], f:'TACO', med:[90,'concha','conchas'] },
  tangerina:{ n:'Tangerina poncã', v:[38,.8,.1,9.6], f:'TACO', med:[135,'tangerina','tangerinas'] },
  macarrao:{ n:'Macarrão cozido', v:[158,5.8,.9,30.9], f:'rótulo', med:[110,'pegador','pegadores'] },
  batata:  { n:'Batata inglesa cozida', v:[52,1.2,0,11.9], f:'TACO', med:[140,'batata média','batatas médias'] },
  bdoce:   { n:'Batata-doce cozida', v:[77,.6,.1,18.4], f:'TACO', med:[70,'fatia grossa','fatias grossas'] },
  mandioca:{ n:'Mandioca cozida', v:[125,.6,.3,30.1], f:'TACO', med:[50,'pedaço','pedaços'] },
  pao:     { n:'Pão francês', v:[300,8,3.1,58.6], f:'TACO', med:[50,'pão','pães'] },
  paoint:  { n:'Pão de forma integral', v:[253,9.4,3.7,49.9], f:'TACO', med:[25,'fatia','fatias'] },
  goma:    { n:'Goma de tapioca', v:[240,0,0,60], f:'rótulo', med:[20,'colher de sopa','colheres de sopa'] },
  cuscuz:  { n:'Cuscuz de milho cozido', v:[113,2.2,.7,25.3], f:'TACO', med:[135,'fatia','fatias'] },
  aveia:   { n:'Aveia em flocos', v:[394,13.9,8.5,66.6], f:'TACO', med:[15,'colher de sopa','colheres de sopa'] },
  ovo:     { n:'Ovo inteiro', v:[146,13.3,9.5,.6], f:'TACO', med:[50,'ovo','ovos'] },
  frango:  { n:'Peito de frango grelhado', v:[159,32,2.5,0], f:'TACO', med:[100,'filé médio','filés médios'] },
  patinho: { n:'Patinho grelhado', v:[219,35.9,7.3,0], f:'TACO', med:[100,'bife médio','bifes médios'] },
  moida:   { n:'Carne moída (acém) cozida', v:[212,26.7,10.9,0], f:'TACO', med:[30,'colher de sopa','colheres de sopa'] },
  tilapia: { n:'Tilápia grelhada', v:[128,26.2,2.7,0], f:'rótulo', med:[100,'filé médio','filés médios'] },
  atum:    { n:'Atum em lata, escorrido', v:[166,26.2,6,0], f:'TACO', med:[120,'lata','latas'] },
  whey:    { n:'Whey concentrado', v:[400,78,6.5,8], f:'rótulo', med:[30,'dose','doses'] },
  iogurte: { n:'Iogurte natural desnatado', v:[41,3.8,.3,5.8], f:'TACO', med:[170,'pote','potes'] },
  minas:   { n:'Queijo minas frescal', v:[264,17.4,20.2,3.2], f:'TACO', med:[30,'fatia','fatias'] },
  banana:  { n:'Banana prata', v:[98,1.3,.1,26], f:'TACO', med:[70,'banana','bananas'] },
  mamao:   { n:'Mamão papaia', v:[40,.5,.1,10.4], f:'TACO', med:[150,'metade','metades'] },
  laranja: { n:'Laranja', v:[37,1,.1,8.9], f:'TACO', med:[180,'laranja','laranjas'] },
  maca:    { n:'Maçã', v:[56,.3,0,15.2], f:'TACO', med:[130,'maçã','maçãs'] },
  amendoim:{ n:'Pasta de amendoim integral', v:[600,25,50,20], f:'rótulo', med:[15,'colher de sopa','colheres de sopa'] },
  castanha:{ n:'Castanha-do-pará', v:[643,14.5,63.5,15.1], f:'TACO', med:[4,'castanha','castanhas'] },
  azeite:  { n:'Azeite', v:[884,0,100,0], f:'TACO', med:[4,'colher de chá','colheres de chá'] },
  salada:  { n:'Folhas e tomate à vontade', v:[13,1.2,.2,2.4], f:'TACO', livre:1 },
  legumes: { n:'Brócolis, cenoura ou abobrinha', v:[27,1.5,.3,5.5], f:'TACO', livre:1 },
  // opc: aparece para escolher, mas o app nunca coloca sozinho no lugar de outro. Assim o cardápio de quem já usa não muda.
  alcatra: { n:'Alcatra grelhada', v:[241,31.9,11.6,0], f:'TACO', med:[100,'bife médio','bifes médios'], opc:1 },
  contrafile:{ n:'Contrafilé grelhado, sem gordura', v:[194,35.9,4.5,0], f:'TACO', med:[100,'bife médio','bifes médios'], opc:1 },
  mignon:  { n:'Filé mignon grelhado', v:[220,32.8,8.8,0], f:'TACO', med:[100,'bife médio','bifes médios'], opc:1 },
  coxaomole:{ n:'Coxão mole cozido', v:[219,32.4,8.9,0], f:'TACO', med:[100,'bife médio','bifes médios'], opc:1 },
  musculo: { n:'Músculo cozido', v:[194,31.2,6.7,0], f:'TACO', med:[40,'pedaço','pedaços'], opc:1 },
  sobrecoxa:{ n:'Sobrecoxa de frango assada, sem pele', v:[233,29.2,12,0], f:'TACO', med:[70,'sobrecoxa','sobrecoxas'], opc:1 },
  lombo:   { n:'Lombo de porco assado', v:[210,35.7,6.4,0], f:'TACO', med:[50,'fatia','fatias'], opc:1 },
  salmao:  { n:'Salmão grelhado, sem pele', v:[243,26.1,14.5,0], f:'TACO', med:[100,'filé médio','filés médios'], opc:1 },
  sardinha:{ n:'Sardinha assada', v:[164,32.2,3,0], f:'TACO', med:[40,'sardinha','sardinhas'], opc:1 },
  merluza: { n:'Merluza assada', v:[122,26.6,.9,0], f:'TACO', med:[100,'filé médio','filés médios'], opc:1 },
  camarao: { n:'Camarão cozido', v:[90,19,1,0], f:'TACO', med:[20,'colher de sopa','colheres de sopa'], opc:1 },
  nanica:  { n:'Banana nanica', v:[92,1.4,.1,23.8], f:'TACO', med:[90,'banana','bananas'], opc:1 },
  abacaxi: { n:'Abacaxi', v:[48,.9,.1,12.3], f:'TACO', med:[75,'fatia','fatias'], opc:1 },
  manga:   { n:'Manga', v:[51,.9,.2,12.8], f:'TACO', med:[100,'metade','metades'], opc:1 },
  morango: { n:'Morango', v:[30,.9,.3,6.8], f:'TACO', med:[12,'morango','morangos'], opc:1 },
  melancia:{ n:'Melancia', v:[33,.9,0,8.1], f:'TACO', med:[200,'fatia','fatias'], opc:1 },
  melao:   { n:'Melão', v:[29,.7,0,7.5], f:'TACO', med:[90,'fatia','fatias'], opc:1 },
  uva:     { n:'Uva', v:[53,.7,.2,13.6], f:'TACO', med:[8,'uva','uvas'], opc:1 },
  pera:    { n:'Pera', v:[53,.6,.1,14], f:'TACO', med:[130,'pera','peras'], opc:1 },
  goiaba:  { n:'Goiaba vermelha', v:[54,1.1,.4,13], f:'TACO', med:[170,'goiaba','goiabas'], opc:1 },
  kiwi:    { n:'Kiwi', v:[51,1.3,.6,11.5], f:'TACO', med:[75,'kiwi','kiwis'], opc:1 },
  abacate: { n:'Abacate', v:[96,1.2,8.4,6], f:'TACO', med:[45,'colher de sopa','colheres de sopa'], opc:1 },
};
const PERFIS = {
  apertada: { kcal:2050, p:180, g:60, c:197 },
  mediana:  { kcal:2500, p:165, g:80, c:280 },
  descanso: { kcal:2100, p:170, g:68, c:202 },
  treino:   { kcal:2350, p:170, g:68, c:265 },
  longo:    { kcal:2550, p:170, g:68, c:315 },
};
// item: [alimento, passo, min, max]
const MENU = {
  cafe: [
    { id:'c1', n:'Pão com ovos', i:[['ovo',50,100,150],['pao',25,25,125],['minas',15,15,45],['mamao',75,75,225],['iogurte',170,170,170]] },
    { id:'c2', n:'Cuscuz com ovos e queijo', i:[['cuscuz',20,60,320],['ovo',50,100,150],['minas',15,15,45],['laranja',90,90,180],['iogurte',170,170,170]] },
    { id:'c3', n:'Tapioca recheada', i:[['goma',10,30,120],['ovo',50,100,150],['frango',10,20,70],['minas',15,0,45],['banana',35,35,70]] },
    { id:'c4', n:'Iogurte com aveia (sem fogão)', i:[['iogurte',170,170,170],['aveia',5,20,80],['whey',5,20,30],['banana',35,70,140],['amendoim',5,10,30]] },
  ],
  almoco: [
    { id:'a1', n:'Frango, arroz e feijão', i:[['frango',10,90,200],['arroz',10,50,330],['feijao',10,90,130],['salada',100,100,100],['legumes',80,80,80],['azeite',4,0,20]] },
    { id:'a2', n:'Patinho, arroz e feijão', i:[['patinho',10,80,180],['arroz',10,50,330],['feijao',10,90,130],['salada',100,100,100],['legumes',80,80,80],['azeite',4,0,20]] },
    { id:'a3', n:'Tilápia, batata e feijão', i:[['tilapia',10,100,220],['batata',20,100,300],['arroz',10,0,200],['feijao',10,90,130],['salada',100,100,100],['azeite',4,0,20]] },
    { id:'a4', n:'Macarrão com carne moída', i:[['moida',10,70,130],['frango',10,0,110],['macarrao',10,80,320],['legumes',80,80,80],['salada',100,100,100],['azeite',4,0,12]] },
  ],
  lanche: [
    { id:'l1', n:'Whey, banana e aveia', i:[['whey',5,20,40],['banana',35,70,140],['aveia',5,10,50],['amendoim',5,0,20]] },
    { id:'l2', n:'Sanduíche de atum', i:[['paoint',25,25,125],['atum',10,50,110],['maca',65,65,130]] },
    { id:'l3', n:'Iogurte, fruta e castanha', i:[['iogurte',170,170,170],['whey',5,15,30],['banana',35,70,140],['castanha',4,4,12],['aveia',5,0,50]] },
    { id:'l4', n:'Sanduíche de frango', i:[['paoint',25,25,125],['frango',10,40,120],['maca',65,65,130],['amendoim',5,0,15]] },
  ],
  jantar: [
    { id:'j1', n:'Frango com batata-doce', i:[['frango',10,90,200],['bdoce',10,80,420],['legumes',150,150,150],['azeite',4,4,24]] },
    { id:'j2', n:'Omelete com arroz', i:[['ovo',50,150,150],['frango',10,50,140],['arroz',10,50,300],['salada',100,100,100],['azeite',4,0,12]] },
    { id:'j3', n:'Carne moída com mandioca', i:[['moida',10,70,140],['frango',10,0,120],['mandioca',10,60,260],['legumes',150,150,150],['azeite',4,0,12]] },
    { id:'j4', n:'Sanduíche de patinho', i:[['pao',25,25,125],['patinho',10,80,180],['minas',15,0,45],['salada',100,100,100],['azeite',4,0,12]] },
  ],
};
const soma = (itens, q) => somar(itens.map(i => i[0]), q, A);
const saida = {};
for (const [ref, ops] of Object.entries(MENU)) saida[ref] = ops.map(op => {
  const q = {};
  for (const pf of ['apertada','mediana','treino','descanso','longo']) q[pf] = porcao(op.i, pf, PERFIS, PARTES[4][ref], A, x => GRUPO[x], q.treino);
  return { id: op.id, n: op.n, i: op.i.map(x => x[0]), f: op.i.map(x => x.slice(1)), q };
});
let falhas = 0;
for (const [pf, m] of Object.entries(PERFIS)) {
  const lim = [[1e9,-1e9],[1e9,-1e9],[1e9,-1e9],[1e9,-1e9]]; let n = 0;
  for (const c of saida.cafe) for (const a of saida.almoco) for (const l of saida.lanche) for (const j of saida.jantar) {
    const t = [c,a,l,j].reduce((s, o) => soma(o.i.map(x => [x]), o.q[pf]).map((x, k) => x + s[k]), [0,0,0,0]); n++;
    t.forEach((x, k) => { lim[k][0] = Math.min(lim[k][0], x); lim[k][1] = Math.max(lim[k][1], x); });
  }
  const r = lim.map(x => x.map(Math.round).join('–'));
  const ok = lim[0][0] > m.kcal*.95 && lim[0][1] < m.kcal*1.05 && lim[1][0] > m.p*.92 && lim[1][1] < m.p*1.1;
  if (!ok) falhas++;
  console.log(`${ok?'OK  ':'FORA'} ${pf.padEnd(9)} meta ${m.kcal}/${m.p}/${m.g}/${m.c}  kcal ${r[0]}  P ${r[1]}  G ${r[2]}  C ${r[3]}  (${n} combinações)`);
}
if (process.argv.includes('-v')) for (const [ref, ops] of Object.entries(saida)) for (const o of ops) { console.log('\n' + ref, o.n);
  for (const pf in o.q) console.log('  ', pf.padEnd(9), soma(o.i.map(x=>[x]), o.q[pf]).map(Math.round).join('/').padEnd(16), o.i.map((x,k)=>x+' '+o.q[pf][k]).join(', ')); }
if (falhas) { console.error('Há perfis fora da tolerância; arquivo não gerado.'); process.exit(1); }
writeFileSync(new URL('../app/dados-dieta.js', import.meta.url),
`// Gerado por ferramentas/gerar-dieta.mjs. Não edite à mão.
export const ALIMENTOS = ${JSON.stringify(A)};
export const METAS = ${JSON.stringify(PERFIS)};
export const CARDAPIO = ${JSON.stringify(saida)};
`);
