// Monta um treino de força novo a partir do questionário: objetivo, dias, tempo, formato e experiência.
// Só regras, sem internet. O resultado fica nos ajustes (c.prog) e passa pelas mesmas trocas, avisos e prévia do plano original.
import { EX as BASE } from './dados-treino.js';
import { MUSCULOS, PARENTE, LETRAS, serve, juntar, duracao, encaixar, pernaDe, secao } from './plano.js';

export const TEMPOS = [30, 45, 60, 75];
// Cada tipo de dia é uma lista de vagas em ordem de importância: quando falta tempo, saem as do fim. [músculo, 1 se composto]
// Uma vaga com lista alterna o músculo entre os dias do mesmo tipo, para os pequenos não se repetirem todo treino.
const V = (m, c = 1) => [m, c];
const DIA = {
  corpo:{ n:'Corpo inteiro', vagas:[V('quad'), V('peito'), V('costas'), V(['post','glut']), V(['ombro','peito']), V(['glut','post']), V('costas'), V(['ombro','ombrot'],0), V(['tri','bic'],0), V(['bic','tri'],0), V('pant',0), V('abd',0), V('canela',0)] },
  sup:  { n:'Superior', vagas:[V('peito'), V('costas'), V('ombro'), V('costas'), V('peito'), V(['bic','tri'],0), V(['tri','bic'],0), V('ombro',0), V('ombrot',0), V('abd',0)] },
  inf:  { n:'Inferior', vagas:[V('quad'), V('post'), V('glut'), V('quad'), V('post',0), V('pant',0), V('canela',0), V('quad',0), V('abd',0)] },
  emp:  { n:'Empurrar: peito, ombro e tríceps', vagas:[V('peito'), V('ombro'), V('peito'), V('ombro',0), V('tri',0), V('peito',0), V('tri',0), V('abd',0)] },
  pux:  { n:'Puxar: costas e bíceps', vagas:[V('costas'), V('costas'), V('ombrot',0), V('bic',0), V('costas'), V('bic',0), V('abd',0)] },
  per:  { n:'Pernas e glúteo', vagas:[V('quad'), V('post'), V('glut'), V('quad'), V('post',0), V('pant',0), V('canela',0), V('abd',0)] },
};
// Divisão da semana pelo número de dias de musculação.
export const DIVISAO = { 2:['corpo','corpo'], 3:['corpo','corpo','corpo'], 4:['sup','inf','sup','inf'], 5:['sup','inf','emp','pux','per'], 6:['emp','pux','per','emp','pux','per'] };
// Trinca junta três músculos diferentes, e um dia só de puxar não tem tantos. Em trincas, 5 e 6 dias alternam superior, inferior e corpo inteiro.
const DIVISAO_TRINCA = { 5:['sup','inf','corpo','sup','inf'], 6:['sup','inf','corpo','sup','inf','corpo'] };
// Descanso em segundos. Séries: [composto, isolado]. Pares e trincas: [primeiro bloco, do meio, último].
const DESC = {
  serie:{ forca:[180,90], massa:[120,75], gordura:[90,60], condic:[60,45] },
  dupla:{ forca:[150,120,90], massa:[90,75,60], gordura:[90,75,60], condic:[60,45,45] },
  trinca:{ forca:[150,120,90], massa:[120,90,60], gordura:[120,90,60], condic:[75,60,45] },
};
const LIMITE = 20; // séries por músculo na semana; músculo que ajuda conta meia série, como em series()

const maiuscula = s => s[0].toUpperCase() + s.slice(1);
const nomeDe = ex => maiuscula(juntar([...new Set(ex.map(e => MUSCULOS[BASE[e].m].toLowerCase()))]));

// Melhor exercício para a vaga: do tipo pedido, que caiba no equipamento e nas dores, e de preferência ainda não usado na semana.
// Fica de fora o que ajudaria um músculo já cheio na semana (cheio).
function escolher(c, m, comp, usados, semana, { nivel, obj }, cheio) {
  const l = Object.entries(BASE).filter(([k, E]) => E.m === m && !E.aq && !usados.has(k) && serve(E, c) && !E.s.some(h => cheio.has(h)));
  if (!l.length) return null;
  const nota = ([k, E]) => (E.c === comp ? 6 : 0) - 3*(semana.get(k) || 0) - (E.u === 's' && m !== 'abd' ? 3 : 0) - (c.equip === 'completa' && E.q === 'corpo' && m !== 'abd' ? 4 : 0)
    + (nivel === 'ini' ? (['maq','polia'].includes(E.q) ? 2 : E.q === 'barra' ? -2 : 0) : nivel === 'av' && E.q === 'barra' ? 1 : 0) - (E.x.length ? 1 : 0)
    + (E.c && ['barra','maq'].includes(E.q) ? { forca:3, massa:1 }[obj] || 0 : 0);
  return l.reduce((a, b) => nota(b) > nota(a) ? b : a)[0];
}

// Trincas: cada uma junta três músculos diferentes, e de preferência um não ajuda no exercício do outro.
function emTrincas(lista, quantas) {
  const resto = [...lista], g = [];
  while (g.length < quantas && resto.length >= 3) {
    const t = [resto.shift()], ms = () => t.map(e => BASE[e].m), livre = e => !ms().includes(BASE[e].m), solto = e => livre(e) && !t.some(x => BASE[x].s.includes(BASE[e].m) || BASE[e].s.includes(BASE[x].m));
    while (t.length < 3) { let i = resto.findIndex(solto); if (i < 0) i = resto.findIndex(livre); if (i < 0) break; t.push(resto.splice(i, 1)[0]); }
    if (t.length < 3) break; g.push(t);
  }
  return g;
}

// Pares: os dois ficam na mesma seção da academia e trabalham músculos diferentes. Sem par possível, o exercício fica sozinho.
// Exercício sem aparelho cabe em qualquer seção; dois aparelhos só combinam se forem os dois de perna ou os dois de superiores.
function emPares(lista) {
  const resto = [...lista], g = [], junto = (a, b) => BASE[a].q === 'corpo' || BASE[b].q === 'corpo' || (BASE[a].q === BASE[b].q && BASE[a].q !== 'barra' && secao(BASE, [a]) === secao(BASE, [b]));
  while (resto.length) {
    const a = resto.shift(), cabe = b => BASE[a].m !== BASE[b].m && junto(a, b), solto = b => cabe(b) && !BASE[a].s.includes(BASE[b].m) && !BASE[b].s.includes(BASE[a].m);
    let i = resto.findIndex(solto); if (i < 0) i = resto.findIndex(cabe); g.push(i < 0 ? [a] : [a, resto.splice(i, 1)[0]]);
  }
  return g;
}

// Quantos exercícios cabem num treino. Com 5 ou 6 dias, cada treino fica menor: o tempo vira teto e o volume se divide pela semana.
const trincas = o => Math.max(2, Math.min(o.nivel === 'ini' || o.dias >= 5 ? 3 : 4, Math.floor((o.min - 5)/12.5)));
const maxSeries = o => o.nivel === 'ini' ? 6 : o.dias >= 5 ? 7 : 9;
const cabem = o => { const d = DESC.serie[o.obj]; return o.estilo === 'trinca' ? 3*trincas(o) + 2 : o.estilo === 'dupla' ? Math.min(maxSeries(o) + 1, Math.max(4, 2*Math.ceil((o.min - 5)*60/(3*(115 + DESC.dupla[o.obj][1]))))) : Math.min(maxSeries(o), Math.max(3, Math.floor((o.min - 5)*60/(3*(53 + (d[0] + d[1])/2)))) + 1); };

// Escolhe os exercícios da semana em rodízio: a vaga mais importante de cada dia, depois a segunda de cada dia, e assim por diante.
// Assim o limite de séries por músculo não deixa o último treino da semana sem nada.
function escolherSemana(c, tipos, o) {
  const semana = new Map(), conta = {}, n = cabem(o), dias = tipos.map((tipo, i) => ({ tipo, k:tipos.slice(0, i).filter(x => x === tipo).length, usados:new Set(), lista:[] }));
  for (let r = 0; r < Math.max(...tipos.map(t => DIA[t].vagas.length)); r++) for (const d of dias) {
    const v = DIA[d.tipo].vagas[r]; if (!v || d.lista.length >= n) continue;
    const [ms, comp] = v, m0 = Array.isArray(ms) ? ms[d.k % ms.length] : ms;
    for (const m of [m0, ...(PARENTE[m0] || [])]) {
      if ((conta[m] || 0) + 3 > LIMITE) continue;
      const cheio = new Set(Object.keys(conta).filter(h => conta[h] + 1.5 > LIMITE + 2)), e = escolher(c, m, comp, d.usados, semana, o, cheio); if (!e) continue;
      d.lista.push(e); d.usados.add(e); semana.set(e, (semana.get(e) || 0) + 1); conta[m] = (conta[m] || 0) + 3; for (const h of BASE[e].s) conta[h] = (conta[h] || 0) + 1.5; break;
    }
  }
  return dias;
}

function montarDia(lista, tipo, o) {
  let tri;
  if (o.estilo === 'trinca') {
    const d = DESC.trinca[o.obj];
    tri = emTrincas(lista, trincas(o)).map((ex, i, l) => ({ n:i ? nomeDe(ex) : 'Força', desc:i === 0 ? d[0] : i === l.length-1 ? d[2] : d[1], ex }));
  } else {
    const d = DESC.serie[o.obj], p = DESC.dupla[o.obj]; tri = [];
    const blocos = o.estilo === 'dupla' ? emPares(lista).map((ex, i, l) => ({ ex, desc:ex.length === 1 && BASE[ex[0]].c ? d[0] : i === 0 ? p[0] : i === l.length-1 ? p[2] : p[1] })) : lista.map(e => ({ ex:[e], desc:BASE[e].c ? d[0] : d[1] }));
    for (const b of blocos) { const x = { n:secao(BASE, b.ex), ...b }; if (tri.length >= maxSeries(o) || (tri.length >= 3 && duracao([...tri, x]) > o.min)) break; tri.push(x); }
  }
  tri = encaixar(tri, o.min).map(x => ({ ...x, dv:x.dv || 0 }));
  return { foco:DIA[tipo].n, min:Math.round(duracao(tri)), tri };
}

// o: { obj, nivel, estilo, min, dias } → { T, perna }
export function gerar(c, o) {
  const tipos = (o.estilo === 'trinca' && DIVISAO_TRINCA[o.dias]) || DIVISAO[o.dias], T = {};
  escolherSemana(c, tipos, o).forEach((d, i) => { const t = LETRAS[i]; T[t] = montarDia(d.lista, d.tipo, o); });
  // O encaixe soma voltas quando sobra tempo. Se isso passar do limite da semana, as voltas extras saem, de trás para frente.
  const conta = () => { const s = {}; for (const w of Object.values(T)) for (const x of w.tri) for (const e of x.ex) { const v = 3 + x.dv; s[BASE[e].m] = (s[BASE[e].m] || 0) + v; for (const h of BASE[e].s) s[h] = (s[h] || 0) + v/2; } return s; };
  for (const w of Object.values(T).reverse()) { for (const x of [...w.tri].reverse()) if (x.dv > 0) { const s = conta(); if (x.ex.some(e => [BASE[e].m, ...BASE[e].s].some(z => s[z] > LIMITE + 2))) x.dv = 0; } w.min = Math.round(duracao(w.tri)); }
  return { T, perna:pernaDe(T, BASE) };
}

// Faixas de repetições pelo objetivo. Massa e gordura usam as faixas de cada exercício.
// Força: só os dois primeiros exercícios de cada treino, os principais, vão para cargas altas.
export function faixas(obj, T) {
  const f = {}, principais = new Set(Object.values(T).flatMap(w => w.tri.flatMap(x => x.ex).slice(0, 2)));
  for (const e of new Set(Object.values(T).flatMap(w => w.tri.flatMap(x => x.ex)))) {
    const E = BASE[e]; if (E.u === 's' || E.u === 'corpo') continue;
    if (obj === 'forca' && E.c && principais.has(e)) f[e] = { r:E.u === 'kg' ? [4,6] : [6,8], p:E.p };
    if (obj === 'condic') f[e] = { r:E.c ? [12,15] : [15,20], p:E.p };
  }
  return f;
}
