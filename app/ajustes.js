// Ajustes: cada pedido vira uma operação. A operação devolve os ajustes novos; comparar() e avisos() olham o plano inteiro
// antes e depois, então nada muda sem aparecer na prévia. Botões e texto livre usam este arquivo.
import * as P from './plano.js';
import { GRUPOS } from './porcoes.js';
import { FAIXA, foraDaFaixa, semConta, semCorte, imc, faixaProt } from './perfil.js';
const { MUSCULOS, FOCOS, PARTE_CORPO, EQUIP, DIAS, CORRIDAS, juntar, limpo, faixaTxt, nomeTreino } = P;

export class Recusa extends Error {}
const nao = t => { throw new Recusa(t); };
const num = (n, c = 1) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits:c });
export const relogio = s => { s = Math.round(s); const h = Math.floor(s/3600), m = Math.floor(s%3600/60), x = s%60, d = n => String(n).padStart(2,'0'); return h ? `${h}h${d(m)}min` : `${m}min${x ? d(x)+'s' : ''}`; };
export const hora = m => `${Math.floor(m/60)}h${m%60 ? String(m%60).padStart(2,'0') : ''}`;
const dataBR = s => s ? s.split('-').reverse().join('/') : 'sem data';
// Menores de 18, gestantes e quem amamenta: o app mostra os pratos, mas não faz conta de calorias nem de gramas.
export const SEM_CONTA = 'Antes dos 18 anos, na gravidez e na amamentação, o corpo precisa de energia extra, e esta conta não serve. Os pratos ficam como ideia, sem gramas nem calorias. Monte a dieta com um nutricionista e confirme os treinos com seu médico.';
const comConta = c => { if (semConta(c.perfil)) nao(SEM_CONTA); };
export const perfilTexto = p => p ? `${num(p.kg)} kg, ${num(p.cm/100, 2)} m, ${p.idade} anos, ${p.sexo === 'f' ? 'feminino' : 'masculino'}${p.gestante ? ', grávida ou amamentando' : ''}` : 'sem perfil';
const diasLeves = (c, X) => Math.min(...(c.plano === 'ideal' ? ['descanso','treino','longo'] : [c.plano]).map(k => X.METAS[k].kcal));
const diaLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const ritmo = s => `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
const proximo = o => 'm' + (1 + Math.max(0, ...Object.keys(o).map(k => +k.slice(1) || 0)));
export const LETRAS = P.LETRAS;
export const onde = (TR, t, e) => { for (let i = 0; i < TR[t].tri.length; i++) { const j = TR[t].tri[i].ex.indexOf(e); if (j >= 0) return `${t}-${i}-${j}`; } return null; };

// ---------- semana: acha a melhor ordem para os dias que a pessoa tem ----------
// Pontos de perna pesada na véspera contam contra a corrida forte e a longa; longa perto da forte também.
const PESO = { A:4, B:0, C:4, D:0, E:0 }, EXTRA = ['D','E'];
const antes = d => (d+6)%7;
export function custoSemana(d, PERNA = PESO) {
  let c = 0; const forca = LETRAS.filter(t => d[t] !== null && d[t] !== undefined), em = x => forca.filter(t => d[t] === x);
  for (const [k, junto] of [['q',5],['g',8],['l',2]]) {
    if (d[k] === null || d[k] === undefined) continue;
    c += em(d[k]).reduce((s, t) => s + junto + (k === 'l' ? 0 : PERNA[t] || 0), 0); if (k !== 'l') c += em(antes(d[k])).reduce((s, t) => s + (PERNA[t] || 0) + (k === 'g' && PERNA[t] ? 1 : 0), 0);
  }
  if (d.q != null && d.g != null) { const v = Math.min((d.g-d.q+7)%7, (d.q-d.g+7)%7); c += v < 2 ? 5 : v === 2 ? 2 : 0; }
  // No plano, a E repete ombro e braço da B, então as duas não ficam em dias seguidos.
  if (PERNA === PESO && d.E != null && d.B != null && (d.E === (d.B+1)%7 || d.B === (d.E+1)%7)) c += 2;
  if (d.g != null && d.g !== 0 && d.g !== 6) c += 8; // a longa fica no fim de semana sempre que a pessoa corre em um desses dias
  forca.forEach((t, i) => { if (forca.some(u => u !== t && d[u] === antes(d[t]))) c += 2; const n = x => (d[x]+6)%7; if (i && n(t) < n(forca[i-1])) c += 1; });
  return c;
}
const ordens = (l, n) => n === 0 ? [[]] : l.flatMap((x, i) => ordens([...l.slice(0,i), ...l.slice(i+1)], n-1).map(r => [x, ...r]));
// Com só 2 dias de força no plano, ficam a B e a C: superiores e a perna pesada, a que mais ajuda a corrida.
export function organizar(forca, corrida, L = forca.length === 2 ? ['B','C'] : LETRAS.slice(0, forca.length), perna = PESO, coringa = true) {
  const T = L.slice(0, forca.length), K = { 1:['g'], 2:['q','g'], 3:['q','l','g'] }[corrida.length]; let m = null, e = Infinity;
  for (const a of ordens(forca, T.length)) for (const b of ordens(corrida, K.length)) {
    const d = { ...Object.fromEntries(LETRAS.map(t => [t, null])), l:null, q:null, x:null, g:null }; T.forEach((t, i) => { d[t] = a[i]; }); K.forEach((k, i) => { d[k] = b[i]; });
    const c = custoSemana(d, perna); if (c < e) { e = c; m = d; }
  }
  if (coringa) m.x = diaCoringa(m, perna);
  return m;
}
// Dia da corrida coringa: sem outra corrida, longe da véspera da forte e, se der, sem musculação (a D e a E, curtas e de superiores, pesam menos) e fora do dia seguinte à longa.
function diaCoringa(d, perna) {
  let m = null, e = Infinity;
  for (const x of [5, 4, 2, 0, 6, 1, 3]) { if (['l','q','g'].some(k => d[k] === x) || (x+1)%7 === d.q) continue; const c = Math.max(0, ...LETRAS.filter(t => d[t] === x).map(t => perna === PESO && EXTRA.includes(t) ? 1 : 3)) + ((d.g+1)%7 === x ? 2 : 0); if (c < e) { e = c; m = x; } }
  return m;
}
const listaDias = x => [...new Set((Array.isArray(x) ? x : []).map(Number))].filter(d => Number.isInteger(d) && d >= 0 && d <= 6).sort((a, b) => a-b);

// ---------- operações ----------
// area: onde aparece e o que "voltar ao original" desfaz · campos: só estes são lidos
// O que muda para sempre passa por cima do que valia só para uma semana.
const esquecer = (c, itens) => { for (const s of Object.values(c.sem)) for (const k of itens) delete s[k]; }, esquecerKm = (c, k) => { for (const s of Object.values(c.sem)) if (s.km) delete s.km[k]; };
// A semana do bloco que cai naquela segunda-feira, e a distância de cada corrida nela, com o que mudou só ali.
const semanaDe = (c, X, s) => { const i = Math.round((Date.parse(s) - Date.parse(c.inicio))/6048e5); return i < 0 ? X.ZERO : X.SEMANAS[i] || X.MANUTENCAO; }, semanaDoTeste = (c, s) => !!semanaDe(c, P.montar(c), s).g?.teste;
const kmEm = (c, X, s, k) => { const w = semanaDe(c, X, s); return w.g?.teste || P.diasDaSemana(c, s)[k] === null ? undefined : c.sem[s]?.km?.[k] ?? w[k]?.km; };
export const OPS = {
  trocar_exercicio: { d:'Troca um exercício do plano por outro, de forma permanente. Sem "entra", o app escolhe o melhor substituto.', p:{ treino:LETRAS, sai:'id do exercício que sai', entra:'?id do exercício que entra' }, f(c, { treino, sai, entra }) {
    const p = P.montar(c), T = p.TREINOS[treino]; if (!T) nao(`Escolha um destes treinos: ${juntar(Object.keys(p.TREINOS))}.`);
    const k = onde(p.TREINOS, treino, sai); if (!k) nao(`${p.EX[sai]?.n || 'Esse exercício'} não está na musculação ${treino}.`);
    const [, i, j] = k.split('-').map(Number), tri = T.tri[i].ex.filter((_, z) => z !== j), todos = T.tri.flatMap(x => x.ex);
    if (entra) {
      const E = p.EX[entra]; if (!E) nao('Não conheço esse exercício. Cadastre antes.');
      if (todos.includes(entra)) nao(`${E.n} já está na musculação ${treino}.`);
      const x = E.x.filter(z => c.poupar.includes(z)); if (x.length) nao(`${E.n} força ${juntar(x.map(z => PARTE_CORPO[z].toLowerCase()))}, que você pediu para poupar.`);
      if (!P.candidatos(p.EX, sai, c, { musculos:[E.m] }).some(z => z.e === entra)) nao(`${E.n} precisa de equipamento que não está em "${EQUIP[c.equip]}".`);
    } else entra = P.melhorTroca(p.EX, sai, c, { tri, treino:todos }) || nao('Não achei substituto com o equipamento e as restrições atuais.');
    c.slots[k] = entra;
  } },
  poupar: { d:'Articulações que doem e devem ser poupadas. Troca todos os exercícios que as forçam. Lista completa; vazia libera tudo.', p:{ partes:[['joelho','ombro','lombar','punho']] }, f(c, { partes }) { c.poupar = Object.keys(PARTE_CORPO).filter(k => partes?.includes?.(k)); } },
  equipamento: { d:'Equipamento disponível. Adapta todos os treinos.', p:{ modo:['completa','halteres','corpo'] }, f(c, { modo }) { EQUIP[modo] ? c.equip = modo : nao('Escolha o equipamento.'); } },
  tempo: { d:'Minutos disponíveis por treino de força, de 15 a 75. Ajusta descanso, séries e blocos. 0 volta ao padrão de cerca de 45 minutos.', p:{ minutos:'número' }, f(c, { minutos }) { const m = +minutos; if (!m) c.tempo = null; else if (m < 15 || m > 75) nao('O treino precisa ter de 15 a 75 minutos.'); else c.tempo = m; } },
  foco: { d:'Dá mais séries semanais a um grupo muscular, trocando isolados de músculos pequenos. "nenhum" remove o foco.', p:{ grupo:[...Object.keys(FOCOS), 'nenhum'] }, f(c, { grupo }) { if (grupo !== 'nenhum' && !FOCOS[grupo]) nao('Escolha o músculo.'); c.foco = grupo === 'nenhum' ? null : grupo; } },
  repeticoes: { d:'Muda a faixa de repetições (ou segundos) e o salto de carga de um exercício.', p:{ exercicio:'id', de:'número', ate:'número', salto_kg:'?número' }, f(c, { exercicio, de, ate, salto_kg }) {
    const E = P.montar(c).EX[exercicio]; if (!E) nao('Não conheço esse exercício.'); de = Math.round(de); ate = Math.round(ate);
    if (!(de >= 1 && ate >= de)) nao('A faixa precisa ir do menor para o maior número.'); if (E.u !== 's' && (de < 3 || ate > 30)) nao('Use de 3 a 30 repetições. Fora disso a progressão deste plano não funciona.'); if (E.u === 's' && ate > 180) nao('Use até 180 segundos.');
    c.faixa[exercicio] = { r:[de, ate], p:salto_kg === undefined || salto_kg === null || salto_kg === '' ? E.p : +salto_kg };
  } },
  anotar_carga: { d:'Liga ou desliga a anotação do peso de cada série na musculação. Desligada, o treino pede só as repetições e não sugere carga. Não tem a ver com o peso do corpo.', p:{ anotar:'verdadeiro para anotar, falso para não anotar' }, f(c, { anotar }) { c.carga = !!anotar; } },
  descanso: { d:'Segundos de descanso de um bloco do treino (par de exercícios ou exercício sozinho), contando de 1.', p:{ treino:LETRAS, bloco:'número do bloco', segundos:'número' }, f(c, { treino, bloco, segundos }) { if (!P.montar(c).TREINOS[treino]?.tri[bloco-1]) nao('Esse bloco não existe no treino.'); if (!(segundos >= 20 && segundos <= 240)) nao('O descanso vai de 20 a 240 segundos.'); c.desc[`${treino}-${bloco-1}`] = Math.round(segundos); } },
  novo_exercicio: { d:'Cadastra um exercício que não existe no app. Se vierem "treino" e "sai", já entra no lugar.', p:{ nome:'texto', musculo:Object.keys(MUSCULOS), equipamento:['barra','maq','polia','hal','corpo'], unidade:['kg','hal','corpo','s'], de:'número', ate:'número', composto:'?verdadeiro se mexe várias articulações', forca:[['joelho','ombro','lombar','punho'],'?'], treino:'?letra do treino', sai:'?id' }, f(c, x) {
    const n = limpo(x.nome); if (n.length < 3) nao('Dê um nome ao exercício.'); if (!MUSCULOS[x.musculo]) nao('Diga qual músculo ele trabalha.');
    if (Object.values(P.montar(c).EX).some(e => e.n.toLowerCase() === n.toLowerCase())) nao(`${n} já existe no app.`);
    const de = Math.round(+x.de || 8), ate = Math.round(+x.ate || 12); if (de < 1 || ate < de) nao('Confira a faixa de repetições.');
    const id = proximo(c.ex), u = ['kg','hal','corpo','s'].includes(x.unidade) ? x.unidade : 'kg';
    c.ex[id] = { n, r:[de, ate], p:u === 'kg' ? 2.5 : u === 'hal' ? 2 : 0, u, d:'Exercício que você cadastrou.', m:x.musculo, s:[], q:x.equipamento || (u === 'hal' ? 'hal' : u === 'kg' ? 'maq' : 'corpo'), c:x.composto ? 1 : 0, x:x.forca || [] };
    if (x.treino && x.sai) OPS.trocar_exercicio.f(c, { treino:x.treino, sai:x.sai, entra:id });
  } },
  semana: { d:'Dias da semana (0 domingo a 6 sábado) para força e corrida (1 a 3 dias, sem contar a coringa). Força: de 2 a 5 dias no plano original (o quarto e o quinto são treinos curtos, só de superiores); num treino montado, o mesmo número de dias dele. O app decide o melhor treino para cada dia.', p:{ forca:'lista de números', corrida:'lista de números', coringa:'?verdadeiro para ter a corrida coringa, opcional; falso para tirar' }, f(c, { forca, corrida, coringa }) {
    const L = P.letrasDe(c), a = listaDias(forca ?? L.filter(t => c.dias[t] !== null).map(t => c.dias[t])), b = listaDias(corrida ?? ['l','q','g'].filter(k => c.dias[k] !== null).map(k => c.dias[k])), x = coringa ?? c.dias.x !== null;
    if (a.length < 2 || a.length > 5) nao('Este plano tem de 2 a 5 dias de musculação.'); if (b.length < 1 || b.length > 3) nao('Escolha de 1 a 3 dias de corrida.');
    c.dias = organizar(a, b, undefined, undefined, x); c.sem = {}; // os dias novos valem para todas as semanas
  } },
  mover: { d:'Move um único treino (pela letra) ou corrida (l leve, q forte, x coringa, g longa) para outro dia da semana, trocando com o que estiver lá do mesmo tipo.', p:{ item:[...LETRAS,'l','q','x','g'], dia:'número de 0 domingo a 6 sábado' }, f(c, { item, dia }) {
    if (!(item in c.dias) || (LETRAS.includes(item) && !P.letrasDe(c).includes(item))) nao('Escolha o que mover.'); dia = +dia; if (!Number.isInteger(dia) || dia < 0 || dia > 6) nao('Escolha o dia.');
    const tipo = LETRAS.includes(item) ? LETRAS : ['l','q','x','g'], la = tipo.find(k => k !== item && c.dias[k] === dia); if (la) c.dias[la] = c.dias[item] ?? (la === 'x' ? null : nao('Esse dia já tem outra sessão. Escolha um dia livre.')); c.dias[item] = dia; esquecer(c, [item, la]);
  } },
  // dias: { item: dia da semana, ou null para tirar }. semana: a segunda-feira, quando vale só para aquela semana.
  dias: { d:'Muda ou tira treinos (A a E) e corridas (l leve, q forte, x coringa, g longa) da semana.', p:{ dias:'item e dia', semana:'?segunda-feira da única semana que muda' }, f(c, { dias, semana }) {
    const l = Object.entries(dias || {}); if (!l.length || l.some(([k, v]) => !(k in c.dias) || k === 'F' || !(v === null || (Number.isInteger(v) && v >= 0 && v <= 6)))) nao('Escolha o que mudar e o dia.');
    if (semana !== undefined && P.segundaDe(semana) !== semana) nao('Confira a semana.');
    const novo = { ...(semana ? P.diasDaSemana(c, semana) : c.dias), ...dias }; if (l.some(([k, v]) => v !== null && (LETRAS.includes(k) ? LETRAS : ['l','q','x','g']).some(z => z !== k && novo[z] === v))) nao('Nesse dia já tem outra sessão do mesmo tipo. Escolha outro dia.');
    if (!semana) { Object.assign(c.dias, dias); return esquecer(c, Object.keys(dias)); }
    const { km, ...d } = P.diasDaSemana(c, semana); c.sem[semana] = { ...Object.fromEntries(Object.entries({ ...d, ...dias }).filter(([k, v]) => v !== c.dias[k])), ...(km ? { km } : {}) };
  } },
  distancia: { d:'Distância, em km, da corrida leve, da coringa ou da longa. Com "ate", sobe meio quilômetro por semana.', p:{ corrida:['l','x','g'], km:'número', ate:'?número', desde:'?segunda-feira da primeira semana', semana:'?segunda-feira da única semana que muda' }, f(c, { corrida, km, ate, desde, semana }) {
    const L = { l:[2, 15], x:[2, 10], g:[4, 25] }[corrida]; if (!L) nao('Escolha a corrida leve, a coringa ou a longa.');
    for (const v of [km, ate]) if (v !== undefined && !(v >= L[0] && v <= L[1])) nao(`A ${CORRIDAS[corrida].toLowerCase()} vai de ${L[0]} a ${L[1]} km neste plano.`);
    if (ate !== undefined && ate <= km) nao('A segunda distância precisa ser maior que a primeira.'); if (semana !== undefined && P.segundaDe(semana) !== semana) nao('Confira a semana.'); if ((semana ? P.diasDaSemana(c, semana) : c.dias)[corrida] === null) nao(`A ${CORRIDAS[corrida].toLowerCase()} não está na sua semana. Coloque um dia para ela antes.`);
    if (semana && semanaDoTeste(c, semana)) nao('Nessa semana tem o teste de 5 km, e as distâncias ficam como estão.');
    if (semana) { const s = c.sem[semana] ||= {}; s.km = { ...s.km, [corrida]:km }; return; }
    c.km[corrida] = ate ? { km, ate, desde } : { km }; esquecerKm(c, corrida);
  } },
  inicio: { d:'Segunda-feira em que o bloco de 6 semanas começa (AAAA-MM-DD). Serve para adiar ou para recomeçar o bloco.', p:{ data:'texto' }, f(c, { data }, hoje = diaLocal()) {
    if (!/^\d{4}-\d\d-\d\d$/.test(data) || Number.isNaN(Date.parse(data))) nao('Confira a data.'); const dif = (Date.parse(P.segundaDe(data)) - Date.parse(P.segundaDe(hoje)))/864e5;
    if (dif < -35) nao('Esse bloco já teria terminado. Escolha uma data mais recente.'); if (dif > 84) nao('Escolha uma data nos próximos 3 meses.'); c.inicio = P.segundaDe(data);
  } },
  marca: { d:'Tempo atual, em segundos, em 5 km e/ou 10 km. Recalcula todos os ritmos.', p:{ cinco:'?segundos nos 5 km', dez:'?segundos nos 10 km' }, f(c, { cinco, dez }) {
    cinco = +cinco || null; dez = +dez || null; if (!cinco && !dez) nao('Informe pelo menos um tempo.');
    if (cinco && (cinco < 780 || cinco > 3600)) nao('Confira o tempo dos 5 km.'); if (dez && (dez < 1620 || dez > 7800)) nao('Confira o tempo dos 10 km.');
    if (cinco && dez && dez < cinco*2) nao('O ritmo dos 10 km não pode ser mais rápido que o dos 5 km. Atualize os dois tempos.'); c.marca = {}; if (cinco) c.marca[5] = cinco; if (dez) c.marca[10] = dez;
  } },
  volume_corrida: { d:'Volume da corrida leve, da coringa e da longa, em % do plano, de 60 a 120. A corrida forte e o teste não mudam.', p:{ porcento:'número' }, f(c, { porcento }) { const v = +porcento; if (!(v >= 60 && v <= 120)) nao('O volume vai de 60% a 120% do plano.'); c.volume = Math.round(v); } },
  perfil: { d:'Dados de quem usa o app, para calcular calorias e proteína. Só os informados mudam; no primeiro preenchimento, peso, altura, idade e sexo são obrigatórios. Use apenas o que a pessoa disser. "apagar" remove todos os dados do perfil e volta à dieta de exemplo.', p:{ kg:'?número, peso em quilos', cm:'?número, altura em centímetros', idade:'?número de anos', sexo:['f','m','?'], gestante:'?verdadeiro se está grávida ou amamentando', apagar:'?verdadeiro para apagar' }, f(c, x, hoje = diaLocal()) {
    const antes = c.perfil; if (x.apagar) { c.perfil = null; c.kcal = 0; c.prot = null; return; }
    const tem = v => v !== undefined && v !== null && v !== '', p = { ...(antes || {}) }; for (const k of ['kg','cm','idade']) if (tem(x[k])) p[k] = Number(x[k]); if (tem(x.sexo)) p.sexo = x.sexo; if (tem(x.gestante)) p.gestante = !!x.gestante;
    if (p.cm > 1 && p.cm < 2.5) p.cm = Math.round(p.cm*100);
    for (const [k, n] of [['kg','o peso'],['cm','a altura'],['idade','a idade']]) if (!Number.isFinite(p[k])) nao(`Preencha ${n}.`); if (!['f','m'].includes(p.sexo)) nao('Escolha o sexo. A fórmula usa esse dado.');
    p.kg = Math.round(p.kg*10)/10; p.cm = Math.round(p.cm); p.idade = Math.floor(p.idade); p.gestante = p.sexo === 'f' && !!p.gestante;
    if (p.kg < 20 || p.kg > 300) nao('Confira o peso: use quilos, como 70,5.'); if (p.cm < 80 || p.cm > 230) nao('Confira a altura: use centímetros, como 170.'); if (p.idade < 8 || p.idade > 110) nao('Confira a idade.');
    const fora = !semConta(p) && foraDaFaixa(p); if (fora) nao({ idade:`A conta serve para adultos de ${FAIXA.idade.join(' a ')} anos.`, kg:`A conta serve para pesos de ${FAIXA.kg.join(' a ')} kg.`, cm:`A conta serve para alturas de ${FAIXA.cm.map(n => num(n/100, 2)).join(' a ')} m.` }[fora] + ' Fora disso ela erra demais. Confira o número ou procure um nutricionista.');
    // O ajuste feito à mão valia para outra base. Com o perfil já em uso, ele é da própria pessoa e continua.
    if (!antes || semConta(antes) || semConta(p)) { c.kcal = 0; c.prot = null; }
    c.perfil = { ...p, d:antes && ['kg','cm','idade','sexo'].every(k => antes[k] === p[k]) && !!antes.gestante === p.gestante ? antes.d : hoje };
    if (c.kcal < 0 && !semConta(p)) { const z = { ...P.arrumar(c), kcal:0 }; c.kcal = Math.min(0, Math.max(c.kcal, P.minimoKcal(z) - diasLeves(z, P.montar(z)))); }
  } },
  dieta: { d:'Qual dieta seguir.', p:{ plano:['ideal','apertada','mediana'] }, f(c, { plano }) { if (!P.PLANOS[plano]) nao('Escolha a dieta.'); comConta(c); if (plano === 'apertada' && c.perfil && semCorte(c.perfil)) nao('Seu peso já é baixo para a altura. A dieta Apertada não serve para você agora.'); c.plano = plano; } },
  calorias: { d:'Soma ou tira calorias por dia em relação à dieta original, de -400 a 600. É o valor total, não um acréscimo ao ajuste atual.', p:{ delta:'número' }, f(c, { delta }) { const k = Math.round(+delta/10)*10; if (!(k >= -400 && k <= 600)) nao('O ajuste vai de 400 kcal a menos até 600 a mais.', 'O delta vai de -400 a 600.'); comConta(c); if (k < 0 && c.perfil && semCorte(c.perfil)) nao('Seu peso já é baixo para a altura, então não corto calorias.'); const min = P.minimoKcal(c), b = diasLeves(c, P.montar({ ...c, kcal:0 })) + k; c.kcal = k;
    if (b < min && k < 0) nao(`Isso deixaria o dia com ${num(b,0)} kcal. ${c.perfil ? `O mínimo para o seu perfil é ${num(min,0)} kcal` : `Abaixo de ${num(min,0)} kcal você perde músculo e corrida`}, então não aplico.`); } },
  proteina: { d:'Gramas de proteína por dia, de 110 a 220 ou, com perfil preenchido, de 1,6 a 2,4 g por quilo. As calorias não mudam. 0 volta ao padrão.', p:{ gramas:'número' }, f(c, { gramas }) { comConta(c); const g = Math.round(+gramas), [a, b] = c.perfil ? faixaProt(c.perfil) : [110, 220]; if (!g) c.prot = null; else if (g < a || g > b) nao(`Use de ${a} a ${b} g de proteína.`); else c.prot = g; } },
  refeicoes: { d:'Número de refeições no dia: 3 (sem lanche) ou 4.', p:{ quantas:[3,4] }, f(c, { quantas }) { c.refs = +quantas === 3 ? 3 : 4; } },
  horarios: { d:'Horários da rotina, em "HH:MM". Só os informados mudam.', p:{ cafe:'?', almoco:'?', lanche:'?', jantar:'?', treino:'?', corrida:'?', longao:'?' }, f(c, x) { let n = 0; for (const k in c.horas) if (x[k]) { const m = /^(\d{1,2}):(\d\d)$/.exec(x[k]); if (!m || m[1] > 23 || m[2] > 59) nao('Confira os horários.'); c.horas[k] = m[1]*60 + +m[2]; n++; } if (!n) nao('Informe pelo menos um horário.'); } },
  nao_como: { d:'Alimentos que não devem aparecer no cardápio. Troca por equivalentes e recalcula as porções. Lista completa; vazia libera tudo.', p:{ alimentos:'lista de ids' }, f(c, { alimentos }) {
    c.fora = [...new Set(alimentos || [])].filter(a => P.montar({ ...c, fora:[] }).ALIMENTOS[a]);
    const p = P.montar(c); for (const r of p.REFS) if (!p.CARDAPIO[r].some(o => !o.ruim)) nao(`Sem esses alimentos não consigo montar ${({ cafe:'o café', almoco:'o almoço', lanche:'o lanche', jantar:'o jantar' })[r]} com proteína suficiente. Cadastre um alimento que você come ou monte um prato seu.`);
  } },
  trocar_alimento: { d:'Troca um alimento por outro em um prato do cardápio e recalcula as gramas.', p:{ prato:'id do prato', sai:'id do alimento', entra:'id do alimento' }, f(c, { prato, sai, entra }) {
    const p = P.montar(c), o = p.REFS.flatMap(r => p.CARDAPIO[r]).find(x => x.id === prato); if (!o) nao('Não achei esse prato.'); if (!p.ALIMENTOS[entra]) nao('Não conheço esse alimento. Cadastre antes.'); if (!o.i.includes(sai)) nao(`${p.ALIMENTOS[sai]?.n || 'Esse alimento'} não está nesse prato.`);
    if (o.i.includes(entra)) nao(`${p.ALIMENTOS[entra].n} já está nesse prato.`); if (c.fora.includes(entra)) nao(`Você marcou que não come ${p.ALIMENTOS[entra].n.toLowerCase()}.`);
    const t = c.itens[prato] ||= {}, raiz = Object.keys(t).find(k => t[k] === sai) || sai; if (raiz === entra) delete t[raiz]; else t[raiz] = entra; if (!Object.keys(t).length) delete c.itens[prato];
    const n = P.montar(c).CARDAPIO; if (!Object.values(n).flat().some(x => x.id === prato)) nao(`Com ${p.ALIMENTOS[entra].n.toLowerCase()} no lugar, esse prato não fecha a proteína da refeição. Troque por algo do mesmo grupo.`);
  } },
  novo_alimento: { d:'Cadastra um alimento com os valores do rótulo, por 100 g.', p:{ nome:'texto', grupo:Object.keys(GRUPOS), kcal:'número', proteina:'número', gordura:'número', carboidrato:'número' }, f(c, x) {
    const n = limpo(x.nome), v = [x.kcal, x.proteina, x.gordura, x.carboidrato].map(Number); if (n.length < 2) nao('Dê um nome ao alimento.'); if (!GRUPOS[x.grupo]) nao('Escolha o grupo do alimento.');
    if (v.some(z => !Number.isFinite(z) || z < 0) || v[0] > 900 || v[1]+v[2]+v[3] > 101) nao('Confira os valores por 100 g: a soma de proteína, gordura e carboidrato não passa de 100.');
    const k = 4*v[1] + 9*v[2] + 4*v[3]; if (Math.abs(k - v[0]) > Math.max(40, v[0]*.25)) { const t = `Os números não fecham: pelos nutrientes seriam ${num(k,0)} kcal. Confira se tudo está por 100 g.`; nao(t); }
    c.alim[proximo(c.alim)] = { n, g:x.grupo, v };
  } },
  novo_prato: { d:'Cria um prato com alimentos do app. As gramas são calculadas para bater a meta.', p:{ refeicao:['cafe','almoco','lanche','jantar'], nome:'texto', alimentos:'lista de ids, de 2 a 8' }, f(c, x) {
    const A = P.montar(c).ALIMENTOS, i = [...new Set(x.alimentos || [])].filter(a => A[a]); if (!['cafe','almoco','lanche','jantar'].includes(x.refeicao)) nao('Escolha a refeição.'); if (limpo(x.nome).length < 3) nao('Dê um nome ao prato.'); if (i.length < 2) nao('Escolha pelo menos 2 alimentos.');
    c.pratos[proximo(c.pratos)] = { ref:x.refeicao, n:limpo(x.nome), i:i.slice(0, 8) };
  } },
  suplemento: { d:'Adiciona ou remove um suplemento da lista diária.', p:{ acao:['adicionar','remover'], id:'?id, para remover', nome:'?texto, para adicionar', dose:'?texto' }, f(c, x) {
    if (x.acao === 'remover') { if (c.sup.meus[x.id]) delete c.sup.meus[x.id]; else if (['creatina','multi','shot','arginina'].includes(x.id)) c.sup.fora = [...new Set([...c.sup.fora, x.id])]; else nao('Não achei esse suplemento.'); }
    else { if (limpo(x.nome).length < 2) nao('Dê o nome do suplemento.'); c.sup.meus[proximo(c.sup.meus)] = { n:limpo(x.nome), q:limpo(x.dose, 80) }; }
  } },
  original: { d:'Volta ao plano original. "tudo" não apaga treinos, corridas nem peso registrados, nem os tempos de 5 e 10 km.', p:{ parte:['treino','corrida','comida','tudo'] }, f(c, { parte }) {
    const K = { treino:['tempo','foco','poupar','equip','slots','faixa','desc'], corrida:['volume','km'], comida:['kcal','prot','refs','fora','itens','sup'] }; K.tudo = [...K.treino, ...K.corrida, ...K.comida, 'dias', 'sem', 'horas', 'plano'];
    if (!K[parte]) nao('Escolha o que voltar ao original.');
    for (const k of K[parte]) c[k] = structuredClone(P.PADRAO[k]); if (K[parte].includes('km')) for (const k of ['l','x','g']) esquecerKm(c, k);
  } },
};
// Aplica uma ou mais operações em cima dos ajustes atuais, sem gravar nada. propor também compara o antes e o depois, para a prévia.
export function executar(c0, ops, hoje) {
  let c = structuredClone(c0); for (const { op, p } of ops) { if (!OPS[op]) nao('Não sei fazer essa mudança.'); OPS[op].f(c, p || {}, hoje); c = P.arrumar(c); } return c;
}
export function propor(c0, ops, hoje) { const c = executar(c0, ops, hoje); return { c, mudou:comparar(c0, c), avisos:avisos(c, c0, hoje) }; }

// ---------- antes e depois ----------
const semanaTexto = (c, d) => [...LETRAS.filter(t => c.dias[t] === d).map(nomeTreino), ...['l','q','x','g'].filter(k => c.dias[k] === d).map(k => CORRIDAS[k].toLowerCase())].join(' e ') || 'descanso';
export function comparar(a, b) {
  const A = P.montar(a), B = P.montar(b), m = [], add = (onde, de, para) => { if (String(de) !== String(para)) m.push({ onde, de:String(de), para:String(para) }); };
  // Restrições ficam salvas mesmo quando nada do plano de hoje precisa mudar: elas valem para as próximas trocas.
  const partes = c => juntar(c.poupar.map(k => PARTE_CORPO[k].toLowerCase())) || 'nada', fora = (c, X) => juntar(c.fora.map(k => (X.ALIMENTOS[k] || B.ALIMENTOS[k])?.n.toLowerCase()).filter(Boolean)) || 'nada';
  add('Partes a poupar', partes(a), partes(b)); add('O que você não come', fora(a, A), fora(b, B)); add('Equipamento', EQUIP[a.equip], EQUIP[b.equip]); add('Músculo em foco', a.foco ? FOCOS[a.foco][0] : 'nenhum', b.foco ? FOCOS[b.foco][0] : 'nenhum');
  const anota = c => c.carga ? 'ligado' : 'desligado'; add('Anotar o peso dos exercícios', anota(a), anota(b));
  // Cada exercício, série e descanso que mudou.
  for (const t of LETRAS) {
    const x = A.TREINOS[t], y = B.TREINOS[t]; if (!x && !y) continue; if (!x || !y) { add(nomeTreino(t), x ? resumoTreino(x, A.EX) : 'não tinha', y ? resumoTreino(y, B.EX) : 'sai do plano'); continue; }
    for (let i = 0; i < Math.max(x.tri.length, y.tri.length); i++) {
      const u = x.tri[i], v = y.tri[i], k = `${nomeTreino(t)}, bloco ${i+1}`; if (!v || !u) { add(k, u ? 'fazia' : 'não fazia', v ? 'faz' : 'sai do treino'); continue; }
      u.ex.forEach((e, j) => add(k, A.EX[e].n, B.EX[v.ex[j]].n));
      const vt = z => `${P.voltas(z,3)} séries, ${z.desc} s de descanso`; if (P.voltas(u,3) !== P.voltas(v,3) || u.desc !== v.desc) add(k, vt(u), vt(v));
    }
    add(`Duração da musculação ${t}`, `${x.min} min`, `${y.min} min`);
  }
  // Quem não anota o peso só vê o salto de carga quando é ele que muda.
  const f = (E, salto) => `${faixaTxt(E)}${E.u === 's' ? ' s' : ' repetições'}${E.p && salto ? `, sobe de ${num(E.p)} em ${num(E.p)} kg` : ''}`, salto = k => b.carga || A.EX[k].p !== B.EX[k].p;
  // Faixa de repetições: só interessa a dos exercícios que estão em algum dos dois planos ou que a pessoa mudou.
  const noPlano = new Set([A, B].flatMap(X => Object.values(X.TREINOS).flatMap(w => w.tri.flatMap(x => x.ex)))), minha = k => JSON.stringify(a.faixa[k]) !== JSON.stringify(b.faixa[k]);
  for (const k in B.EX) A.EX[k] ? (noPlano.has(k) || minha(k)) && add(A.EX[k].n, f(A.EX[k], salto(k)), f(B.EX[k], salto(k))) : add('Exercício novo', 'não existia', B.EX[k].n);
  for (const d of [1,2,3,4,5,6,0]) add(DIAS[d], semanaTexto(a, d), semanaTexto(b, d));
  // O que muda só em uma semana aparece com a data.
  for (const s of [...new Set([...Object.keys(a.sem), ...Object.keys(b.sem)])].sort()) { const x = { dias:P.diasDaSemana(a, s) }, y = { dias:P.diasDaSemana(b, s) }; if (JSON.stringify(a.sem[s]) !== JSON.stringify(b.sem[s])) [1,2,3,4,5,6,0].forEach((d, i) => { const t = new Date(Date.parse(s) + i*864e5).toISOString(); add(`${DIAS[d]}, ${t.slice(8,10)}/${t.slice(5,7)}`, semanaTexto(x, d), semanaTexto(y, d)); });
    const plano = k => semanaDe(b, A, s)[k]?.km || semanaDe(b, B, s)[k]?.km; for (const k of ['l','x','g']) { const u = a.sem[s]?.km?.[k] ?? plano(k), v = b.sem[s]?.km?.[k] ?? plano(k); if ((a.sem[s]?.km?.[k] || b.sem[s]?.km?.[k]) && y.dias[k] !== null) add(`${CORRIDAS[k]}, semana de ${dataBR(s).slice(0, 5)}`, `${num(u)} km`, `${num(v)} km`); } }
  const kmTxt = (X, k) => { const l = X.SEMANAS.filter(w => w[k] && !w[k].teste).slice(0, 5).map(w => w[k].km); return !l.length ? 'fora da semana' : Math.min(...l) === Math.max(...l) ? `${num(l[0])} km` : `${num(Math.min(...l))} a ${num(Math.max(...l))} km`; }; for (const k of ['l','x','g']) if (JSON.stringify(a.km[k]) !== JSON.stringify(b.km[k])) add(CORRIDAS[k], kmTxt(A, k), kmTxt(B, k));
  add('Início do bloco', dataBR(a.inicio), dataBR(b.inicio));
  // O tempo aparece mesmo quando os ritmos dão iguais; sem isso, a prévia diria que nada mudou e ele não seria salvo.
  const tempos = c => P.semTempos(c) ? 'de exemplo' : [5,10].filter(k => c.marca[k]).map(k => `${k} km em ${relogio(c.marca[k])}`).join(', '); add('Seus tempos', tempos(a), tempos(b));
  for (const k in A.RITMOS) add(`Ritmo ${A.RITMOS[k].n.toLowerCase()}, por km`, A.RITMOS[k].f.map(ritmo).join(' a '), B.RITMOS[k].f.map(ritmo).join(' a '));
  const fx = X => { const l = X.SEMANAS.map(P.kmSemana); return `${num(Math.min(...l))} a ${num(Math.max(...l))} km`; }; add('Corrida por semana', fx(A), fx(B));
  add('Seus dados', perfilTexto(a.perfil), perfilTexto(b.perfil)); add('Dieta', A.PLANOS[a.plano].n, B.PLANOS[b.plano].n);
  const sb = semConta(b.perfil), dia = (X, c) => semConta(c.perfil) ? 'sem conta' : (c.plano === 'ideal' ? ['descanso','treino','longo'] : [c.plano]).map(k => num(X.METAS[k].kcal,0)).join(', ') + ' kcal', pr = (X, c) => semConta(c.perfil) ? 'sem conta' : `${X.METAS[c.plano === 'ideal' ? 'treino' : c.plano].p} g`;
  add(b.plano === 'ideal' && a.plano === 'ideal' ? 'Descanso, treino e corrida longa' : 'Calorias por dia', dia(A, a), dia(B, b)); add('Proteína por dia', pr(A, a), pr(B, b));
  // Perfil novo refaz todas as porções; um prato de exemplo mostra o tamanho da mudança.
  if (JSON.stringify(a.perfil) !== JSON.stringify(b.perfil)) { const k = c => c.plano === 'ideal' ? 'treino' : c.plano, u = A.CARDAPIO.almoco[0], v = B.CARDAPIO.almoco.find(o => o.id === u?.id), g = (X, o, c) => semConta(c.perfil) ? 'sem gramas' : o.i.map((z, i) => [z, o.q[k(c)][i]]).filter(([z, q]) => q && !X.ALIMENTOS[z].livre).slice(0, 3).map(([z, q]) => `${X.ALIMENTOS[z].n.toLowerCase()} ${q} g`).join(', '); if (v) add(`Exemplo de porção: ${v.n}`, g(A, u, a), g(B, v, b)); }
  add('Refeições', a.refs, b.refs);
  for (const r of ['cafe','almoco','lanche','jantar']) {
    const x = A.CARDAPIO[r] || [], y = B.CARDAPIO[r] || []; if (!x.length || !y.length) continue;
    for (const o of x) { const n = y.find(z => z.id === o.id); if (!n) add(NOME[r], o.n, 'sai do cardápio'); else { const s = o.i.filter(k => !n.i.includes(k)), e = n.i.filter(k => !o.i.includes(k)); if (s.length || e.length) add(o.n, s.length ? juntar(s.map(k => A.ALIMENTOS[k].n)) : 'como estava', e.length ? juntar(e.map(k => B.ALIMENTOS[k].n)) : 'retirado, porções refeitas'); } }
    for (const n of y) if (!x.some(o => o.id === n.id)) add(NOME[r], 'não tinha', `${n.n}: ${n.i.map((k, z) => `${B.ALIMENTOS[k].n.toLowerCase()}${sb ? '' : ` ${n.q.treino[z]} g`}`).join(', ')}`);
  }
  for (const k in B.ALIMENTOS) if (!A.ALIMENTOS[k]) add('Alimento novo', 'não existia', B.ALIMENTOS[k].n);
  const HN = { cafe:'Café', almoco:'Almoço', lanche:'Lanche', jantar:'Jantar', treino:'Musculação', corrida:'Corrida', longao:'Corrida longa' }; for (const k in HN) add(HN[k], hora(a.horas[k]), hora(b.horas[k]));
  const sn = X => X.SUPLEMENTOS.map(s => s.n); for (const s of sn(A)) if (!sn(B).includes(s)) add('Suplementos', s, 'sai da lista'); for (const s of sn(B)) if (!sn(A).includes(s)) add('Suplementos', 'não tinha', s);
  return m;
}
const resumoTreino = (w, EX) => `${w.foco}, ${w.min} min: ${w.tri.flatMap(x => x.ex).map(e => EX[e].n).join(', ')}`;
const NOME = { cafe:'Café da manhã', almoco:'Almoço', lanche:'Lanche', jantar:'Jantar' };

// ---------- avisos: só os que o novo plano cria ----------
function problemas(c) {
  const X = P.montar(c), a = new Map(), s = P.series(X, c), dias = Object.keys(X.TREINOS).filter(t => c.dias[t] !== null);
  for (const t of dias) X.TREINOS[t].tri.forEach((x, i) => { const v = {}; x.ex.forEach(e => (v[X.EX[e].m] ||= []).push(X.EX[e].n.toLowerCase())); for (const [m, l] of Object.entries(v)) if (l.length > 1) a.set(`bloco ${t}${i}${m}`, `No bloco ${i+1} da musculação ${t}, ${juntar(l)} usam o mesmo músculo. O segundo vai render menos: use menos carga nele.`); });
  for (const t of dias) for (const e of X.TREINOS[t].tri.flatMap(x => x.ex)) if (!P.serve(X.EX[e], c)) a.set(`proibido${t}${e}`, `Não achei substituto para ${X.EX[e].n.toLowerCase()} na musculação ${t}, e ele não combina com suas restrições. Pule esse exercício.`);
  if (dias.length) for (const m of ['quad','post','glut','peito','costas','ombro']) if (s[m] < 4) a.set('pouco'+m, `${MUSCULOS[m]} fica com ${num(s[m])} séries por semana. É pouco para crescer; dá no máximo para manter.`);
  for (const m in s) if (s[m] > 22) a.set('muito'+m, `${MUSCULOS[m]} passa de 22 séries por semana. Se o desempenho cair, diminua.`);
  for (const [k, n] of [['q','a corrida forte'],['g','a corrida longa']]) if (c.dias[k] !== null) { const j = dias.filter(t => c.dias[t] === c.dias[k]), h = Math.abs(c.horas.treino - c.horas[k === 'g' ? 'longao' : 'corrida']); if (j.length && (h < 360 || j.some(t => !EXTRA.includes(t)))) a.set('junto'+k, `${DIAS[c.dias[k]]} tem musculação ${juntar(j)} e ${n} no mesmo dia. Separe por pelo menos 6 horas.`); }
  for (const [k, n] of [['q','a corrida forte'],['g','a corrida longa']]) if (c.dias[k] !== null) { const p = P.pernaDe(X.TREINOS, X.EX), j = dias.filter(t => (c.dias[t]+1)%7 === c.dias[k] && p[t] >= 3); if (j.length) a.set('vespera'+k, `A musculação ${juntar(j)}, que pesa na perna, cai na véspera d${n}. A perna leva até 48 horas para descansar.`); }
  if (c.dias.q !== null && c.dias.g !== null) { const v = Math.min((c.dias.g-c.dias.q+7)%7, (c.dias.q-c.dias.g+7)%7); if (v === 1) a.set('colado', 'A corrida forte e a longa ficam em dias seguidos. É a combinação que mais machuca; deixe pelo menos um dia entre eles.'); }
  if (dias.length < 3) a.set('dois', dias.length ? `Com ${dias.length > 1 ? '2 treinos' : '1 treino'} de força por semana você mantém músculo e ganha devagar.` : 'Sem musculação, parte do peso perdido na dieta vem do músculo.');
  if (c.dias.l === null && c.dias.g !== null) a.set('corre', 'Sem a corrida leve, o volume cai e o fôlego evolui mais devagar.');
  if (c.volume > 110) a.set('vol', 'Mais de 110% do volume aumenta o risco de lesão. Se surgir dor que muda sua passada, volte para 100%.');
  const p = c.perfil, sem0 = semConta(p), b = X.METAS[c.plano === 'ideal' ? 'descanso' : c.plano];
  if (sem0) a.set('semconta', SEM_CONTA);
  else if (p) {
    if (semCorte(p)) a.set('magro', `Seu peso já é baixo para a altura. A conta mantém o peso, sem corte, e a dieta Apertada fica desligada.${imc(p) < 18.5 ? ' Vale procurar um médico ou nutricionista.' : ''}`);
    if (p.idade > 65) a.set('idade', 'Depois dos 65 anos a fórmula erra mais. Confirme as calorias e a proteína com um médico ou nutricionista.');
    if (imc(p) > 40) a.set('alto', 'Com esse peso, vale ter acompanhamento médico. A conta serve como ponto de partida.');
    if (!semCorte(p) && b.kcal <= P.minimoKcal(c)) a.set('piso', `O dia mais leve fica em ${num(b.kcal,0)} kcal, o mínimo para o seu perfil.`);
  } else if (b.kcal < 1900) a.set('baixo', `O dia mais leve fica com ${num(b.kcal,0)} kcal. Use por no máximo 4 semanas.`);
  if (c.refs === 3) a.set('tres', 'Com 3 refeições os pratos ficam maiores. Nos dias de corrida à noite, coma uma fruta 1 a 2 horas antes.');
  for (const r of X.REFS) for (const o of X.CARDAPIO[r]) if (o.fraca && !sem0) a.set('fraco'+o.id, `${o.n}: com esses alimentos a refeição não fecha bem a meta. Inclua uma fonte de ${fraco(o, X, r, c)}.`);
  return a;
}
function fraco(o, X) { return o.i.some(a => ['carne','po'].includes(X.GRUPOA[a])) ? 'carboidrato' : 'proteína'; }
export function avisos(depois, antes, hoje = diaLocal()) { const a = problemas(depois), daSemana = c => new Map(Object.keys(c?.sem || {}).flatMap(s => { const P0 = problemas({ ...c, sem:{} }); return [...problemas({ ...c, dias:P.diasDaSemana(c, s), sem:{} })].filter(([k, t]) => /^(junto|vespera|colado)/.test(k) && P0.get(k) !== t).map(([k, t]) => [s+k, t]); }));
  // Salto de distância: aumentar muito de uma vez é o que mais machuca quem corre.
  if (antes) { const X = P.montar(antes), Y = P.montar(depois), s0 = Date.parse(P.segundaDe(hoje)); for (const [k, n] of [['l','A corrida leve'],['x','A corrida coringa'],['g','A corrida longa']]) for (let i = 0; i < 8; i++) {
    const s = new Date(s0 + i*6048e5).toISOString().slice(0, 10), u = kmEm(antes, X, s, k), v = kmEm(depois, Y, s, k);
    if (u && v-u > 1 && v-.25 > u*1.1) { // .25 é o arredondamento de meio quilômetro
      a.set('salto'+k, `${n} sobe de ${num(u)} para ${num(v)} km na semana de ${dataBR(s).slice(0, 5)}. Aumentar mais de 10% de uma vez machuca mais: suba aos poucos.`); break; }
  } }
  const nova = daSemana(depois), velha = daSemana(antes); for (const [k, t] of nova) if (velha.get(k) !== t && ![...a.values()].includes(t)) a.set(k, t);
  const doi = antes && depois.poupar.some(x => !antes.poupar.includes(x));
  if (doi) a.set('dor', 'Trocar o exercício alivia, mas não trata. Se a dor for forte, inchar ou voltar a cada treino, pare e procure um médico ou fisioterapeuta.');
  if (antes && !semConta(depois.perfil) && depois.perfil && depois.perfil.d !== antes.perfil?.d) {
    const l = c => [c.kcal && `${c.kcal > 0 ? 'mais' : 'menos'} ${num(Math.abs(c.kcal),0)} kcal`, c.prot && `${c.prot} g de proteína`].filter(Boolean);
    if (!antes.perfil && l(antes).length) a.set('mao', `Seu ajuste à mão (${juntar(l(antes))}) volta ao padrão, porque valia para a dieta anterior.`);
    else if (l(depois).length) a.set('mao', `Seu ajuste à mão (${juntar(l(depois))}) continua valendo.`);
  }
  const b = antes ? problemas(antes) : new Map(); return [...a].filter(([k, t]) => b.get(k) !== t).map(x => x[1]); }

// ---------- calibração pela balança ----------
// Compara a queda real de peso com a esperada na dieta e sugere o ajuste de calorias. 1 kg de gordura: cerca de 7.700 kcal.
export function calibrar(c, tendenciaKgSemana) {
  if (tendenciaKgSemana === null) return null;
  if (semConta(c.perfil)) return null;
  const [a, b] = P.planosDe(c)[c.plano].perda, perda = -tendenciaKgSemana; if (perda >= a && perda <= b) return null;
  const d = ((a+b)/2 - perda)*7700/7, passo = Math.max(-200, Math.min(200, Math.round(-d/50)*50)); const k = Math.max(c.perfil && semCorte(c.perfil) ? 0 : -400, Math.min(600, c.kcal + passo)); return passo && k !== c.kcal ? k : null;
}

// ---------- entender texto livre sem internet ----------
export const simples = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9:,. ]/g, ' ').replace(/\s+/g, ' ').trim();
const VAZIAS = new Set('de da do das dos com na no em a o as os e para pra por um uma meu minha nao livre'.split(' '));
const pedacos = s => simples(s).split(' ').filter(w => w.length > 2 && !VAZIAS.has(w)).map(w => w.replace(/(oes|ais|es|s)$/, '').slice(0, 7));
// Acha nomes do catálogo dentro do texto, do mais completo para o menos.
export function achar(txt, lista, prefere = []) {
  const w = new Set(pedacos(txt)), r = Object.entries(lista).map(([k, x]) => { const p = pedacos(x.n.replace(/\(.*\)/, '')), n = p.filter(z => w.has(z)).length; return { k, n, q:n/p.length + (prefere.includes(k) ? .6 : 0) + (p.length && w.has(p[0]) ? .5 : -.4) }; }).filter(x => x.n && x.q >= .8);
  return r.sort((a, b) => b.n*1 + b.q - a.n*1 - a.q)[0]?.k || null;
}
const APELIDO = [[/\bleg\b|legpress/, 'leg'],[/bulgaro/, 'bulgaro'],[/hack/, 'hack'],[/subida|step/, 'subida'],[/agachamento|agachar/, 'agacho'],[/abdutora/, 'abdutora'],[/ponta do pe|canela|tibial/, 'pontape'],[/saltinho|salto/, 'saltinhos'],[/supino inclinado/, 'supinc'],[/supino/, 'supreto'],[/stiff|terra/, 'stiff'],[/puxada|pulley/, 'puxada'],[/barra fixa/, 'barra'],[/serrote/, 'serrote'],[/remada/, 'rembaixa'],[/desenvolvimento/, 'desenv'],[/elevacao lateral/, 'lateral'],[/triceps/, 'tricorda'],[/rosca|biceps/, 'roscapol'],[/prancha/, 'prancha'],[/panturrilha/, 'panturr'],[/extensora/, 'extensora'],[/flexora/, 'flexora'],[/flexao/, 'flexao'],[/elevacao pelvica|pelvica/, 'pelvica'],[/voador|peck/, 'voador'],[/crucifixo|crossover/, 'cross']];
export const exercicio = (t, X, prefere) => achar(t, X.EX, prefere) || APELIDO.find(([r]) => r.test(simples(t)))?.[1] || null;
const MESES = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
// A primeira chave encontrada no texto vale, então os nomes mais específicos vêm antes.
const BOI = ['patinho','moida','alcatra','contrafile','mignon','coxaomole','musculo'], PEIXE = ['tilapia','atum','salmao','sardinha','merluza'];
export const COMIDA = { lactose:['iogurte','minas','whey'], leite:['iogurte','minas','whey'], gluten:['pao','paoint','macarrao','aveia'], peixe:PEIXE, 'frutos do mar':['camarao'], 'contra file':['contrafile'], sobrecoxa:['sobrecoxa'], 'peito de frango':['frango'], frango:['frango','sobrecoxa'], porco:['lombo'], suin:['lombo'], 'carne de porco':['lombo'], 'carne suin':['lombo'], 'carne de boi':BOI, 'carne de vaca':BOI, 'carne bovin':BOI, 'carne de frango':['frango','sobrecoxa'],
  'carne moida':['moida'], 'carne vermelha':[...BOI, 'lombo'], carne:[...BOI, 'lombo', 'frango', 'sobrecoxa', ...PEIXE, 'camarao'], castanha:['castanha'], amendoim:['amendoim'], ovo:['ovo'], queijo:['minas'], legume:['legumes'], verdura:['legumes','salada'], brocoli:['legumes'], cenoura:['legumes'], abobrinha:['legumes'], salada:['salada'], tomate:['salada'], alface:['salada'] };
// ---------- dor e alergia ----------
const PARTE = { joelho:/joelho/, ombro:/ombro/, lombar:/lombar|coluna|\bdor(es)? nas? costas|costas (\w+ )?(doi|doem|doendo|trav)/, punho:/punho|pulso/ };
const DOI = /\bdor(es)?\b|dolorid|\bdo(i|em|eu|er)\b|doendo|machu[cq]|\bles(ao|ion)|poupar|incomod|inflam|inchad|inchou|torci\b|pontada|fisgada|tendinit|bursit|hernia|condromal/, RUIM = /\bruim\b|estral|operei|operad|cirurg|artros|travou|travad/;
const NAO_PASSOU = /\b(passou|passa|comecou|comeca|voltou|volta) a (\w+ )?(doer|incomodar|inchar|machucar)|\b(nao|nem|nunca) (\w+ ){0,2}(pass(a|ou)\b|melhor(a|ou|ando)\b|parou\b|para de (doer|incomodar)|para\s*$|sumi|sar(a|ou)\b)|\bnao (esta|ta|ficou|fica) (\w+ )?melhor\b|\bnao (\w+ )?sem dor|\bnao (doi|incomoda) (tanto|muito|sempre|so)\b|piorou|piorando/;
const PASSOU = /sem dor|\bnao (\w+ )?(doi|doem|doeu|doendo|incomod\w*|machuc\w*|poupar)|\bnao (sinto|tenho|tem|ha|estou com|esta com) (mais )?(\w+ )?dor|par(ei|ar|ou) de (doer|incomodar|poupar)|liberar?\b|melhor(ou|aram|ando)|(esta|ta|ficou|bem|muito) melhor\b|passou|parou|sumiu|sarou|curad/;
// Lê a frase por partes: "o joelho está sem dor, mas o ombro dói" libera um e poupa o outro. Na dúvida, vale a dor.
export function lerDor(t) {
  const dor = new Set(), livre = new Set(), geral = DOI.test(t); let antes = null, soltas = [], ult = [];
  for (const f of t.split(/[,.]| mas | porem | e /)) {
    const ps = Object.keys(PARTE).filter(k => PARTE[k].test(f)), st = NAO_PASSOU.test(f) || (geral && /\bainda\b|continua/.test(f) && !PASSOU.test(f)) ? dor : PASSOU.test(f) ? livre : DOI.test(f) || (ps.length && RUIM.test(f)) ? dor : null;
    if (st) { for (const k of ps.length || soltas.length ? [...ps, ...soltas] : ult) st.add(k); soltas = []; antes = st; }
    else if (antes && ps.length && f.trim().split(' ').length <= 4) ps.forEach(k => antes.add(k)); else soltas.push(...ps);
    if (ps.length) ult = ps;
  }
  // Parte citada longe da queixa, como em "a dor é no ombro do lado direito".
  if (geral && !dor.size && !livre.size) soltas.forEach(k => dor.add(k));
  for (const k of dor) livre.delete(k); const ordem = s => Object.keys(PARTE).filter(k => s.has(k)); return { dor:ordem(dor), livre:ordem(livre), semParte:geral && !dor.size && !livre.size && !PASSOU.test(t) };
}
// Sinais que pedem atendimento. Valem antes de qualquer ajuste, com ou sem a IA. "Peito" só não conta quando é claramente treino ou comida.
const ALARME = 'dor(?:es)?|dolorid\\w*|do(?:i|em|eu)|doendo|apert(?:o|ad[oa]|ando)|pressao|queim(?:acao|ando|ou)|pontadas?|fisgadas?|incomod\\w*';
const PEITO_DOI = new RegExp(`\\b(?:${ALARME})\\b (?:\\w+ ){0,8}(?:peito|torax)\\b|\\b(?:peito|torax) (?:\\w+ ){0,6}(?:${ALARME})\\b`);
const PEITO_TREINO = /\b(trein\w*|faz\w*|faco|fiz|series?|exercicios?|dia|malh\w*|supino|crucifixo|voador|musculacao) ((de|do|da|para|pra|o|a|mais|muito) )*peito\b|\bfoco (no|em) peito\b|\bpeito (do pe|de (frango|peru))\b/g;
const SEM_SINTOMA = /\b(sem|nao (tenho|sinto|tive|estou com|senti)) (mais )?(nenhuma )?(dor(es)? no peito|falta de ar|tontura)( (nem|e|ou) (dor no peito|falta de ar|tontura))*/g;
export function urgente(texto) {
  // O treino sai antes da pontuação: em "dor durante o treino, no peito", o peito é o lugar da dor.
  const t = simples(texto).replace(PEITO_TREINO, ' ').replace(/[,.:]/g, ' ').replace(/\s+/g, ' ').replace(SEM_SINTOMA, ' ').replace(/\bar condicionado|apertad[oa] de tempo|tempo apertado/g, ' ').replace(/\s+/g, ' ');
  return PEITO_DOI.test(t) || /\bfalt(a|ou|ando) (o |de )?ar\b|\bsem ar\b|sufoc|nao (consigo|conseguia|consegui) respirar|\btont(o|a|uras?)\b|\bzonz|desmai|palpitac|coracao (\w+ ){0,2}(dispar|aceler|falh)|vista (\w+ )?(escur|embac)|suor frio|braco (\w+ ){0,2}(dormente|formig)/.test(t);
}
export const soMelhora = texto => { const d = lerDor(simples(texto)); return !d.dor.length && !!d.livre.length; };
export const falaDeAlergia = texto => /alergi|intoler/.test(simples(texto));
// Todos os alimentos citados, e não só o primeiro. O nome mais específico vem antes: "peito de frango" não tira a sobrecoxa.
function alimentosDoTexto(t, X) {
  let r = t; const f = new Set();
  for (const k of Object.keys(COMIDA).sort((a, b) => b.length - a.length)) { const re = new RegExp(`\\b${k}\\w*`, 'g'); if (re.test(r)) { COMIDA[k].forEach(a => f.add(a)); r = r.replace(re, ' '); } }
  const w = pedacos(r); for (const [k, a] of Object.entries(X.ALIMENTOS)) { const p = pedacos(a.n); if (['peito','file'].includes(p[0]) ? w.includes(p[1]) : w.includes(p[0]) || (p.length > 1 && achar(r, { a }))) f.add(k); }
  // Alergia a castanha ou a amendoim: saem os dois, para um não entrar no lugar do outro.
  if (/alergi/.test(t) && (f.has('castanha') || f.has('amendoim') || /\bno(z|zes)\b|oleaginos/.test(t))) f.add('castanha').add('amendoim');
  return [...f];
}
// O que a frase diz sobre dor e alergia, com os alimentos citados. Dois trechos com a mesma leitura dizem o mesmo sobre a saúde.
export const lerSaude = (t, X) => { const alergia = falaDeAlergia(t); return { ...lerDor(t), alergia, alimentos:alergia ? alimentosDoTexto(t, X) : [] }; };
// Fala de comida, suplemento, exercício ou outro ajuste, e não dos dias da semana.
export const outroAssunto = (texto, c, X) => { const t = simples(texto); return entender(t, c, X).some(o => o.op !== 'equipamento') || !!exercicio(t, X, []) || alimentosDoTexto(t, X).length > 0; };
// X: o plano já montado, para quem lê vários pedaços da mesma frase.
export function entender(texto, c, X = P.montar(c)) {
  const t = simples(texto), r = []; let m;
  const TL = Object.keys(X.TREINOS), usados = TL.flatMap(k => X.TREINOS[k].tri.flatMap(x => x.ex)), letra = /(?:treino|musculacao) ([a-f])\b/.exec(t)?.[1]?.toUpperCase();
  // Dor e alergia vêm antes de viagem, tempo e foco. Na mesma frase, valem as duas.
  const D = lerSaude(t, X), al = D.alimentos.length ? [{ op:'nao_como', p:{ alimentos:[...new Set([...c.fora, ...D.alimentos])] } }] : [];
  if (D.dor.length || D.livre.length) return [{ op:'poupar', p:{ partes:[...new Set([...c.poupar, ...D.dor])].filter(x => !D.livre.includes(x)) } }, ...al];
  if (al.length) return al;
  if (/(so|apenas|somente) (com |tenho )?halter/.test(t)) return [{ op:'equipamento', p:{ modo:'halteres' } }];
  if (/academia completa|voltei ((pra|para|a) )+academia|(voltei|cheguei) (de|da|das) (viagem|ferias)/.test(t)) return [{ op:'equipamento', p:{ modo:'completa' } }];
  if (/\bem casa\b|sem equipamento|sem academia|academia fechad|viagem|viaj|hotel/.test(t)) return [{ op:'equipamento', p:{ modo:'corpo' } }];
  if (!/descanso|corr|km|\b\d+ ?k\b/.test(t) && (m = /(\d{2}) ?(min|minutos)\b/.exec(t)) && /tempo|tenho|treino|so |dura/.test(t)) return [{ op:'tempo', p:{ minutos:+m[1] } }];
  // "4,5 km" não é 5 km, e meta não é tempo atual.
  const meta = /quero|queria|meta|objetivo|sonho|pretendo|gostaria|vou (correr|fazer|fechar)/.test(t) && !/corri|fiz|fechei|completei|terminei|atualiz|registr|meu tempo|tempo atual/.test(t);
  if (!meta && (m = /(?:^|[^\d,.])(5|10) ?(km|k)\b.*?(?:(\d) ?h(?:oras?)? ?(?:e )?(?:(\d{1,2})(?!\d| ?k))?|(\d{2}) ?(?:min(?:utos?)?|:) ?(?:e )?(?:(\d{2})(?! ?k))?)/.exec(t)) && /tempo|corri|fiz|marca|fech|complet|termin/.test(t)) {
    const s = m[3] ? m[3]*3600 + (+m[4] || 0)*60 : m[5]*60 + (+m[6] || 0), p = P.semTempos(c) ? {} : { cinco:c.marca[5], dez:c.marca[10] }; p[m[1] === '5' ? 'cinco' : 'dez'] = s; if (p.cinco && p.dez && p.dez < p.cinco*2) delete p[m[1] === '5' ? 'dez' : 'cinco']; return [{ op:'marca', p }];
  }
  if (/bloco|recomec/.test(t) && (m = /\b(\d{1,2}) ?(?:\/|de )? ?(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)\w*(?: de (\d{4}))?/.exec(t))) { const mm = MESES.indexOf(m[2]) + 1, h = new Date(), an = m[3] || (new Date(h.getFullYear(), mm-1, +m[1]+40) < h ? h.getFullYear()+1 : h.getFullYear()); return [{ op:'inicio', p:{ data:`${an}-${String(mm).padStart(2,'0')}-${m[1].padStart(2,'0')}` } }]; }
  if ((m = /\b(3|tres|4|quatro) refeic/.exec(t))) return [{ op:'refeicoes', p:{ quantas:/3|tres/.test(m[1]) ? 3 : 4 } }];
  const FC = { peito:/peit/, costas:/costas/, ombro:/ombro/, braco:/braco|biceps|triceps/, perna:/perna|coxa|quadriceps/, gluteo:/glute|bunda/, abdomen:/abdom|barriga/ };
  if (/foc|prioriz|mais (volume|enfase|serie)|enfase|quero mais|\bmais (peit|costas|ombr|brac|glut|abdom)|aumentar (o|a)? ?(peit|costa|ombr|brac|pern|glut)/.test(t)) { const g = Object.keys(FC).find(k => FC[k].test(t)); if (g) return [{ op:'foco', p:{ grupo:g } }]; }
  if (/nao (como|gosto|posso comer|quero( mais)?( comer)?)|alergi|intoler|sem (lactose|gluten|leite|carne|ovo|peixe|queijo)|tir(a|e|ar) (o |a )?(atum|ovo|queijo|leite|feijao|arroz|peixe|whey)|enjoei|odeio/.test(t)) {
    const f = alimentosDoTexto(t, X); if (f.length) return [{ op:'nao_como', p:{ alimentos:[...new Set([...c.fora, ...f])] } }];
  }
  if (/troc|substitu|tir(a|e|ar)|mud(a|e|ar)|no lugar|em vez|prefiro|ocupad|nao (gosto|quero|consigo)/.test(t)) {
    let sai, entra; const q = /^(.*?)\b(?:por|pelo|pela|no lugar d[eoa]|em vez d[eoa]|ao inves d[eoa])\b(.*)$/.exec(t);
    if (q) { const inv = /no lugar|em vez|ao inves/.test(t), a = exercicio(q[1], X, usados), b = exercicio(q[2], X, inv ? usados : []); [sai, entra] = inv ? [b, a] : [a, b]; } else sai = exercicio(t, X, usados);
    if (sai && !usados.includes(sai)) sai = usados.find(u => X.EX[u].m === X.EX[sai].m && X.EX[u].c === X.EX[sai].c) || null;
    if (sai && entra !== sai) return TL.filter(L => (letra ? L === letra : true) && onde(X.TREINOS, L, sai) && !(entra && onde(X.TREINOS, L, entra))).map(L => ({ op:'trocar_exercicio', p:{ treino:L, sai, ...(entra ? { entra } : {}) } }));
  }
  if ((m = /\b(mais|menos|aument\w*|diminu\w*|reduz\w*) (?:a )?protein/.exec(t))) return [{ op:'proteina', p:{ gramas:(c.prot || X.METAS[c.plano === 'ideal' ? 'treino' : c.plano].p) + (/mais|aument/.test(m[1]) ? 10 : -10) } }];
  if (/tir(a|e|ar)|parar? (de tomar|com)|nao (quero|vou|tomo)( mais)?( tomar)?|cort(a|e|ar)/.test(t)) { const s = X.SUPLEMENTOS.find(z => simples(z.n).split(' ').some(w => w.length > 3 && new RegExp(`\\b${w}`).test(t))); if (s) return [{ op:'suplemento', p:{ acao:'remover', id:s.id } }]; }
  if (/mais calor|mais comida|com fome|muita fome|comer mais/.test(t)) return [{ op:'calorias', p:{ delta:Math.min(600, c.kcal+100) } }];
  if (/menos calor|menos comida|comer menos/.test(t)) return [{ op:'calorias', p:{ delta:Math.max(-400, c.kcal-100) } }];
  if ((m = /dieta (ideal|apertada|mediana)/.exec(t))) return [{ op:'dieta', p:{ plano:m[1] } }];
  if (/original|desfaz(er)? tudo|comecar do zero|resetar/.test(t)) return [{ op:'original', p:{ parte:/treino/.test(t) ? 'treino' : /corrida/.test(t) ? 'corrida' : /comida|dieta/.test(t) ? 'comida' : 'tudo' } }];
  return r;
}
