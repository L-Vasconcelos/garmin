// Regras puras (sem tela), testadas em ferramentas/testes.mjs
import { SEMANAS, ZERO, MANUTENCAO, EX, PLANOS, ALIMENTOS, METAS, CARDAPIO, PADRAO, LETRAS, voltas } from './plano.js';

const DIA = 864e5;
export const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const data = s => { const [a,m,d] = s.split('-').map(Number); return new Date(a, m-1, d, 12); };
export const somaDias = (s, n) => { const d = data(s); d.setDate(d.getDate()+n); return iso(d); };
export const diff = (a, b) => Math.round((data(b) - data(a)) / DIA);
export const segunda = s => somaDias(s, -((data(s).getDay()+6)%7));

export function semanaDoPlano(dia, prova) {
  const n = SEMANAS.length, w = n - diff(segunda(dia), segunda(prova)) / 7;
  if (dia > prova || w > n) return { w: n+1, rotulo:'Manutenção', ...MANUTENCAO };
  if (w < 1) return { w: 0, rotulo:'Semana zero', ...ZERO };
  return { w, rotulo:`Semana ${w} de ${n}`, ...SEMANAS[w-1] };
}
// O que cai em cada dia. D: dia da semana de cada treino (A a F) e corrida (q tiros, l leve, g longão); null = não tem.
export function agenda(dia, prova, D = PADRAO.dias, dfixo = false) {
  const s = semanaDoPlano(dia, prova), dow = data(dia).getDay(), semanaProva = s.w === SEMANAS.length, falta = diff(dia, prova);
  const a = { treino:null, corrida:null, extra:false, semana:s };
  if (dia === prova) { a.corrida = { tipo:'prova', n:'Prova', km:s.g.km, r:'prova' }; return a; }
  // Na semana da prova só há os treinos A e B, sem longão, e nada pesado nos 2 dias anteriores.
  const vespera = semanaProva && falta > 0 && falta <= 2;
  for (const t of LETRAS) if (D[t] === dow && !(semanaProva && (t > 'B' || vespera))) { if (t === 'D' && !dfixo) a.extra = true; else a.treino = t; }
  if (s.l && D.l === dow && !(semanaProva && falta === 1)) a.corrida = { tipo:'l', n:'Corrida leve', km:s.l.km, r:'leve', x:s.l.x };
  if (s.q && D.q === dow && !vespera) a.corrida = { tipo:'q', ...s.q };
  if (D.g === dow && !semanaProva) a.corrida = { tipo:'g', n:'Longão', km:s.g.km, r:'leve', x:s.g.x };
  return a;
}
export function perfilDieta(plano, ag) {
  if (plano !== 'ideal') return plano;
  if (ag.corrida && (ag.corrida.tipo === 'g' || ag.corrida.tipo === 'prova')) return 'longo';
  return ag.treino || ag.corrida ? 'treino' : 'descanso';
}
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

// Posição da sessão a partir de quantas séries já foram feitas. Cada volta tem uma raia por exercício do bloco (1 a 3);
// um bloco pode ter volta a mais ou a menos.
export function posicao(feitas, tri, v) {
  const n = tri.map(x => voltas(x, v)), k = tri.map(x => x.ex.length), total = n.reduce((a, b, i) => a+b*k[i], 0); if (feitas >= total) return { fim:true, total };
  let t = 0, r = feitas; while (r >= n[t]*k[t]) { r -= n[t]*k[t]; t++; }
  return { fim:false, total, t, v:Math.floor(r/k[t]), l:r%k[t], de:n[t] };
}
export const ultimaVez = (treinos, ex) => {
  for (let i = treinos.length-1; i >= 0; i--) { const s = treinos[i].log.filter(x => x.ex === ex && x.reps > 0); if (s.length) return { d:treinos[i].d, s }; }
  return null;
};
// Progressão dupla: bateu o topo da faixa em todas as séries, sobe a carga.
export function sugestao(treinos, ex) {
  const e = EX[ex] || { r:[8,12], p:0 }, u = ultimaVez(treinos, ex);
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
// A marca junta carga e repetições (fórmula de Epley); sem carga, valem as repetições. Só conta exercício feito nas duas janelas.
export function estagnou(treinos, exs, hoje) {
  const ini = somaDias(hoje, -21), antes = somaDias(hoje, -42), melhor = (e, a, b) => Math.max(0, ...treinos.filter(t => t.d >= a && t.d < b).flatMap(t => t.log.filter(x => x.ex === e && x.reps > 0).map(x => x.kg ? x.kg*(1 + x.reps/30) : x.reps)));
  const l = [...new Set(exs)].map(e => [melhor(e, antes, ini), melhor(e, ini, somaDias(hoje, 1))]).filter(([a, b]) => a && b), parados = l.filter(([a, b]) => b <= a*1.005).length;
  return l.length >= 4 && parados >= l.length*.6;
}
