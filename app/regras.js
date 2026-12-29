// Regras puras (sem tela), testadas em ferramentas/testes.mjs
import { SEMANAS, ZERO, MANUTENCAO, EX, PLANOS, ALIMENTOS, METAS, CARDAPIO, PADRAO, LETRAS, CORRIDAS, voltas } from './plano.js';

const DIA = 864e5;
export const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const data = s => { const [a,m,d] = s.split('-').map(Number); return new Date(a, m-1, d, 12); };
export const somaDias = (s, n) => { const d = data(s); d.setDate(d.getDate()+n); return iso(d); };
export const diff = (a, b) => Math.round((data(b) - data(a)) / DIA);
export const segunda = s => somaDias(s, -((data(s).getDay()+6)%7));

// Semana do bloco. inicio: segunda em que o bloco começa. w vai de 1 a 6; 0 é antes de começar e 7, depois de terminar.
export function semanaDoPlano(dia, inicio) {
  const n = SEMANAS.length, w = Math.round(diff(segunda(inicio), segunda(dia))/7) + 1;
  if (w < 1) return { w:0, rotulo:'Antes do bloco', ...ZERO };
  if (w > n) return { w:n+1, rotulo:'Entre blocos', ...MANUTENCAO };
  return { w, rotulo:`Semana ${w} de ${n}`, ...SEMANAS[w-1] };
}
// O que cai em cada dia. D: dia da semana de cada treino (A a F) e corrida (l leve, q forte, x coringa, g longa); null = não tem.
export function agenda(dia, inicio, D = PADRAO.dias) {
  const s = semanaDoPlano(dia, inicio), dow = data(dia).getDay(), a = { treino:null, corrida:null, semana:s };
  for (const t of LETRAS) if (D[t] === dow) a.treino = t;
  if (s.x && D.x === dow) a.corrida = { tipo:'x', n:CORRIDAS.x, r:'leve', km:s.x.km };
  if (s.l && D.l === dow) a.corrida = { tipo:'l', n:CORRIDAS.l, r:'leve', km:s.l.km };
  if (s.q && D.q === dow) a.corrida = s.q.r === 'leve' ? { tipo:'l', n:CORRIDAS.l, r:'leve', km:s.q.km } : { tipo:'q', ...s.q, n:CORRIDAS.q, txt:s.q.n }; // na semana 6 ela é leve
  if (s.g && D.g === dow) a.corrida = s.g.teste ? { tipo:'t', n:'Teste de 5 km', r:'teste', km:s.g.km } : { tipo:'g', n:CORRIDAS.g, r:'leve', km:s.g.km };
  return a;
}
// Qual sessão da semana cada corrida registrada cumpre. Primeiro vale a do mesmo dia; o que sobrar vai para a sessão
// livre de distância mais parecida, porque correr na terça a leve de segunda também conta. A coringa é a última a receber,
// e uma sessão que ainda não chegou só recebe se não houver outra pendente antes: a corrida de hoje não some com a de amanhã.
// A exceção é a longa, que pode ter sido adiantada em um ou dois dias, com a distância toda.
const cedo = (x, c) => x.d > c.d && !(x.tipo === 'g' && c.km >= x.km*.98 && diff(c.d, x.d) <= 2);
export function casar(sessoes, feitas) {
  const r = new Map(), sobra = [];
  for (const c of feitas) { const s = sessoes.find(x => x.d === c.d && !r.has(x)); if (s) r.set(s, c); else sobra.push(c); }
  for (const c of sobra) { const l = sessoes.filter(x => !r.has(x)); if (!l.length) break; const nota = x => Math.abs(x.km - c.km) + (cedo(x, c) ? 50 : 0) + (x.tipo === 'x' ? 100 : 0); r.set(l.reduce((a, b) => nota(b) < nota(a) ? b : a), c); }
  return r;
}
// A coringa só muda a comida do dia quando foi corrida de verdade.
export function perfilDieta(plano, ag, correu = false) {
  if (plano !== 'ideal') return plano;
  if (ag.corrida?.tipo === 'g') return 'longo';
  return ag.treino || (ag.corrida && (ag.corrida.tipo !== 'x' || correu)) ? 'treino' : 'descanso';
}

// ---------- sinais do corpo, trazidos do relógio ----------
// lista: [{ d, sono (minutos), fc (repouso), vfc (média da noite), vmin (menor valor normal, segundo a Garmin), vs (situação dela) }]. Três sinais contam: sono abaixo de 6 h,
// repouso 5 bpm acima do seu normal e variação do coração abaixo do normal. Um mantém o treino, dois aliviam, três pedem descanso.
export function sinais(lista, hoje) {
  const x = lista.find(y => y.d === hoje); if (!x || (x.sono == null && x.fc == null && x.vfc == null)) return null;
  const antes = lista.filter(y => y.fc && y.d < hoje && diff(y.d, hoje) <= 28).map(y => y.fc).sort((a, b) => a-b), normal = antes.length >= 5 ? antes[Math.floor(antes.length/2)] : null;
  const baixa = ['LOW','POOR'].includes(x.vs) || !!(x.vfc && x.vmin && x.vfc < x.vmin), m = [];
  if (x.sono != null && x.sono < 360) m.push('você dormiu menos de 6 horas');
  if (normal && x.fc >= normal + 5) m.push('o coração em repouso está acima do seu normal');
  if (baixa) m.push('a variação do coração está abaixo do seu normal');
  return { ...x, normal, n:m.length, motivos:m, situacao:baixa ? 'baixa' : x.vs === 'BALANCED' || (x.vfc && x.vmin) ? 'normal' : null };
}
// Corrida de hoje com o corpo cansado: a forte, a longa e o teste viram uma leve de 4 km, ou menos, se o plano já pedia menos.
// A leve e a coringa encurtam para 4 km.
export const aliviar = c => c && (['q','g','t'].includes(c.tipo) || (['l','x'].includes(c.tipo) && c.km > 4)) ? { ...c, n:c.tipo === 'x' ? c.n : CORRIDAS.l, r:'leve', km:Math.min(4, c.km), txt:null, meio:null, aliviada:true } : c;
export function refeicao(ref, id, perfil) {
  const l = CARDAPIO[ref] || [], o = l.find(x => x.id === id) || l[0] || { id:'', n:'', i:[], q:{ [perfil]:[] } }, q = o.q[perfil], t = [0,0,0,0];
  const itens = o.i.map((a, k) => { ALIMENTOS[a].v.forEach((x, j) => t[j] += x*q[k]/100); return { a, g:q[k], n:ALIMENTOS[a].n, m:medida(a, q[k]) }; }).filter(x => x.g > 0);
  return { id:o.id, n:o.n, itens, kcal:t[0], p:t[1], g:t[2], c:t[3] };
}
export function medida(a, g) {
  const x = ALIMENTOS[a]; if (x.livre) return 'à vontade';
  const n = g / x.med[0], i = Math.floor(n), f = n - i;
  const fr = f < .13 ? '' : f < .38 ? '¼' : f < .63 ? '½' : f < .88 ? '¾' : null;
  const int = fr === null ? i+1 : i, fra = fr || '';
  if (!int && !fra) return '';
  const texto = int ? int + fra : fra, plural = int > 1 || (int === 1 && fra);
  return `${texto} ${plural ? x.med[2] : x.med[1]}`;
}
export const meta = perfil => METAS[perfil];

export const ritmo = s => `${Math.floor(Math.round(s)/60)}:${String(Math.round(s)%60).padStart(2,'0')}`;
export const tempo = s => { s = Math.round(s); const h = Math.floor(s/3600), m = Math.floor(s%3600/60), x = s%60, d = n => String(n).padStart(2,'0'); return h ? `${h}h${d(m)}min` : `${m}min${d(x)}s`; };
export const num = (n, c = 1) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits:c });
export const lerNum = s => { const n = parseFloat(String(s).replace(/\./g, (m, i, t) => t.includes(',') ? '' : '.').replace(',', '.')); return Number.isFinite(n) ? n : null; };

// Posição da sessão a partir das séries já registradas. Cada volta passa uma vez por exercício do bloco (1 a 3);
// um bloco pode ter volta a mais ou a menos. sep: blocos feitos um exercício de cada vez, com o exercício que vai primeiro.
export function posicao(log, tri, v, sep = {}) {
  const total = tri.reduce((a, x) => a + voltas(x, v)*x.ex.length, 0);
  for (const [t, x] of tri.entries()) {
    const de = voltas(x, v), n = x.ex.map((_, l) => log.filter(y => y.t === t && y.l === l).length), falta = n.findIndex(k => k < de), s = sep[t]; if (falta < 0) continue;
    const l = s == null ? n.indexOf(Math.min(...n)) : n[s] < de ? s : falta;
    return { fim:false, total, t, v:n[l], l, de };
  }
  return { fim:true, total };
}
// Depois da série que está em p, a próxima é n. Descansa quando a volta termina; volta em que tudo foi pulado não pede descanso.
export function pedeDescanso(log, p, n, sep = {}) {
  const so = sep[p.t] != null; if (!so && n.t === p.t && n.l > p.l) return false;
  // Desta volta fazem parte a série da vez e, alternando, as dos exercícios anteriores que estão na mesma volta.
  for (let l = so ? p.l : 0; l <= p.l; l++) { const f = log.filter(x => x.t === p.t && x.l === l); if (f.length === p.v+1 && f.at(-1).reps > 0) return true; }
  return false;
}
// comPeso: a última vez em que a carga do exercício foi anotada, mesmo com treinos sem ela depois.
export const ultimaVez = (treinos, ex, comPeso) => {
  for (let i = treinos.length-1; i >= 0; i--) { const s = treinos[i].log.filter(x => x.ex === ex && x.reps > 0); if (s.length && (!comPeso || s.some(x => x.kg))) return { d:treinos[i].d, s }; }
  return null;
};
// Progressão dupla: bateu o topo da faixa em todas as séries, sobe a carga. Quem não anota o peso recebe só as repetições.
export function sugestao(treinos, ex, anota = true) {
  const e = EX[ex] || { r:[8,12], p:0 }, v = (anota && ultimaVez(treinos, ex, true)) || ultimaVez(treinos, ex), u = v && !anota ? { ...v, s:v.s.map(x => ({ ...x, kg:null })) } : v;
  if (!u) return { kg:null, reps:e.r[0], sobe:false, u:null };
  const kg = Math.max(...u.s.map(x => x.kg || 0));
  const sobe = u.s.length >= 2 && u.s.every(x => x.reps >= e.r[1] && (x.kg || 0) === kg);
  if (sobe && e.p && kg) return { kg:kg+e.p, reps:e.r[0], sobe:true, u };
  return { kg:kg || null, reps:Math.min(e.r[1], Math.max(e.r[0], u.s[0].reps)), sobe:false, u };
}
// Tendência do peso em kg/semana por regressão linear nos últimos 28 dias.
export function tendencia(pesos, hoje) {
  const p = pesos.filter(x => diff(x.d, hoje) <= 28 && diff(x.d, hoje) >= 0);
  if (p.length < 4 || diff(p[0].d, p[p.length-1].d) < 13) return null;
  const x = p.map(a => diff(p[0].d, a.d)), y = p.map(a => a.kg), mx = x.reduce((a,b)=>a+b)/x.length, my = y.reduce((a,b)=>a+b)/y.length;
  return 7 * x.reduce((s,a,i) => s+(a-mx)*(y[i]-my), 0) / x.reduce((s,a) => s+(a-mx)**2, 0);
}
export function conselho(plano, t) {
  if (t === null) return null;
  const { perda:[a, b], mantem } = PLANOS[plano], perda = -t;
  if (mantem) return perda < a ? { tipo:'lento', txt:'A ideia agora é manter o peso, e ele está subindo.' } : perda > b ? { tipo:'rapido', txt:'A ideia agora é manter o peso, e ele está caindo.' } : { tipo:'ok', txt:'O peso está estável, como esperado. Não mexa em nada.' };
  if (perda < a) return { tipo:'lento', txt:'O peso está caindo menos que o esperado.' };
  if (perda > b) return { tipo:'rapido', txt:'O peso está caindo rápido demais, e isso ameaça músculo e corrida.' };
  return { tipo:'ok', txt:'O peso está caindo dentro do esperado. Não mexa em nada.' };
}
// Pesagens que valem para avaliar a dieta atual: depois de mudar o perfil, as antigas são de outra dieta.
export const desdePerfil = (pesos, perfil) => perfil?.d ? pesos.filter(p => p.d >= perfil.d) : pesos;
// Média da semana, quando ela já está 3 kg ou mais longe do peso do perfil. Pede pelo menos 2 pesagens nos últimos 7 dias.
export function pesoMudou(pesos, perfil, hoje) {
  if (!perfil) return null; const l = desdePerfil(pesos, perfil).filter(p => { const k = diff(p.d, hoje); return k >= 0 && k < 7; }); if (l.length < 2) return null;
  const m = Math.round(l.reduce((s, p) => s + p.kg, 0)/l.length*10)/10; return Math.abs(m - perfil.kg) >= 3 ? m : null;
}
export const mediaMovel = (pesos, n = 7) => pesos.map(p => { const j = pesos.filter(q => { const k = diff(q.d, p.d); return k >= 0 && k < n; }); return { d:p.d, kg:j.reduce((s,q) => s+q.kg, 0)/j.length }; });

// Carga parada: nas últimas 3 semanas, a maioria dos exercícios não passou da melhor marca das 3 semanas anteriores.
// A marca junta carga e repetições (fórmula de Epley); em exercício sem peso, valem as repetições. Série de peso sem a carga anotada
// não diz se ela parou. Só conta exercício feito nas duas janelas.
const marca = x => x.kg ? x.kg*(1 + x.reps/30) : ['kg','hal'].includes(EX[x.ex]?.u) ? 0 : x.reps;
export function estagnou(treinos, exs, hoje) {
  const ini = somaDias(hoje, -21), antes = somaDias(hoje, -42), melhor = (e, a, b) => Math.max(0, ...treinos.filter(t => t.d >= a && t.d < b).flatMap(t => t.log.filter(x => x.ex === e && x.reps > 0).map(marca)));
  const l = [...new Set(exs)].map(e => [melhor(e, antes, ini), melhor(e, ini, somaDias(hoje, 1))]).filter(([a, b]) => a && b), parados = l.filter(([a, b]) => b <= a*1.005).length;
  return l.length >= 4 && parados >= l.length*.6;
}

// Fôlego: ritmo das corridas leves como se todas tivessem o mesmo batimento, o do meio da lista. É uma conta aproximada:
// supõe que ritmo e batimento sobem juntos. Fica de fora a corrida mais rápida que a faixa leve.
export function folego(corridas, limite) {
  const l = corridas.filter(c => c.fc && c.km >= 2 && c.seg/c.km >= limite); if (l.length < 2) return null;
  const bpm = Math.round([...l].sort((a, b) => a.fc-b.fc)[Math.floor(l.length/2)].fc);
  return { bpm, pts:l.map(c => ({ d:c.d, y:Math.round(c.seg/c.km*c.fc/bpm) })) };
}
// Carga de cada exercício no começo e no fim do período: a maior da primeira e a maior da última vez.
export function cargas(treinos, exs, hoje, dias = 56) {
  const de = somaDias(hoje, -dias), l = [];
  for (const e of new Set(exs)) { const v = treinos.filter(t => t.d >= de && t.log.some(x => x.ex === e && x.kg && x.reps)).map(t => Math.max(...t.log.filter(x => x.ex === e && x.reps).map(x => x.kg || 0))); if (v.length > 1) l.push({ e, a:v[0], b:v.at(-1) }); }
  return l;
}
