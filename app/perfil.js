// Conta da dieta a partir do perfil: peso, altura, idade e sexo. Regras puras, sem tela.
// Repouso: Mifflin e St Jeor, 1990 (https://pubmed.ncbi.nlm.nih.gov/2305711/).
// Os fatores do dia são uma estimativa para este plano (força, corrida e rotina leve). A balança corrige depois.

export const FAIXA = { kg:[40,200], cm:[140,210], idade:[18,80] };
const FATOR = { descanso:1.35, treino:1.5, longo:1.6 };
// corte: parte do gasto que sai da comida · prot: gramas por quilo · gord: parte das calorias.
const DIETA = { ideal:{ corte:.13, teto:500, prot:2, gord:.26 }, apertada:{ corte:.24, teto:750, prot:2.1, gord:.26 }, mediana:{ corte:.075, prot:1.95, gord:.285 } };
// Corte em que a perda de peso esperada de cada dieta foi pensada.
const CORTE_BASE = { ideal:350, apertada:650, mediana:200 };

const ent = (x, a, b) => { const n = Number(x); return x !== null && x !== '' && Number.isFinite(n) && n >= a && n <= b ? n : null; };
// Devolve o perfil em formato válido ou null. Quem não pode ter a conta feita também é guardado, para o app não mostrar números.
export function lerPerfil(x) {
  if (!x || typeof x !== 'object') return null;
  const p = { kg:ent(x.kg, 20, 300), cm:ent(x.cm, 80, 230), idade:ent(x.idade, 8, 110), sexo:['f','m'].includes(x.sexo) ? x.sexo : null, gestante:x.sexo === 'f' && x.gestante === true, d:/^\d{4}-\d\d-\d\d$/.test(x.d) ? x.d : null };
  if (Object.values(p).slice(0, 4).includes(null)) return null;
  return semConta(p) || !foraDaFaixa(p) ? p : null;
}
export const semConta = p => !p ? null : p.idade < 18 ? 'menor' : p.gestante ? 'gestante' : null;
export const foraDaFaixa = p => ['idade','kg','cm'].find(k => p[k] < FAIXA[k][0] || p[k] > FAIXA[k][1]) || null;
export const imc = p => p.kg/(p.cm/100)**2;
export const semCorte = p => imc(p) < 20;
export const repouso = p => 10*p.kg + 6.25*p.cm - 5*p.idade + (p.sexo === 'm' ? 5 : -161);
// Nenhum dia fica abaixo do gasto em repouso nem do mínimo usado em dietas sem acompanhamento médico.
export const piso = p => Math.ceil(Math.max(repouso(p), p.sexo === 'm' ? 1500 : 1200)/10)*10;
// A proteína é contada entre os pesos de IMC 20 e 30: fora disso, o peso da balança daria gramas de menos ou de mais.
const pesoProt = p => Math.min(Math.max(p.kg, 20*(p.cm/100)**2), 30*(p.cm/100)**2), MAXPROT = 220;
export const faixaProt = p => [1.6, 2.4].map(x => Math.min(MAXPROT, Math.round(pesoProt(p)*x/5)*5));

const media = (semana, v) => semana.reduce((s, t) => s + v[t], 0)/semana.length;
// semana: tipo de cada um dos 7 dias (descanso, treino ou longo).
export function metas(p, semana) {
  const r = repouso(p), min = piso(p), gasto = r*media(semana, FATOR), kg = pesoProt(p), M = {};
  // A proteína também não passa de 36% das calorias do dia mais leve, para sobrar espaço para o resto do prato.
  const dia = (k, x, g, leve = k) => { const cal = n => Math.max(min, Math.round(n/10)*10), kcal = cal(k), pr = Math.min(MAXPROT, Math.round(kg*x.prot), Math.round(cal(leve)*.09)), go = Math.round(g); return { kcal, p:pr, g:go, c:Math.round((kcal - 4*pr - 9*go)/4) }; };
  const corte = (x, g) => semCorte(p) ? 0 : Math.min(x.teto || Infinity, g*x.corte);
  // Na Ideal a gordura é a mesma todo dia, como a proteína; só o carboidrato muda.
  const I = DIETA.ideal, ci = corte(I, r*FATOR.treino), gi = (r*FATOR.treino - ci)*I.gord/9;
  for (const k in FATOR) M[k] = dia(r*FATOR[k] - ci, I, gi, r*FATOR.descanso - ci);
  for (const k of ['apertada','mediana']) { const x = DIETA[k], t = gasto - corte(x, gasto); M[k] = dia(t, x, t*x.gord/9); }
  return M;
}
// Textos e perda esperada de cada dieta, com o corte que a pessoa realmente tem.
export function planos(base, p, semana) {
  const M = metas(p, semana), gasto = repouso(p)*media(semana, FATOR), saida = structuredClone(base);
  for (const k in saida) {
    const x = saida[k], corte = Math.round((gasto - (k === 'ideal' ? media(semana, Object.fromEntries(Object.keys(FATOR).map(t => [t, M[t].kcal]))) : M[k].kcal))/10)*10;
    if (corte < 60) Object.assign(x, { mantem:true, perda:[-.15,.15], def:'Calorias para manter o peso', txt:semCorte(p) ? 'Seu peso já é baixo para a altura, então a conta não corta calorias.' : 'Seu gasto já fica perto do mínimo seguro, então a conta não corta mais.' });
    else { const f = corte/CORTE_BASE[k], [a, b] = x.perda, c = (a+b)/2*f, l = Math.max(.15, (b-a)/2*f), r2 = n => Math.round(n*100)/100; x.perda = [r2(c-l), r2(c+l)]; x.def = `Cerca de ${corte} kcal abaixo do seu gasto${k === 'ideal' ? ', na média da semana' : ''}`; }
  }
  return saida;
}
// Corpos menores precisam de porções mínimas menores, e os maiores, de máximas maiores. item: [alimento, passo, mínimo, máximo].
// Cada alimento segue o nutriente que ele traz: carne pela proteína, arroz pelo carboidrato, azeite pela gordura.
const PAPEL = { carne:'p', po:'p', carbo:'c', pao:'c', fruta:'c', cereal:'c', gordura:'g' };
export function limites(itens, meta, base, grupo) {
  return itens.map(([a, p, lo, hi]) => {
    const g = grupo(a), k = PAPEL[g] || 'kcal', e = meta[k]/base[k]; if (g === 'verde' || lo === hi) return [a, p, lo, hi];
    return e < 1 ? [a, p, lo ? Math.max(p, Math.floor(lo*e/p)*p) : 0, hi] : [a, p, lo, Math.ceil(hi*e/p)*p];
  });
}
