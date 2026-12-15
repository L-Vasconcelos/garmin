// Porções: acha quantos gramas de cada alimento fecham a meta da refeição.
// Usado no app e em ferramentas/gerar-dieta.mjs, para os dois darem o mesmo resultado.

// parte do dia em cada refeição: [proteína, gordura, carboidrato]
export const PARTES = {
  4: { cafe:[.22,.32,.24], almoco:[.31,.25,.31], lanche:[.17,.13,.19], jantar:[.30,.30,.26] },
  3: { cafe:[.28,.36,.31], almoco:[.37,.30,.38], jantar:[.35,.34,.31] },
};
// Grupos para trocar um alimento por outro que faz o mesmo papel. f: [passo, mínimo, máximo] em gramas.
export const GRUPOS = {
  carne:  { n:'Carne, peixe ou ovo', f:[10,60,220] },
  carbo:  { n:'Arroz, massa ou raiz', f:[10,40,420], c:1 },
  pao:    { n:'Pão e parecidos', f:[10,25,320], c:1 },
  grao:   { n:'Feijão e grãos', f:[10,60,180] },
  fruta:  { n:'Fruta', f:[10,70,300], c:1 },
  leite:  { n:'Leite e derivados', f:[10,30,250] },
  gordura:{ n:'Gordura boa', f:[2,0,30] },
  cereal: { n:'Cereal', f:[5,0,80], c:1 },
  po:     { n:'Suplemento de proteína', f:[5,15,40] },
  verde:  { n:'Verduras e legumes', f:[10,80,150] },
};
export const GRUPO = { arroz:'carbo', macarrao:'carbo', batata:'carbo', bdoce:'carbo', mandioca:'carbo', feijao:'grao', feijaop:'grao', lentilha:'grao', tangerina:'fruta', pao:'pao', paoint:'pao', goma:'pao', cuscuz:'pao', aveia:'cereal',
  ovo:'carne', frango:'carne', patinho:'carne', moida:'carne', tilapia:'carne', atum:'carne', whey:'po', iogurte:'leite', minas:'leite', banana:'fruta', mamao:'fruta', laranja:'fruta', maca:'fruta',
  amendoim:'gordura', castanha:'gordura', azeite:'gordura', salada:'verde', legumes:'verde',
  alcatra:'carne', contrafile:'carne', mignon:'carne', coxaomole:'carne', musculo:'carne', sobrecoxa:'carne', lombo:'carne', salmao:'carne', sardinha:'carne', merluza:'carne', camarao:'carne',
  nanica:'fruta', abacaxi:'fruta', manga:'fruta', morango:'fruta', melancia:'fruta', melao:'fruta', uva:'fruta', pera:'fruta', goiaba:'fruta', kiwi:'fruta', abacate:'gordura' };
// Limites próprios de alguns alimentos, quando entram no lugar de outro.
export const LIMITE = { ovo:[50,100,200], pao:[25,25,150], paoint:[25,25,150], goma:[10,30,140], cuscuz:[20,60,360], atum:[10,50,170], castanha:[4,4,16], azeite:[4,0,24], amendoim:[5,0,35], iogurte:[170,170,170], minas:[15,15,60], banana:[35,35,140], mamao:[75,75,225], laranja:[90,90,180], maca:[65,65,130], salada:[100,100,100], legumes:[80,80,150],
  nanica:[45,45,180], abacaxi:[75,75,300], manga:[50,50,200], morango:[12,96,240], melancia:[100,100,400], melao:[90,90,360], uva:[8,80,240], pera:[65,65,195], goiaba:[85,85,170], kiwi:[75,75,225], abacate:[15,15,120] };

export const soma = (ids, q, A) => ids.reduce((s, a, k) => A[a].v.map((x, j) => s[j] + x*q[k]/100), [0,0,0,0]);

// itens: [alimento, passo, mínimo, máximo] · alvo: [proteína, gordura, carboidrato] em gramas
// Guarda as contas já feitas: ao procurar trocas, só o prato que mudou é calculado de novo.
const feitas = new Map();
export function ajustar(itens, alvo, A) {
  const k = JSON.stringify([itens, alvo, itens.map(i => A[i[0]].v)]); if (!feitas.has(k)) { if (feitas.size > 3000) feitas.clear(); feitas.set(k, calcular(itens, alvo, A)); }
  return feitas.get(k).slice();
}
function calcular(itens, alvo, A) {
  const [P, G, C] = alvo, K = 4*P + 9*G + 4*C, V = itens.map(i => A[i[0]].v.map(x => x/100)), N = itens.length;
  const custo = s => 3*((s[0]-K)/K)**2 + 2*((s[1]-P)/P)**2 + .35*((s[2]-G)/G)**2 + .6*((s[3]-C)/C)**2;
  let melhor = null, menor = Infinity; const vistos = new Set();
  for (let r = 0; r < 60; r++) {
    const q = itens.map(([, p, a, b]) => Math.min(b, a + p*Math.floor(((r*7919 + a*31 + p) % 101)/101*((b-a)/p + 1))));
    const chave = q.join(); if (vistos.has(chave)) continue; vistos.add(chave);
    const s = [0,0,0,0]; q.forEach((g, k) => V[k].forEach((x, j) => s[j] += x*g));
    const t = [0,0,0,0], cabe = (k, d) => q[k]+d >= itens[k][2] && q[k]+d <= itens[k][3];
    for (let mudou = true; mudou;) {
      mudou = false; let e0 = custo(s), m = null;
      for (let i = 0; i < N; i++) for (let a = -1; a < 2; a += 2) {
        const di = a*itens[i][1]; if (!cabe(i, di)) continue;
        for (let z = 0; z < 4; z++) t[z] = s[z] + V[i][z]*di;
        let e = custo(t); if (e < e0 - 1e-9) { e0 = e; m = [i, di]; }
        for (let j = i+1; j < N; j++) for (let b = -1; b < 2; b += 2) {
          const dj = b*itens[j][1]; if (!cabe(j, dj)) continue;
          for (let z = 0; z < 4; z++) t[z] = s[z] + V[i][z]*di + V[j][z]*dj;
          e = custo(t); if (e < e0 - 1e-9) { e0 = e; m = [i, di, j, dj]; }
        }
      }
      if (m) { mudou = true; for (let k = 0; k < m.length; k += 2) { q[m[k]] += m[k+1]; for (let z = 0; z < 4; z++) s[z] += V[m[k]][z]*m[k+1]; } }
    }
    const e = custo(s); if (e < menor) { menor = e; melhor = q; }
  }
  return melhor;
}
const alvo = (m, parte) => [m.p*parte[0], m.g*parte[1], m.c*parte[2]];
// No plano ideal a proteína é a mesma todo dia: só a fonte de carboidrato muda entre descanso, treino e longo.
export function porcao(itens, perfil, METAS, parte, A, grupo, treino) {
  if (perfil !== 'descanso' && perfil !== 'longo') return ajustar(itens, alvo(METAS[perfil], parte), A);
  const lim = itens.map((x, k) => GRUPOS[grupo(x[0])]?.c
    ? [x[0], x[1], perfil === 'longo' ? treino[k] : x[2], perfil === 'descanso' ? treino[k] : x[3]]
    : [x[0], x[1], treino[k], treino[k]]);
  return ajustar(lim, alvo(METAS[perfil], parte), A);
}
