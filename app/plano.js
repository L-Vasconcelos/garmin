// Plano em uso = plano base (dados-*.js) + ajustes do usuário.
// As telas importam EX, TREINOS, RITMOS... daqui. aplicar() troca os valores e todo mundo enxerga o novo plano.
import * as T from './dados-treino.js';
import * as D from './dados-dieta.js';
import { PARTES, GRUPOS, GRUPO, LIMITE, porcao, soma } from './porcoes.js';
import { lerPerfil, semConta, semCorte, metas, planos, piso, faixaProt, limites } from './perfil.js';

export const PADRAO = {
  prova:'2027-01-30', inicio:null, km:10, marca:{ 5:1680, 10:4080 }, volume:100,
  dias:{ A:1, B:3, C:5, D:4, E:null, F:null, q:2, l:4, g:6 }, dfixo:false,
  prog:null, tempo:null, foco:null, poupar:[], equip:'completa', slots:{}, faixa:{}, desc:{}, ex:{},
  perfil:null, plano:'ideal', kcal:0, prot:null, refs:4, fora:[], itens:{}, alim:{}, pratos:{}, sup:{ fora:[], meus:{} },
  horas:{ cafe:420, almoco:780, lanche:990, jantar:1200, treino:720, corrida:1140, longao:420 },
};
export const MUSCULOS = { quad:'Quadríceps', post:'Posterior', glut:'Glúteo', pant:'Panturrilha', peito:'Peito', costas:'Costas', ombro:'Ombro', ombrot:'Ombro de trás', bic:'Bíceps', tri:'Tríceps', abd:'Abdômen' };
export const EQUIP = { completa:'Academia completa', halteres:'Só halteres e banco', corpo:'Em casa, sem equipamento' };
export const CABE = { completa:['barra','maq','polia','hal','corpo'], halteres:['hal','corpo'], corpo:['corpo'] };
export const PARTE_CORPO = { joelho:'Joelho', ombro:'Ombro', lombar:'Lombar', punho:'Punho' };
export const FOCOS = { peito:['Peito',['peito']], costas:['Costas',['costas']], ombro:['Ombro',['ombro','ombrot']], braco:['Braço',['bic','tri']], perna:['Coxa',['quad','post']], gluteo:['Glúteo',['glut']], abdomen:['Abdômen',['abd']] };
export const PARENTE = { quad:['glut','post'], post:['glut','quad'], glut:['post','quad'], pant:['post'], peito:['tri','ombro'], costas:['ombrot','bic'], ombro:['ombrot','peito'], ombrot:['costas','ombro'], bic:['costas'], tri:['peito'], abd:['glut'] };
export const APARELHO = { barra:'barra', maq:'máquina', polia:'polia', hal:'halteres', corpo:'peso do corpo' };
// Letras possíveis. O plano original usa A a D (D opcional); um treino montado no questionário usa de A até a sexta.
export const LETRAS = ['A','B','C','D','E','F'];
export const letrasDe = c => c.prog ? Object.keys(c.prog.T) : LETRAS.slice(0, 4);
// Um bloco tem de 1 a 3 exercícios feitos em sequência, volta após volta.
export const bloco = x => ({ 1:'Exercício', 2:'Dupla', 3:'Trinca' })[x.ex.length] || 'Bloco';
export const DIAS = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];

// Nomes digitados pelo usuário (ou pelo assistente) entram direto nas telas, então perdem qualquer marcação aqui.
export const limpo = (s, n = 44) => String(s ?? '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const num = (x, a, b, p) => { const n = Number(x); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : p; };

// ---------- treino ----------
export const duracao = (tri, v = 3) => 5 + tri.reduce((a, x) => a + voltas(x, v)*(x.ex.length*160/3 + x.desc), 0)/60;
export const voltas = (x, v) => Math.max(1, v + (x.dv || 0));
// Encaixa o treino no tempo: primeiro tira descanso das trincas leves, depois voltas do fim para o começo, e só então corta trinca.
export function encaixar(tri, alvo, v = 3) {
  let t = tri.map(x => ({ ...x, dv:0 })); const cabe = () => duracao(t, v) <= alvo + .5;
  for (let i = t.length-1; i > 0 && !cabe(); i--) t[i].desc = Math.max(45, t[i].desc - 15);
  for (let i = t.length-1; i >= 0 && !cabe(); i--) if (v > 2) t[i].dv = -1;
  while (!cabe() && t.length > 1) t.pop();
  for (const x of t) if (x.dv < 0) { x.dv = 0; if (!cabe()) x.dv = -1; }
  if (t.length === tri.length) for (const x of t) { if (x.dv) break; x.dv = 1; if (!cabe()) { x.dv = 0; break; } }
  return t;
}
export const serve = (E, c) => CABE[c.equip].includes(E.q) && !E.x.some(x => c.poupar.includes(x));
// Trocas para um exercício, da melhor para a pior, com o motivo. tri: os outros dois da trinca · treino: todos do mesmo dia.
export function candidatos(EX, de, c, { tri = [], treino = [], musculos = [EX[de].m] } = {}) {
  const O = EX[de], perto = new Set(tri.map(e => EX[e].q)), ja = new Set(treino);
  return Object.entries(EX).filter(([k, E]) => k !== de && !ja.has(k) && musculos.includes(E.m) && serve(E, c)).map(([k, E]) => {
    const briga = tri.find(e => EX[e].m === E.m), cansa = tri.find(e => E.s.includes(EX[e].m) || EX[e].s.includes(E.m));
    let n = 10; const pq = [];
    if (E.c === O.c) n += 4; else pq.push(E.c ? 'mais pesado para o corpo todo' : 'mais isolado');
    n += E.s.filter(x => O.s.includes(x)).length + (E.s[0] && E.s[0] === O.s[0] ? 1 : 0);
    if (perto.has(E.q)) { n += 2; pq.push(`fica perto: também usa ${APARELHO[E.q]}`); } else if (E.q === O.q) n += 1;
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
const outros = (tri, j) => tri.ex.filter((_, k) => k !== j), doTreino = t => t.tri.flatMap(x => x.ex);
function montarTreinos(EX, c) {
  const BASE = c.prog ? c.prog.T : T.TREINOS, L = Object.keys(BASE), fixos = c.prog ? L : L.slice(0,3), W = structuredClone(BASE), chave = (t, i, j) => `${t}-${i}-${j}`;
  // 1. foco: troca isolados de músculos pequenos, um por treino
  if (c.foco) {
    const ms = FOCOS[c.foco][1], quantos = m => fixos.reduce((s, t) => s + doTreino(W[t]).filter(e => EX[e].m === m).length, 0);
    for (const t of fixos) {
      const vit = []; W[t].tri.forEach((x, i) => x.ex.forEach((e, j) => { const E = EX[e]; if (!E.c && !ms.includes(E.m) && !['quad','post','glut','pant'].includes(E.m) && !c.slots[chave(t,i,j)] && quantos(E.m) > 1) vit.push([i, j, e, quantos(E.m)]); }));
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
  for (const t of L) W[t].tri.forEach(x => x.ex.forEach((e, j) => { if (!serve(EX[e], c)) x.ex[j] = melhorTroca(EX, e, c, { tri:outros(x, j), treino:doTreino(W[t]) }) || e; }));
  for (const t of L) {
    const w = W[t], b = BASE[t], extra = !c.prog && t === 'D'; w.mudou = false;
    w.tri.forEach((x, i) => {
      x.dv = c.prog ? x.dv || 0 : 0; if (c.desc[`${t}-${i}`]) x.desc = num(c.desc[`${t}-${i}`], 20, 240, x.desc);
      if (x.ex.join() !== b.tri[i].ex.join()) { w.mudou = true; x.onde = juntar([...new Set(x.ex.map(e => APARELHO[EX[e].q]))]); }
    });
    if (c.tempo && !extra) w.tri = encaixar(w.tri, c.tempo);
    w.min = w.tri.some((x, i) => x.dv || x.desc !== b.tri[i].desc) || w.tri.length !== b.tri.length ? Math.round(duracao(w.tri)) : b.min;
    const conta = l => l.flatMap(x => x.ex).map(e => EX[e].m).sort().join(), igual = conta(w.tri) === conta(b.tri);
    if (w.mudou && !igual) { const p = {}; w.tri.forEach(x => x.ex.forEach(e => { p[EX[e].m] = (p[EX[e].m] || 0) + (EX[e].c ? 1.5 : 1); })); w.foco = juntar(Object.entries(p).filter(x => x[0] !== 'abd' || x[1] > 2).sort((a, z) => z[1]-a[1]).slice(0,3).map(x => MUSCULOS[x[0]].toLowerCase())); w.foco = w.foco[0].toUpperCase() + w.foco.slice(1); }
    w.extra = extra && !c.dfixo; const d = c.dias[t];
    w.dia = d === null ? 'Sem dia' : w.extra ? `${DIAS[d]}, se sobrar energia` : DIAS[d];
    if (extra && c.dfixo) { w.n = 'Treino D'; w.foco = w.foco.replace(', opcional', ''); }
  }
  return W;
}
export const juntar = l => l.length < 2 ? l.join('') : l.slice(0,-1).join(', ') + ' e ' + l.at(-1);
// Séries por músculo na semana: principal conta 1, ajudante conta meia.
export function series(P, c) {
  const s = Object.fromEntries(Object.keys(MUSCULOS).map(k => [k, 0]));
  for (const t in P.TREINOS) if (c.dias[t] !== null && !P.TREINOS[t].extra) for (const x of P.TREINOS[t].tri) for (const e of x.ex) { const E = P.EX[e], v = voltas(x, 3); s[E.m] += v; E.s.forEach(m => { s[m] += v/2; }); }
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
const r5 = x => Math.round(x/5)*5;
function montarRitmos(c) {
  const p = previsao(5, c.marca)/5, eq = previsao(c.km, c.marca)/c.km, falta = c.marca[5] && c.marca[10] ? Math.max(0, c.marca[10]/previsao(10, c.marca) - 1) : 0;
  const R = structuredClone(T.RITMOS), f = (a, b) => [r5(p*a), r5(p*b)];
  R.leve.f = f(1.25, 1.4); R.ritmo.f = f(1.057, 1.116); R.forte.f = f(.967, 1.012);
  const peso = c.km >= 10 ? 1 : 0; R.prova.f = [r5(eq*(1 + .19*falta*peso)), r5(eq*(1 + Math.max(.03, .44*falta*peso)))];
  R.prova.d = `O ritmo que você quer sustentar nos ${numero(c.km)} km.`;
  if (c.marca[10]) { const m = c.marca[10]/10; R.leve.d = R.leve.f[0] > m ? T.RITMOS.leve.d : 'Dá para conversar em frases inteiras. Mais lento do que parece certo, de propósito.'; }
  else R.leve.d = 'Dá para conversar em frases inteiras. Mais lento do que parece certo, de propósito.';
  return R;
}
const numero = n => Number(n).toLocaleString('pt-BR', { maximumFractionDigits:1 });
export const PROVAS = { 5:[6,7,8,8,6,9,9,10,7], 10:null, 15:[8,9,10,11,9,13,14,15,10], 21.1:[9,10,12,13,10,15,16,18,12] };
function montarSemanas(c) {
  const meio = x => Math.round(x*2)/2, v = c.volume/100, lg = PROVAS[c.km];
  const aj = (w, i) => { w = structuredClone(w); if (!w.g.prova) w.g.km = meio((lg && i < 9 ? lg[i] : w.g.km)*v); else w.g.km = c.km; w.l = c.dias.l === null ? null : { ...w.l, km:meio(w.l.km*v) }; if (c.dias.q === null) w.q = null; return w; };
  const n = nSemanas(c), usa = CURTOS[n] || T.SEMANAS.map((_, i) => i+1), S = usa.map(i => aj(T.SEMANAS[i-1], i-1));
  if (n < 10) {
    if (!usa.includes(5)) { const i = usa.indexOf(6); if (i >= 0) S[i].nota = 'Mantenha ou suba a carga da semana passada.'; }
    // Com semanas a menos, o longão é encurtado se a semana crescer mais de 20%.
    let m = 0; for (const w of S) { if (w.g.prova) break; const t = kmSemana(w); if (m && t > m*1.2) w.g.km = Math.max(3, Math.floor((w.g.km - (t - m*1.2))*2 + 1e-6)/2); m = Math.max(m, kmSemana(w)); }
  }
  return { SEMANAS:S, ZERO:aj(T.SEMANAS[0], 0), MANUTENCAO:aj(T.MANUTENCAO, 99) };
}
// Quais semanas do plano completo ficam quando faltam menos de 10. Sempre começa pela adaptação, termina na semana da prova
// e, com 8 ou mais, mantém a descarga (5).
const CURTOS = { 1:[10], 2:[1,10], 3:[1,2,10], 4:[1,2,3,10], 5:[1,3,4,9,10], 6:[1,3,4,6,9,10], 7:[1,3,4,6,7,9,10], 8:[1,3,4,5,6,7,9,10], 9:[1,2,3,4,5,6,7,9,10] };
const SEM = 7*864e5, seg = s => { const t = Date.parse(s); return t - (new Date(t).getUTCDay()+6)%7*864e5; }, dia = t => new Date(t).toISOString().slice(0,10);
// Semanas entre o início do plano e a prova, contando as duas pontas.
export const nSemanas = c => c.inicio ? Math.max(1, Math.min(10, Math.round((seg(c.prova) - seg(c.inicio))/SEM) + 1)) : 10;
// Segunda em que o plano começa. De sexta a domingo fica para a semana seguinte, se ainda houver uma antes da prova.
export function inicioPara(prova, hoje) { const s = seg(hoje), tarde = (Date.parse(hoje) - s)/864e5 >= 4; return dia(tarde && s + SEM < seg(prova) ? s + SEM : s); }
// A data mudou: quem já passou da primeira semana continua de onde está; os outros começam agora.
export function inicioNovo(c, prova, hoje) { const i = c.inicio && Math.max(seg(c.inicio), seg(c.prova) - 9*SEM); return i && hoje <= c.prova && seg(hoje) > i ? dia(i) : inicioPara(prova, hoje); }
export const kmSemana = w => (w.q?.km || 0) + (w.l?.km || 0) + w.g.km;

// ---------- comida ----------
const REFS = { 4:['cafe','almoco','lanche','jantar'], 3:['cafe','almoco','jantar'] };
// Tipo de cada dia da semana, de domingo a sábado, para a média do gasto.
const tiposSemana = c => [0,1,2,3,4,5,6].map(d => d === c.dias.g ? 'longo' : [...LETRAS, 'q','l'].some(k => (k !== 'D' || c.dfixo) && c.dias[k] === d) ? 'treino' : 'descanso');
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

// ---------- treino montado ----------
export const OBJETIVOS = { gordura:'Perder gordura sem perder músculo', massa:'Ganhar massa muscular', forca:'Ficar mais forte', condic:'Condicionamento e resistência' };
export const NIVEIS = { ini:'Menos de 6 meses', int:'De 6 meses a 2 anos', av:'Mais de 2 anos' };
export const ESTILOS = { trinca:'Trincas', serie:'Séries tradicionais' };
// O treino gerado fica guardado inteiro, como foi aprovado na prévia. Aqui ele é conferido peça por peça.
function lerProg(x, EX) {
  if (!x || typeof x !== 'object' || !OBJETIVOS[x.obj] || !NIVEIS[x.nivel] || !ESTILOS[x.estilo] || !x.T || typeof x.T !== 'object') return null;
  const L = Object.keys(x.T); if (L.length < 2 || L.length > 6 || L.some((t, i) => t !== LETRAS[i])) return null;
  const T = {};
  for (const t of L) {
    const w = x.T[t], tri = (Array.isArray(w?.tri) ? w.tri : []).slice(0, 10).map(g => ({ n:limpo(g?.n, 60), desc:num(g?.desc, 20, 240, 90), onde:limpo(g?.onde, 80), ex:(Array.isArray(g?.ex) ? [...new Set(g.ex)] : []).filter(e => typeof e === 'string' && Object.hasOwn(EX, e)).slice(0, 3), dv:Math.round(num(g?.dv, -1, 2, 0)) })).filter(g => g.ex.length);
    if (!tri.length) return null;
    T[t] = { n:`Treino ${t}`, foco:limpo(w.foco, 60) || 'Treino', min:Math.round(num(w.min, 10, 120, 45)), tri };
  }
  return { obj:x.obj, nivel:x.nivel, estilo:x.estilo, min:Math.round(num(x.min, 20, 90, 45)), d:/^\d{4}-\d\d-\d\d$/.test(x.d) ? x.d : null, T };
}
// Quanto cada treino cansa a perna, de 0 a 4. Serve para não pôr perna pesada na véspera dos tiros e do longão.
export const pernaDe = (T, EX) => Object.fromEntries(Object.entries(T).map(([t, w]) => [t, Math.min(4, Math.round(w.tri.flatMap(x => x.ex).reduce((s, e) => s + (['quad','post','glut'].includes(EX[e]?.m) ? (EX[e].c ? 1.5 : .5) : 0), 0)))]));

// ---------- tudo junto ----------
// Deixa os ajustes sempre em um formato válido, venham do app, de uma cópia antiga ou do assistente.
export function arrumar(x = {}) {
  const c = structuredClone(PADRAO), o = (v, k) => v && typeof v === 'object' ? v : k, dow = (v, p) => v === null ? null : Number.isInteger(v) && v >= 0 && v <= 6 ? v : p;
  if (/^\d{4}-\d\d-\d\d$/.test(x.prova)) c.prova = x.prova;
  if (/^\d{4}-\d\d-\d\d$/.test(x.inicio) && !Number.isNaN(Date.parse(x.inicio))) c.inicio = x.inicio;
  if (x.km in PROVAS) c.km = +x.km;
  const m5 = num(x.marca?.[5], 780, 3600, null), m10 = num(x.marca?.[10], 1620, 7800, null);
  if (x.marca && (m5 || m10)) { c.marca = {}; if (x.marca[5] && m5) c.marca[5] = m5; if (x.marca[10] && m10) c.marca[10] = m10; if (!c.marca[5] && !c.marca[10]) c.marca = structuredClone(PADRAO.marca); }
  c.volume = num(x.volume, 60, 120, 100);
  for (const k in c.dias) if (x.dias && k in x.dias) c.dias[k] = dow(x.dias[k], c.dias[k]);
  for (const k of ['A','g']) if (c.dias[k] === null) c.dias[k] = PADRAO.dias[k];
  c.tempo = x.tempo ? num(x.tempo, 15, 75, null) : null;
  c.foco = FOCOS[x.foco] ? x.foco : null; c.poupar = Object.keys(PARTE_CORPO).filter(k => x.poupar?.includes?.(k)); if (EQUIP[x.equip]) c.equip = x.equip;
  for (const [k, e] of Object.entries(o(x.ex, {}))) if (/^m\d+$/.test(k) && MUSCULOS[e.m] && limpo(e.n)) {
    const a = num(e.r?.[0], 1, 120, 8);
    c.ex[k] = { n:limpo(e.n), r:[a, num(e.r?.[1], a, 180, a+4)], p:num(e.p, 0, 20, 2), u:['kg','hal','corpo','s'].includes(e.u) ? e.u : 'kg', d:limpo(e.d, 240) || 'Exercício que você cadastrou.', m:e.m, s:(e.s || []).filter?.(s => MUSCULOS[s] && s !== e.m) || [], q:APARELHO[e.q] ? e.q : 'maq', c:e.c ? 1 : 0, x:(e.x || []).filter?.(s => PARTE_CORPO[s]) || [], meu:1 };
  }
  const EX = { ...T.EX, ...c.ex };
  // Treino montado no questionário. Letras fora dele ficam sem dia; dentro dele nenhum treino é opcional.
  c.prog = lerProg(x.prog, EX); const L = letrasDe(c); for (const t of LETRAS) if (!L.includes(t)) c.dias[t] = null;
  c.dfixo = c.dias.D !== null && (!!c.prog || !!x.dfixo);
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
  const E = Object.fromEntries(Object.entries({ ...T.EX, ...c.ex }).map(([k, e]) => [k, c.faixa[k] ? { ...e, ...c.faixa[k] } : e]));
  const P = { EX:E, RITMOS:montarRitmos(c), ...montarSemanas(c), ...montarComida(c), SUPLEMENTOS:montarSup(c), PLANOS:planosDe(c), REFS:REFS[c.refs] };
  P.TREINOS = montarTreinos(E, c); return P;
}
export let C, EX, TREINOS, RITMOS, SEMANAS, ZERO, MANUTENCAO, ALIMENTOS, METAS, CARDAPIO, GRUPOA, SUPLEMENTOS, REFS_DIA, PLANOS, SEMCONTA;
export function aplicar(x) { C = arrumar(x); const P = montar(C); ({ EX, TREINOS, RITMOS, SEMANAS, ZERO, MANUTENCAO, ALIMENTOS, METAS, CARDAPIO, GRUPOA, SUPLEMENTOS, PLANOS, REFS:REFS_DIA } = P); SEMCONTA = semConta(C.perfil); return P; }
aplicar(PADRAO);
export { AQUECER, BASE } from './dados-treino.js';
export { GRUPOS } from './porcoes.js';
export { semConta } from './perfil.js';
