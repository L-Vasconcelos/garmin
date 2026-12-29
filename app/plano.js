// Plano em uso = plano base (dados-*.js) + ajustes do usuário.
// As telas importam EX, TREINOS, RITMOS... daqui. aplicar() troca os valores e todo mundo enxerga o novo plano.
import * as T from './dados-treino.js';
import * as D from './dados-dieta.js';
import { PARTES, GRUPOS, GRUPO, LIMITE, porcao, soma } from './porcoes.js';
import { lerPerfil, semConta, semCorte, metas, planos, piso, faixaProt, limites } from './perfil.js';

export const PADRAO = {
  inicio:null, marca:{ 5:1800, 10:3781 }, volume:100, // marca: tempos de exemplo, em segundos. O 3781, quebrado, não coincide com o de ninguém
  dias:{ A:1, B:2, C:4, D:null, E:null, F:null, l:1, q:3, x:5, g:6 },
  sem:{}, // o que vale só para uma semana: { segunda-feira: { item: dia ou null } }
  km:{}, // distância escolhida para a leve, a coringa e a longa
  tempo:null, foco:null, poupar:[], equip:'completa', slots:{}, faixa:{}, desc:{}, ex:{},
  carga:false, // anotar o peso de cada série; desligado, o treino pede só as repetições
  perfil:null, plano:'ideal', kcal:0, prot:null, refs:4, fora:[], itens:{}, alim:{}, pratos:{}, sup:{ fora:[], meus:{} },
  horas:{ cafe:420, almoco:780, lanche:990, jantar:1200, treino:720, corrida:1140, longao:480 },
};
export const MUSCULOS = { quad:'Quadríceps', post:'Posterior', glut:'Glúteo', pant:'Panturrilha', canela:'Canela', peito:'Peito', costas:'Costas', ombro:'Ombro', ombrot:'Ombro de trás', bic:'Bíceps', tri:'Tríceps', abd:'Abdômen' };
export const EQUIP = { completa:'Academia completa', halteres:'Só halteres e banco', corpo:'Em casa, sem equipamento' };
export const CABE = { completa:['barra','maq','polia','hal','corpo'], halteres:['hal','corpo'], corpo:['corpo'] };
export const PARTE_CORPO = { joelho:'Joelho', ombro:'Ombro', lombar:'Lombar', punho:'Punho' };
export const FOCOS = { peito:['Peito',['peito']], costas:['Costas',['costas']], ombro:['Ombro',['ombro','ombrot']], braco:['Braço',['bic','tri']], perna:['Coxa',['quad','post']], gluteo:['Glúteo',['glut']], abdomen:['Abdômen',['abd']] };
export const PARENTE = { quad:['glut','post'], post:['glut','quad'], glut:['post','quad'], pant:['canela','post'], canela:['pant'], peito:['tri','ombro'], costas:['ombrot','bic'], ombro:['ombrot','peito'], ombrot:['costas','ombro'], bic:['costas'], tri:['peito'], abd:['glut'] };
export const APARELHO = { barra:'barra', maq:'máquina', polia:'polia', hal:'halteres', corpo:'peso do corpo' };
// Letras possíveis. O plano usa A, B e C, e a pessoa pode somar D e E, curtos e só de superiores. A F só existe em registros antigos.
// Registros antigos podem ter a letra D, do treino extra que saiu do plano: o nome continua valendo.
export const LETRAS = ['A','B','C','D','E','F'];
export const letrasDe = c => [...Object.keys(T.TREINOS), ...Object.keys(T.EXTRAS).filter(t => c.dias[t] !== null || Object.values(c.sem || {}).some(s => s[t] != null))];
// Dias de uma semana: os de sempre, com o que a pessoa mudou só naquela. seg: a segunda-feira, AAAA-MM-DD.
export const diasDaSemana = (c, seg) => ({ ...c.dias, ...(c.sem?.[seg] || {}) });
export const nomeTreino = t => `Musculação ${t}`;
// Corridas da semana. A coringa é opcional e não entra na soma dos quilômetros.
export const CORRIDAS = { l:'Corrida leve', q:'Corrida forte', x:'Corrida coringa', g:'Corrida longa' };
// Faixa de repetições em texto: "8 a 12", ou só "8" quando a meta é um número fixo.
export const faixaTxt = E => E.r[0] === E.r[1] ? `${E.r[0]}` : E.r.join(' a ');
// Nome da seção da academia onde o bloco acontece.
const PERNA = ['quad','post','glut','pant','canela'];
export function secao(EX, ex) {
  const q = new Set(ex.map(e => EX[e].q)); if (q.size > 1) q.delete('corpo');
  if (q.has('barra')) return 'Barra livre'; if (q.has('hal')) return 'Banco e halteres'; if (q.has('polia')) return 'Polias';
  if (q.has('maq')) return PERNA.includes(EX[ex.find(e => EX[e].q === 'maq')].m) ? 'Aparelhos de perna' : 'Aparelhos de superiores';
  return 'Colchonete';
}
export const DIAS = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];

// Nomes digitados pelo usuário entram direto nas telas, então perdem qualquer marcação aqui.
export const limpo = (s, n = 44) => String(s ?? '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const num = (x, a, b, p) => { const n = Number(x); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : p; };

// ---------- treino ----------
// Minutos do treino: 5 de aquecimento, cerca de 53 s por série com a troca de exercício, e o descanso.
// Série feita um lado por vez leva mais 40 s, que é o tempo da outra perna ou do outro braço.
const LADO = 40, serieSeg = e => 160/3 + (T.EX[e]?.uni && !T.EX[e].alt ? LADO : 0);
export const duracao = (tri, v = 3) => 5 + tri.reduce((a, x) => a + voltas(x, v)*(x.ex.reduce((s, e) => s + serieSeg(e), 0) + x.desc), 0)/60;
export const voltas = (x, v) => Math.max(1, v + (x.dv || 0));
// Encaixa o treino no tempo: primeiro tira descanso dos blocos do fim, depois séries do fim para o começo, e só então corta bloco.
export function encaixar(tri, alvo, v = 3) {
  let t = tri.map(x => ({ ...x, dv:0 })); const cabe = () => duracao(t, v) <= alvo + .5;
  for (let i = t.length-1; i > 0 && !cabe(); i--) t[i].desc = Math.max(45, t[i].desc - 15);
  for (let i = t.length-1; i >= 0 && !cabe(); i--) if (v > 2) t[i].dv = -1;
  while (!cabe() && t.length > 1) t.pop();
  for (const x of t) if (x.dv < 0) { x.dv = 0; if (!cabe()) x.dv = -1; }
  if (t.length === tri.length) for (const x of t) { if (x.ex.every(e => T.EX[e]?.aq)) continue; if (x.dv) break; x.dv = 1; if (!cabe()) { x.dv = 0; break; } }
  return t;
}
export const serve = (E, c) => CABE[c.equip].includes(E.q) && !E.x.some(x => c.poupar.includes(x));
// Trocas para um exercício, da melhor para a pior, com o motivo. tri: os outros do mesmo bloco · treino: todos do mesmo dia.
export function candidatos(EX, de, c, { tri = [], treino = [], musculos = [EX[de].m] } = {}) {
  const O = EX[de], perto = new Set(tri.map(e => EX[e].q)), ja = new Set(treino);
  return Object.entries(EX).filter(([k, E]) => k !== de && !E.aq && !ja.has(k) && musculos.includes(E.m) && serve(E, c)).map(([k, E]) => {
    const briga = tri.find(e => EX[e].m === E.m), cansa = tri.find(e => E.s.includes(EX[e].m) || EX[e].s.includes(E.m));
    let n = 10; const pq = [];
    if (E.c === O.c) n += 4; else pq.push(E.c ? 'mais pesado para o corpo todo' : 'mais isolado');
    n += E.s.filter(x => O.s.includes(x)).length + (E.s[0] && E.s[0] === O.s[0] ? 1 : 0);
    if (perto.has(E.q)) { n += 2; pq.push(`fica perto: também usa ${APARELHO[E.q]}`); } else if (E.q === O.q) n += 1;
    if (O.uni && E.uni) n += 2;
    const livre = E.q === 'corpo' || E.u === 's';
    if (livre && (E.m !== O.m || (c.equip === 'completa' && O.q !== 'corpo'))) n -= 4;
    if (E.u === 's' && O.u !== 's') n -= 3;
    if (E.m !== O.m && !livre) n += 2;
    if (briga) { n -= 8; pq.unshift(`disputa o mesmo músculo com ${EX[briga].n.toLowerCase()}`); }
    else if (cansa) { n -= 2; pq.unshift(`cansa um pouco ${EX[cansa].n.toLowerCase()}`); }
    return { e:k, n, pq:pq[0] || 'mesmo músculo, mesmo tipo de esforço' };
  }).sort((a, b) => b.n - a.n);
}
// Lista para a tela: mesmo músculo e, se houver poucas opções, os músculos vizinhos no fim.
export function opcoesTroca(EX, de, c, ctx, n = 8) {
  const l = candidatos(EX, de, c, ctx); if (l.length < 3) l.push(...candidatos(EX, de, c, { ...ctx, musculos:PARENTE[EX[de].m] || [] }).slice(0, 3).map(x => ({ ...x, pq:`trabalha mais ${MUSCULOS[EX[x.e].m].toLowerCase()}` })));
  return l.slice(0, n);
}
export function melhorTroca(EX, de, c, ctx) {
  const O = EX[de];
  for (const ms of [[O.m], PARENTE[O.m] || [], ['abd']]) { const x = candidatos(EX, de, c, { ...ctx, musculos:ms })[0]; if (x) return x.e; }
  return null;
}
// Último recurso para um exercício proibido: outro que a pessoa possa fazer. Treino de superiores só ganha um de perna, isolado, se não sobrar mais nada; a D e a E, nunca.
const qualquerUm = (EX, de, c, ctx, semPerna) => { const l = candidatos(EX, de, c, { ...ctx, musculos:Object.keys(MUSCULOS) }), cima = l.find(x => !PERNA.includes(EX[x.e].m)); return (PERNA.includes(EX[de].m) ? l[0] : cima || (semPerna ? null : l.find(x => !EX[x.e].c) || l[0]))?.e; };
const outros = (tri, j) => tri.ex.filter((_, k) => k !== j), doTreino = t => t.tri.flatMap(x => x.ex);
function montarTreinos(EX, c) {
  const TODOS = { ...T.TREINOS, ...T.EXTRAS }, BASE = Object.fromEntries(letrasDe(c).map(t => [t, TODOS[t]])), L = Object.keys(BASE), W = structuredClone(BASE), chave = (t, i, j) => `${t}-${i}-${j}`, extra = t => !!T.EXTRAS[t];
  // 1. foco: troca isolados de músculos pequenos, um por treino. D e E nunca recebem perna, e não mudam a conta que decide a troca em A, B e C.
  if (c.foco) {
    const ms = FOCOS[c.foco][1], quantos = (m, t0) => L.filter(t => extra(t0) || !extra(t)).reduce((s, t) => s + doTreino(W[t]).filter(e => EX[e].m === m).length, 0);
    for (const t of L) {
      if (extra(t) && ms.some(m => PERNA.includes(m))) continue;
      const vit = []; W[t].tri.forEach((x, i) => x.ex.forEach((e, j) => { const E = EX[e]; if (!E.c && !ms.includes(E.m) && !PERNA.includes(E.m) && !c.slots[chave(t,i,j)] && quantos(E.m, t) > 1) vit.push([i, j, e, quantos(E.m, t)]); }));
      vit.sort((a, b) => b[3] - a[3]);
      for (const [i, j, e] of vit) {
        const x = candidatos(EX, e, c, { tri:outros(W[t].tri[i], j), treino:doTreino(W[t]), musculos:ms }).find(k => !k.pq.startsWith('disputa'));
        if (x) { W[t].tri[i].ex[j] = x.e; break; }
      }
    }
  }
  // 2. trocas feitas à mão
  for (const [k, e] of Object.entries(c.slots)) { const [t, i, j] = k.split('-'); if (W[t]?.tri[i]?.ex[j] && EX[e]) W[t].tri[i].ex[j] = e; }
  // 3. nada que force a parte poupada nem use aparelho que não existe
  for (const t of L) W[t].tri.forEach(x => x.ex.forEach((e, j) => { if (!serve(EX[e], c)) { const ctx = { tri:outros(x, j), treino:doTreino(W[t]) }; x.ex[j] = melhorTroca(EX, e, c, ctx) || qualquerUm(EX, e, c, ctx, extra(t)) || e; } }));
  for (const t of L) {
    const w = W[t], b = BASE[t]; w.n = nomeTreino(t); w.mudou = false;
    w.tri.forEach((x, i) => {
      x.dv = 0; if (c.desc[`${t}-${i}`]) x.desc = num(c.desc[`${t}-${i}`], 20, 240, x.desc);
      if (x.ex.join() !== b.tri[i].ex.join()) { w.mudou = true; x.n = secao(EX, x.ex); }
    });
    // D e E são curtos de propósito: o tempo escolhido pode encurtar os dois, nunca esticar.
    if (c.tempo) w.tri = encaixar(w.tri, extra(t) ? Math.min(c.tempo, duracao(w.tri)) : c.tempo);
    w.min = w.tri.some((x, i) => x.dv || x.desc !== b.tri[i].desc) || w.tri.length !== b.tri.length ? Math.round(duracao(w.tri)) : b.min;
    const conta = l => l.flatMap(x => x.ex).map(e => EX[e].m).sort().join(), igual = conta(w.tri) === conta(b.tri);
    if (w.mudou && !igual) { const p = {}; w.tri.forEach(x => x.ex.forEach(e => { p[EX[e].m] = (p[EX[e].m] || 0) + (EX[e].c ? 1.5 : 1); })); w.foco = juntar(Object.entries(p).filter(x => x[0] !== 'abd' || x[1] > 2).sort((a, z) => z[1]-a[1]).slice(0,3).map(x => MUSCULOS[x[0]].toLowerCase())); w.foco = w.foco[0].toUpperCase() + w.foco.slice(1); }
    w.dia = c.dias[t] === null ? 'Sem dia' : DIAS[c.dias[t]]; w.rir ??= 2;
  }
  return W;
}
export const juntar = l => l.length < 2 ? l.join('') : l.slice(0,-1).join(', ') + ' e ' + l.at(-1);
// Séries por músculo na semana: principal conta 1, ajudante conta meia, aquecimento não conta.
export function series(P, c) {
  const s = Object.fromEntries(Object.keys(MUSCULOS).map(k => [k, 0]));
  for (const t in P.TREINOS) if (c.dias[t] !== null) for (const x of P.TREINOS[t].tri) for (const e of x.ex) { const E = P.EX[e], v = voltas(x, 3); if (E.aq) continue; s[E.m] += v; E.s.forEach(m => { s[m] += v/2; }); }
  return s;
}

// ---------- corrida ----------
// Fórmula de Daniels e Gilbert: do tempo em uma distância para os tempos equivalentes em outras.
const vdot = (km, seg) => { const t = seg/60, v = km*1000/t; return (-4.6 + .182258*v + .000104*v*v)/(.8 + .1894393*Math.exp(-.012778*t) + .2989558*Math.exp(-.1932605*t)); };
export function previsao(km, marca) {
  const [k, s] = marca[5] ? [5, marca[5]] : [10, marca[10]], alvo = vdot(k, s); let a = 120*km, b = 900*km;
  for (let i = 0; i < 50; i++) { const m = (a+b)/2; if (vdot(km, m) > alvo) a = m; else b = m; }
  return a;
}
// Ninguém colocou tempo ainda: os ritmos saem do exemplo, e as telas avisam.
export const semTempos = c => JSON.stringify(c.marca) === JSON.stringify(PADRAO.marca);
const r5 = x => Math.round(x/5)*5;
function montarRitmos(c) {
  const p = previsao(5, c.marca)/5;
  const R = structuredClone(T.RITMOS), f = (a, b) => [r5(p*a), r5(p*b)];
  R.leve.f = f(1.25, 1.4); R.ritmo.f = f(1.057, 1.116); R.forte.f = f(.967, 1.012);
  R.teste.f = f(.985, 1.012);
  if (c.marca[10]) { const m = c.marca[10]/10; R.leve.d = R.leve.f[0] > m ? T.RITMOS.leve.d : 'Dá para conversar em frases inteiras. Mais lento do que parece certo, de propósito.'; }
  else R.leve.d = 'Dá para conversar em frases inteiras. Mais lento do que parece certo, de propósito.';
  return R;
}
// O volume muda a leve, a coringa e a longa. A forte e o teste de 5 km ficam como estão. Sem dia marcado, a corrida sai da semana.
function montarSemanas(c) {
  const meio = x => Math.round(x*2)/2, v = c.volume/100, tem = k => c.dias[k] !== null || Object.values(c.sem).some(s => s[k] != null), da = i => dia(Date.parse(c.inicio || T.INICIO) + i*SEM);
  // Distância escolhida pela pessoa: fixa, ou crescendo meio quilômetro por semana até o teto. A semana do teste de 5 km fica como está.
  const escolhida = (e, seg) => e.ate ? Math.min(e.ate, e.km + Math.max(0, Math.round((Date.parse(seg) - Date.parse(e.desde))/SEM))/2) : e.km;
  const aj = (w, seg) => { w = structuredClone(w); const teste = !!w.g?.teste; for (const k of ['l','x','g']) if (w[k] && !w[k].teste) w[k].km = !teste && c.km[k] ? escolhida(c.km[k], seg) : meio(w[k].km*v); for (const k of ['l','q','x','g']) if (!tem(k)) w[k] = null; return w; };
  return { SEMANAS:T.SEMANAS.map((w, i) => aj(w, da(i))), ZERO:aj(T.ZERO, da(-1)), MANUTENCAO:aj(T.MANUTENCAO, da(T.SEMANAS.length)) };
}
const SEM = 7*864e5, seg = s => { const t = Date.parse(s); return t - (new Date(t).getUTCDay()+6)%7*864e5; }, dia = t => new Date(t).toISOString().slice(0,10);
export const segundaDe = s => dia(seg(s));
// Segunda em que o bloco começa para quem abre o app pela primeira vez: a do plano aprovado, se ainda não passou da primeira semana.
// Depois disso, a desta semana; de sexta a domingo, a da semana seguinte.
export function inicioPara(hoje) { const s = seg(hoje), i = Date.parse(T.INICIO); if (s <= i) return T.INICIO; return dia((Date.parse(hoje) - s)/864e5 >= 4 ? s + SEM : s); }
// A semana do bloco como vai acontecer, com a distância ou a falta que valem só para ela.
export function semanaReal(c, w, seg) { const s = c.sem[seg]; if (!s || w.g?.teste) return w; const x = { ...w }; for (const k of ['l','q','x','g']) if (s[k] === null) x[k] = null; else if (s.km?.[k] && x[k]) x[k] = { ...x[k], km:s.km[k] }; return x; }
// Quilômetros da semana, sem a coringa.
export const kmSemana = w => (w.q?.km || 0) + (w.l?.km || 0) + (w.g?.km || 0);

// ---------- comida ----------
const REFS = { 4:['cafe','almoco','lanche','jantar'], 3:['cafe','almoco','jantar'] };
// Tipo de cada dia da semana, de domingo a sábado, para a média do gasto. A coringa é opcional e não conta.
const tiposSemana = c => [0,1,2,3,4,5,6].map(d => d === c.dias.g ? 'longo' : [...LETRAS, 'q','l'].some(k => c.dias[k] === d) ? 'treino' : 'descanso');
// Perfil com a conta liberada; null para quem não preencheu e para quem o app não calcula (menores, gestantes).
const comConta = c => c.perfil && !semConta(c.perfil) ? c.perfil : null;
export const minimoKcal = c => comConta(c) ? piso(c.perfil) : 1700;
export const planosDe = c => comConta(c) ? planos(T.PLANOS, c.perfil, tiposSemana(c)) : T.PLANOS;
function montarComida(c) {
  const A = { ...D.ALIMENTOS }, gr = { ...GRUPO };
  for (const [k, x] of Object.entries(c.alim)) { A[k] = { n:x.n, v:x.v, f:'seu', med:[100,'porção de 100 g','porções de 100 g'] }; gr[k] = x.g; }
  const pf0 = comConta(c), METAS = pf0 ? metas(pf0, tiposSemana(c)) : structuredClone(D.METAS), min = pf0 ? piso(pf0) : 0;
  for (const m of Object.values(METAS)) {
    if (c.prot) { m.c -= c.prot - m.p; m.p = c.prot; }
    const k = Math.max(c.kcal, min - m.kcal); // com perfil, o ajuste nunca passa do mínimo
    m.kcal += k; m.g = Math.round(m.g + k*.2/9); m.c = Math.max(60, Math.round(m.c + k*.8/4));
  }
  const lista = REFS[c.refs], PT = PARTES[c.refs], igual = !pf0 && !c.kcal && !c.prot && c.refs === 4, folga = c.refs === 3 ? 1.35 : 1, C = {};
  const grupo = a => gr[a], lim = a => LIMITE[a] || GRUPOS[gr[a]].f;
  for (const r of lista) {
    const base = [...D.CARDAPIO[r], ...Object.entries(c.pratos).filter(([, x]) => x.ref === r).map(([id, x]) => ({ id, n:x.n, meu:true, i:x.i.filter(a => A[a]) }))];
    C[r] = base.map(o => {
      let mudou = !!o.meu, it = o.i.map((a, k) => [a, ...(o.f ? o.f[k] : lim(a))]);
      it = it.flatMap(x => {
        const t = c.itens[o.id]?.[x[0]]; let a = t && A[t] && !c.fora.includes(t) ? t : x[0];
        if (c.fora.includes(a)) a = Object.keys(A).filter(b => gr[b] === gr[a] && !A[b].opc && !c.fora.includes(b) && !o.i.includes(b)).sort((p, z) => longe(A[a], A[p]) - longe(A[a], A[z]))[0] || null;
        if (a === x[0]) return [x]; mudou = true; return a ? [[a, ...lim(a)]] : [];
      }).filter((x, k, l) => l.findIndex(y => y[0] === x[0]) === k);
      if (!it.length) return null;
      if (igual && !mudou) return o;
      if (folga > 1) it = it.map(x => [x[0], x[1], x[2], x[2] === x[3] ? x[3] : Math.ceil(x[3]*folga/x[1])*x[1]]);
      const q = {}; for (const pf of ['apertada','mediana','treino','descanso','longo']) q[pf] = porcao(pf0 ? limites(it, METAS[pf === 'descanso' || pf === 'longo' ? 'treino' : pf], D.METAS.treino, grupo) : it, pf, METAS, PT[r], A, grupo, q.treino);
      const i = it.map(x => x[0]), alvo = METAS.treino, t = soma(i, q.treino, A);
      const fraca = t[1] < alvo.p*PT[r][0]*.8 || Math.abs(t[0]/(4*alvo.p*PT[r][0] + 9*alvo.g*PT[r][1] + 4*alvo.c*PT[r][2]) - 1) > .12;
      // Troca de nome só quando o alimento do nome saiu do prato.
      const saiu = o.i.filter(a => !i.includes(a)), novo = !o.meu && saiu.some(a => A[a] && o.n.toLowerCase().includes(A[a].n.toLowerCase().split(' ')[a === 'frango' ? 2 : 0]));
      return { id:o.id, n:novo ? nomePrato(i, A, gr) : o.n, meu:o.meu, i, q, fraca };
    }).filter(Boolean);
    const boas = C[r].filter(o => !o.fraca || o.meu); if (boas.length) C[r] = boas; else C[r].forEach(o => { o.ruim = true; });
  }
  return { ALIMENTOS:A, METAS, CARDAPIO:C, GRUPOA:gr };
}
// Quanto dois alimentos diferem na proporção de proteína e carboidrato por caloria.
const longe = (a, b) => [1,3].reduce((s, j) => s + Math.abs(a.v[j]/(a.v[0] || 1) - b.v[j]/(b.v[0] || 1)), 0);
const nomePrato = (i, A, gr) => { const p = ['carne','po','leite','carbo','pao','cereal','grao','fruta'], l = [...i].sort((a, b) => p.indexOf(gr[a]) - p.indexOf(gr[b])).filter(a => p.includes(gr[a])).slice(0, 3).map(a => A[a].n.replace(/^Peito de /,'').replace(/ ((cozid|grelhad|assad)[oa](, sem (pele|gordura))?|em lata, escorrido|\(acém\).*|carioca cozido|branco cozido|inglesa cozida|de milho cozido|em flocos|inteiro)$/,'').toLowerCase()); const s = juntar(l); return s[0].toUpperCase() + s.slice(1); };

function montarSup(c) {
  if (semConta(c.perfil)) return []; // para menores e gestantes, suplemento é assunto do médico
  return [...T.SUPLEMENTOS.filter(x => !c.sup.fora.includes(x.id)), ...Object.entries(c.sup.meus).map(([id, x]) => ({ id, n:x.n, q:x.q || 'Conforme o rótulo', v:'Incluído por você', d:'Confira no rótulo a dose e se há cafeína somada à do shot e do café.' }))];
}

// Quanto cada treino cansa a perna, de 0 a 4. Serve para não pôr perna pesada na véspera da corrida forte e da longa.
export const pernaDe = (T, EX) => Object.fromEntries(Object.entries(T).map(([t, w]) => [t, Math.min(4, Math.round(w.tri.flatMap(x => x.ex).reduce((s, e) => s + (['quad','post','glut'].includes(EX[e]?.m) ? (EX[e].c ? 1.5 : .5) : 0), 0)))]));

// ---------- tudo junto ----------
// Deixa os ajustes sempre em um formato válido, venham do app ou de uma cópia antiga.
// Ajustes da versão antiga, que girava em torno de uma prova. O que é da pessoa continua: comida, perfil, horários, tempos de corrida,
// dores, equipamento e tempo por treino. O que valia só para os treinos antigos sai, e entra o plano de 6 semanas.
export const eAntigo = x => !!x && typeof x === 'object' && 'prova' in x;
function converter({ prova, km, dfixo, ...x }) {
  return { ...x, inicio:T.INICIO, dias:{ ...PADRAO.dias, g:x.dias?.g === 0 ? 0 : 6 }, foco:null, slots:{}, faixa:{}, desc:{}, horas:{ ...x.horas, ...(x.horas?.longao === 420 ? { longao:PADRAO.horas.longao } : {}) } };
}
export function arrumar(x = {}) {
  if (eAntigo(x)) x = converter(x);
  // Treino montado no antigo questionário não existe mais: quem tinha um volta para os treinos e os dias do plano.
  if (x.prog && typeof x.prog === 'object') x = { ...x, dias:{ ...PADRAO.dias, ...Object.fromEntries(['l','q','x','g'].filter(k => x.dias && k in x.dias).map(k => [k, x.dias[k]])) }, slots:{}, faixa:{}, desc:{} };
  const c = structuredClone(PADRAO), o = (v, k) => v && typeof v === 'object' ? v : k, dow = (v, p) => v === null ? null : Number.isInteger(v) && v >= 0 && v <= 6 ? v : p;
  if (/^\d{4}-\d\d-\d\d$/.test(x.inicio) && !Number.isNaN(Date.parse(x.inicio))) c.inicio = segundaDe(x.inicio);
  const m5 = num(x.marca?.[5], 780, 3600, null), m10 = num(x.marca?.[10], 1620, 7800, null);
  if (x.marca && (m5 || m10)) { c.marca = {}; if (x.marca[5] && m5) c.marca[5] = m5; if (x.marca[10] && m10) c.marca[10] = m10; if (!c.marca[5] && !c.marca[10]) c.marca = structuredClone(PADRAO.marca); }
  c.volume = num(x.volume, 60, 120, 100);
  for (const k in c.dias) if (x.dias && k in x.dias) c.dias[k] = dow(x.dias[k], c.dias[k]);
  c.tempo = x.tempo ? num(x.tempo, 15, 75, null) : null;
  c.foco = FOCOS[x.foco] ? x.foco : null; c.poupar = Object.keys(PARTE_CORPO).filter(k => x.poupar?.includes?.(k)); if (EQUIP[x.equip]) c.equip = x.equip; c.carga = x.carga === true;
  for (const [k, e] of Object.entries(o(x.ex, {}))) if (/^m\d+$/.test(k) && MUSCULOS[e.m] && limpo(e.n)) {
    const a = num(e.r?.[0], 1, 120, 8);
    c.ex[k] = { n:limpo(e.n), r:[a, num(e.r?.[1], a, 180, a+4)], p:num(e.p, 0, 20, 2), u:['kg','hal','corpo','s'].includes(e.u) ? e.u : 'kg', d:limpo(e.d, 240) || 'Exercício que você cadastrou.', m:e.m, s:(e.s || []).filter?.(s => MUSCULOS[s] && s !== e.m) || [], q:APARELHO[e.q] ? e.q : 'maq', c:e.c ? 1 : 0, x:(e.x || []).filter?.(s => PARTE_CORPO[s]) || [], meu:1 };
  }
  const EX = { ...T.EX, ...c.ex };
  c.dias.F = null;
  // Duas corridas no mesmo dia não existem: a coringa é a que cede.
  if (['l','q','g'].some(k => c.dias[k] === c.dias.x)) c.dias.x = null;
  // O que vale só para uma semana: guarda as 8 mais novas e só o que é diferente dos dias de sempre.
  for (const [k, s] of Object.entries(o(x.sem, {})).sort().slice(-8)) if (/^\d{4}-\d\d-\d\d$/.test(k) && !Number.isNaN(Date.parse(k)) && segundaDe(k) === k && s && typeof s === 'object') { const u = {}; for (const i in c.dias) if (i in s && dow(s[i], undefined) !== undefined && s[i] !== c.dias[i]) u[i] = s[i]; const m = Object.fromEntries(['l','x','g'].filter(i => typeof s.km?.[i] === 'number' && s.km[i] >= 1 && s.km[i] <= 30).map(i => [i, s.km[i]])); if (Object.keys(m).length) u.km = m; if (Object.keys(u).length) c.sem[k] = u; }
  for (const [seg, s] of Object.entries(c.sem)) for (const L of [LETRAS, ['l','q','g','x']]) for (let volta = 0; volta < 8; volta++) { const d = { ...c.dias, ...s }, a = L.find((k, i) => d[k] != null && L.slice(i+1).some(z => d[z] === d[k])); if (!a) break; const b = L.find(z => z !== a && d[z] === d[a]), sai = [a, b].find(k => k in s && s[k] !== null); if (!sai) { s[b] = null; continue; } delete s[sai]; }
  for (const k of Object.keys(c.sem)) if (!Object.keys(c.sem[k]).length) delete c.sem[k];
  for (const k of ['l','x','g']) { const e = x.km?.[k], ok = v => typeof v === 'number' && v >= 1 && v <= 30; if (ok(e?.km)) c.km[k] = { km:e.km, ...(ok(e.ate) && e.ate > e.km && /^\d{4}-\d\d-\d\d$/.test(e.desde) && !Number.isNaN(Date.parse(e.desde)) ? { ate:e.ate, desde:segundaDe(e.desde) } : {}) }; }
  for (const [k, e] of Object.entries(o(x.slots, {}))) if (/^[A-F]-\d-\d$/.test(k) && EX[e]) c.slots[k] = e;
  for (const [k, f] of Object.entries(o(x.faixa, {}))) if (EX[k]) { const a = num(f.r?.[0], 1, 120, EX[k].r[0]); c.faixa[k] = { r:[a, num(f.r?.[1], a, 180, EX[k].r[1])], p:num(f.p, 0, 20, EX[k].p) }; }
  for (const [k, s] of Object.entries(o(x.desc, {}))) if (/^[A-F]-\d$/.test(k)) c.desc[k] = num(s, 20, 240, 90);
  c.perfil = lerPerfil(x.perfil);
  if (T.PLANOS[x.plano]) c.plano = x.plano; if (comConta(c) && semCorte(c.perfil) && c.plano === 'apertada') c.plano = 'ideal';
  c.kcal = Math.round(num(x.kcal, comConta(c) && semCorte(c.perfil) ? 0 : -400, 600, 0)); c.prot = x.prot ? Math.round(num(x.prot, ...(comConta(c) ? faixaProt(c.perfil) : [90, 240]), 170)) : null; c.refs = x.refs === 3 ? 3 : 4;
  for (const [k, a] of Object.entries(o(x.alim, {}))) if (/^m\d+$/.test(k) && GRUPOS[a.g] && Array.isArray(a.v) && limpo(a.n)) c.alim[k] = { n:limpo(a.n), g:a.g, v:[0,1,2,3].map(i => num(a.v[i], 0, i ? 100 : 900, 0)) };
  const A = { ...D.ALIMENTOS, ...c.alim };
  c.fora = [...new Set(Array.isArray(x.fora) ? x.fora : [])].filter(a => A[a]);
  for (const [k, t] of Object.entries(o(x.itens, {}))) if (/^\w{1,12}$/.test(k)) { const u = Object.fromEntries(Object.entries(o(t, {})).filter(([a, b]) => A[a] && A[b])); if (Object.keys(u).length) c.itens[k] = u; }
  for (const [k, p] of Object.entries(o(x.pratos, {}))) if (/^m\d+$/.test(k) && REFS[4].includes(p.ref) && Array.isArray(p.i) && limpo(p.n)) { const i = [...new Set(p.i)].filter(a => A[a]).slice(0, 8); if (i.length) c.pratos[k] = { ref:p.ref, n:limpo(p.n), i }; }
  c.sup.fora = (Array.isArray(x.sup?.fora) ? x.sup.fora : []).filter(i => T.SUPLEMENTOS.some(s => s.id === i));
  for (const [k, s] of Object.entries(o(x.sup?.meus, {}))) if (/^m\d+$/.test(k) && limpo(s.n)) c.sup.meus[k] = { n:limpo(s.n), q:limpo(s.q, 80) };
  for (const k in c.horas) c.horas[k] = Math.round(num(x.horas?.[k], 0, 1439, c.horas[k]));
  return c;
}
export function montar(c) {
  const E = Object.fromEntries(Object.entries({ ...T.EX, ...c.ex }).map(([k, e]) => [k, { ...e, ...(T.FAIXAS[k] ? { r:T.FAIXAS[k] } : {}), ...c.faixa[k] }]));
  const P = { EX:E, RITMOS:montarRitmos(c), ...montarSemanas(c), ...montarComida(c), SUPLEMENTOS:montarSup(c), PLANOS:planosDe(c), REFS:REFS[c.refs] };
  P.TREINOS = montarTreinos(E, c); return P;
}
export let C, EX, TREINOS, RITMOS, SEMANAS, ZERO, MANUTENCAO, ALIMENTOS, METAS, CARDAPIO, GRUPOA, SUPLEMENTOS, REFS_DIA, PLANOS, SEMCONTA;
export function aplicar(x) { C = arrumar(x); const P = montar(C); ({ EX, TREINOS, RITMOS, SEMANAS, ZERO, MANUTENCAO, ALIMENTOS, METAS, CARDAPIO, GRUPOA, SUPLEMENTOS, PLANOS, REFS:REFS_DIA } = P); SEMCONTA = semConta(C.perfil); return P; }
aplicar(PADRAO);
export { AQUECER, BASE, ESTUDOS, BLOCOS, INICIO } from './dados-treino.js';
export { GRUPOS } from './porcoes.js';
export { semConta } from './perfil.js';
