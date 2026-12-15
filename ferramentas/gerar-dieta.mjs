// Gera app/dados-dieta.js: ajusta as porções de cada refeição até bater com a meta de cada perfil
// e confere TODAS as combinações possíveis de refeições no dia.
// Uso: node ferramentas/gerar-dieta.mjs
import { writeFileSync } from 'node:fs';

// Por 100 g: [kcal, proteína, gordura, carboidrato]. f: 'TACO' (4ª ed., NEPA/UNICAMP) ou 'rótulo' (média de embalagem/USDA).
// passo/min/max em gramas. med: medida caseira [gramas, singular, plural].
const A = {
  arroz:   { n:'Arroz branco cozido', v:[128,2.5,.2,28.1], f:'TACO', med:[25,'colher de sopa','colheres de sopa'] },
  feijao:  { n:'Feijão carioca cozido', v:[76,4.8,.5,13.6], f:'TACO', med:[90,'concha','conchas'] },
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
};
const PERFIS = {
  apertada: { kcal:2050, p:180, g:60, c:197 },
  mediana:  { kcal:2500, p:165, g:80, c:280 },
  descanso: { kcal:2100, p:170, g:68, c:202 },
  treino:   { kcal:2350, p:170, g:68, c:265 },
  longo:    { kcal:2550, p:170, g:68, c:315 },
};
// parte do dia em cada refeição: [proteína, gordura, carboidrato]
const PARTE = { cafe:[.22,.32,.24], almoco:[.31,.25,.31], lanche:[.17,.13,.19], jantar:[.30,.30,.26] };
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
  ],
  jantar: [
    { id:'j1', n:'Frango com batata-doce', i:[['frango',10,90,200],['bdoce',10,80,420],['legumes',150,150,150],['azeite',4,4,24]] },
    { id:'j2', n:'Omelete com arroz', i:[['ovo',50,150,150],['frango',10,50,140],['arroz',10,50,300],['salada',100,100,100],['azeite',4,0,12]] },
    { id:'j3', n:'Carne moída com mandioca', i:[['moida',10,70,140],['frango',10,0,120],['mandioca',10,60,260],['legumes',150,150,150],['azeite',4,0,12]] },
    { id:'j4', n:'Sanduíche de patinho', i:[['pao',25,25,125],['patinho',10,80,180],['minas',15,0,45],['salada',100,100,100],['azeite',4,0,12]] },
  ],
};
const soma = (itens, q) => itens.reduce((s, it, k) => A[it[0]].v.map((x, j) => s[j] + x * q[k] / 100), [0,0,0,0]);
function ajustar(itens, alvo) {
  const [P, G, C] = alvo, K = 4 * P + 9 * G + 4 * C;
  const erro = q => { const s = soma(itens, q);
    return 3*((s[0]-K)/K)**2 + 2*((s[1]-P)/P)**2 + .35*((s[2]-G)/G)**2 + .6*((s[3]-C)/C)**2; };
  let melhor = null;
  for (let r = 0; r < 60; r++) {
    let q = itens.map(([, p, a, b]) => a + p * Math.floor(((r * 7919 + a * 31 + p) % 101) / 101 * ((b - a) / p + 1)));
    q = q.map((x, k) => Math.min(x, itens[k][3]));
    for (let mudou = true; mudou;) {
      mudou = false; let e0 = erro(q), top = null;
      const mov = []; itens.forEach((it, k) => { for (const d of [-it[1], it[1]]) mov.push([[k, d]]); });
      itens.forEach((a, i) => itens.forEach((b, j) => { if (j > i) for (const s of [-1, 1]) for (const t of [-1, 1]) mov.push([[i, s*a[1]], [j, t*b[1]]]); }));
      for (const m of mov) { const n = q.slice(); let ok = true;
        for (const [k, d] of m) { n[k] += d; if (n[k] < itens[k][2] || n[k] > itens[k][3]) ok = false; }
        if (ok) { const e = erro(n); if (e < e0 - 1e-9) { e0 = e; top = n; } } }
      if (top) { q = top; mudou = true; }
    }
    if (!melhor || erro(q) < erro(melhor)) melhor = q;
  }
  return melhor;
}
const CARBO = new Set(['arroz','macarrao','batata','bdoce','mandioca','pao','paoint','goma','cuscuz','aveia','banana','mamao','laranja','maca']);
const saida = {};
for (const [ref, ops] of Object.entries(MENU)) saida[ref] = ops.map(op => {
  const q = {};
  // No plano ideal a proteína é a mesma todo dia: só a fonte de carboidrato muda entre descanso, treino e longo.
  for (const pf of ['apertada','mediana','treino','descanso','longo']) { const m = PERFIS[pf];
    const itens = pf === 'descanso' || pf === 'longo'
      ? op.i.map((x, k) => CARBO.has(x[0]) ? [x[0], x[1], pf === 'longo' ? q.treino[k] : x[2], pf === 'descanso' ? q.treino[k] : x[3]] : [x[0], x[1], q.treino[k], q.treino[k]])
      : op.i;
    q[pf] = ajustar(itens, [m.p*PARTE[ref][0], m.g*PARTE[ref][1], m.c*PARTE[ref][2]]); }
  return { id: op.id, n: op.n, i: op.i.map(x => x[0]), q };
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
