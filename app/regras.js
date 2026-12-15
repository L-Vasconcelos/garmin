// Regras puras (sem tela), testadas em ferramentas/testes.mjs
import { SEMANAS, MANUTENCAO, EX, PLANOS } from './dados-treino.js';
import { ALIMENTOS, METAS, CARDAPIO } from './dados-dieta.js';

const DIA = 864e5;
export const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const data = s => { const [a,m,d] = s.split('-').map(Number); return new Date(a, m-1, d, 12); };
export const somaDias = (s, n) => { const d = data(s); d.setDate(d.getDate()+n); return iso(d); };
export const diff = (a, b) => Math.round((data(b) - data(a)) / DIA);
export const segunda = s => somaDias(s, -((data(s).getDay()+6)%7));

export function semanaDoPlano(dia, prova) {
  const w = 10 - diff(segunda(dia), segunda(prova)) / 7;
  if (dia > prova || w > 10) return { w: 11, rotulo:'Manutenção', ...MANUTENCAO };
  if (w < 1) return { w: 0, rotulo:'Semana zero', ...SEMANAS[0] };
  return { w, rotulo:`Semana ${w} de 10`, ...SEMANAS[w-1] };
}
// O que cai em cada dia. longo: 6 (sábado) ou 0 (domingo)
export function agenda(dia, prova, longo = 6) {
  const s = semanaDoPlano(dia, prova), dow = data(dia).getDay(), semanaProva = s.w === 10;
  const a = { treino:null, corrida:null, extra:false, semana:s };
  if (dia === prova) { a.corrida = { tipo:'prova', n:'Prova', km:s.g.km, r:'prova' }; return a; }
  if (dow === 1) a.treino = 'A';
  if (dow === 3) a.treino = 'B';
  if (dow === 5 && !semanaProva) a.treino = 'C';
  if (dow === 2) a.corrida = { tipo:'q', ...s.q };
  if (dow === 4) { a.corrida = { tipo:'l', n:'Corrida leve', km:s.l.km, r:'leve', x:s.l.x }; a.extra = !semanaProva; }
  if (dow === longo && !semanaProva) a.corrida = { tipo:'g', n:'Longão', km:s.g.km, r:'leve', x:s.g.x };
  return a;
}
export function perfilDieta(plano, ag) {
  if (plano !== 'ideal') return plano;
  if (ag.corrida && (ag.corrida.tipo === 'g' || ag.corrida.tipo === 'prova')) return 'longo';
  return ag.treino || ag.corrida ? 'treino' : 'descanso';
}
export function refeicao(ref, id, perfil) {
  const o = CARDAPIO[ref].find(x => x.id === id) || CARDAPIO[ref][0], q = o.q[perfil], t = [0,0,0,0];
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

// Posição da sessão a partir de quantas séries já foram feitas. Cada volta tem 3 raias.
export function posicao(feitas, tri, voltas) {
  const porTrinca = 3*voltas, total = tri.length*porTrinca;
  if (feitas >= total) return { fim:true, total };
  const t = Math.floor(feitas/porTrinca), r = feitas % porTrinca;
  return { fim:false, total, t, v:Math.floor(r/3), l:r%3 };
}
export const ultimaVez = (treinos, ex) => {
  for (let i = treinos.length-1; i >= 0; i--) { const s = treinos[i].log.filter(x => x.ex === ex && x.reps > 0); if (s.length) return { d:treinos[i].d, s }; }
  return null;
};
// Progressão dupla: bateu o topo da faixa em todas as séries, sobe a carga.
export function sugestao(treinos, ex) {
  const e = EX[ex], u = ultimaVez(treinos, ex);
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
  const [a, b] = PLANOS[plano].perda, perda = -t;
  if (perda < a) return { tipo:'lento', txt:'O peso está caindo menos que o esperado. Tire 40 g de arroz (ou 60 g de batata-doce) do almoço e do jantar, umas 100 kcal no total, e reavalie em 2 semanas.' };
  if (perda > b) return { tipo:'rapido', txt:'O peso está caindo rápido demais e isso ameaça músculo e corrida. Some 60 g de arroz no almoço e no jantar, umas 150 kcal no total.' };
  return { tipo:'ok', txt:'O peso está caindo dentro do esperado. Não mexa em nada.' };
}
export const mediaMovel = (pesos, n = 7) => pesos.map(p => { const j = pesos.filter(q => { const k = diff(q.d, p.d); return k >= 0 && k < n; }); return { d:p.d, kg:j.reduce((s,q) => s+q.kg, 0)/j.length }; });
