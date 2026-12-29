// Ajustes: cada pedido vira uma operação. A operação devolve os ajustes novos; comparar() e avisos() olham o plano inteiro
// antes e depois, então nada muda sem aparecer na prévia. Botões, texto livre e assistente usam todos este arquivo.
import * as P from './plano.js';
import { GRUPOS } from './porcoes.js';
import { FAIXA, foraDaFaixa, semConta, semCorte, imc, faixaProt } from './perfil.js';
import { gerar, faixas, TEMPOS } from './montador.js';
const { MUSCULOS, FOCOS, PARTE_CORPO, EQUIP, DIAS, OBJETIVOS, NIVEIS, ESTILOS, CORRIDAS, juntar, limpo, faixaTxt, nomeTreino } = P;

// api: o que o assistente com IA recebe no lugar da mensagem, quando ela conta algo do corpo da pessoa.
export class Recusa extends Error { constructor(t, api) { super(t); this.api = api; } }
const nao = (t, api) => { throw new Recusa(t, api); }, SEM_CORTE = 'O app não aceita esse corte para esta pessoa. O motivo aparece para ela na tela.'; // o mesmo texto para peso baixo e para o mínimo do dia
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
  if (d.q !== null && d.q !== undefined && d.g !== null) { const v = Math.min((d.g-d.q+7)%7, (d.q-d.g+7)%7); c += v < 2 ? 5 : v === 2 ? 2 : 0; }
  // No plano, a E repete ombro e braço da B, então as duas não ficam em dias seguidos.
  if (PERNA === PESO && d.E != null && d.B != null && (d.E === (d.B+1)%7 || d.B === (d.E+1)%7)) c += 2;
  if (d.g !== 0 && d.g !== 6) c += 8; // a longa fica no fim de semana sempre que a pessoa corre em um desses dias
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
    if (c.prog && a.length !== L.length) nao(`Seu treino foi montado para ${L.length} dias de musculação. Para mudar quantos dias, refaça Montar meu treino.`);
    if (!c.prog && (a.length < 2 || a.length > 5)) nao('Este plano tem de 2 a 5 dias de musculação. Para 6 dias, use Montar meu treino.'); if (b.length < 1 || b.length > 3) nao('Escolha de 1 a 3 dias de corrida.');
    c.dias = c.prog ? organizar(a, b, L, P.pernaDe(c.prog.T, P.montar(c).EX), x) : organizar(a, b, undefined, undefined, x);
  } },
  mover: { d:'Move um único treino (pela letra) ou corrida (l leve, q forte, x coringa, g longa) para outro dia da semana, trocando com o que estiver lá do mesmo tipo.', p:{ item:[...LETRAS,'l','q','x','g'], dia:'número de 0 domingo a 6 sábado' }, f(c, { item, dia }) {
    if (!(item in c.dias) || (LETRAS.includes(item) && !P.letrasDe(c).includes(item))) nao('Escolha o que mover.'); dia = +dia; if (!Number.isInteger(dia) || dia < 0 || dia > 6) nao('Escolha o dia.');
    const tipo = LETRAS.includes(item) ? LETRAS : ['l','q','x','g'], la = tipo.find(k => k !== item && c.dias[k] === dia); if (la) c.dias[la] = c.dias[item] ?? (la === 'x' ? null : nao('Esse dia já tem outra sessão. Escolha um dia livre.')); c.dias[item] = dia;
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
  dieta: { d:'Qual dieta seguir.', p:{ plano:['ideal','apertada','mediana'] }, f(c, { plano }) { if (!P.PLANOS[plano]) nao('Escolha a dieta.'); comConta(c); if (plano === 'apertada' && c.perfil && semCorte(c.perfil)) nao('Seu peso já é baixo para a altura. A dieta Apertada não serve para você agora.', SEM_CORTE); c.plano = plano; } },
  calorias: { d:'Soma ou tira calorias por dia em relação à dieta original, de -400 a 600. É o valor total, não um acréscimo ao ajuste atual.', p:{ delta:'número' }, f(c, { delta }) { const k = Math.round(+delta/10)*10; if (!(k >= -400 && k <= 600)) nao('O ajuste vai de 400 kcal a menos até 600 a mais.', 'O delta vai de -400 a 600.'); comConta(c); if (k < 0 && c.perfil && semCorte(c.perfil)) nao('Seu peso já é baixo para a altura, então não corto calorias.', SEM_CORTE); const min = P.minimoKcal(c), b = diasLeves(c, P.montar({ ...c, kcal:0 })) + k; c.kcal = k;
    if (b < min && k < 0) nao(`Isso deixaria o dia com ${num(b,0)} kcal. ${c.perfil ? `O mínimo para o seu perfil é ${num(min,0)} kcal` : `Abaixo de ${num(min,0)} kcal você perde músculo e corrida`}, então não aplico.`, c.perfil && SEM_CORTE); } },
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
    const k = 4*v[1] + 9*v[2] + 4*v[3]; if (Math.abs(k - v[0]) > Math.max(40, v[0]*.25)) { const t = `Os números não fecham: pelos nutrientes seriam ${num(k,0)} kcal. Confira se tudo está por 100 g.`; nao(t, t); }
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
  montar_treino: { d:'Monta um treino de força novo, do zero, pelo questionário: objetivo, dias, tempo, formato e experiência. Troca os treinos e os dias de força; o plano de corrida continua. Use só quando a pessoa pedir um treino novo ou outro formato.', p:{ objetivo:Object.keys(OBJETIVOS), forca:'lista de dias de musculação (0 domingo a 6 sábado), de 2 a 6', corrida:'lista de dias de corrida, de 1 a 3, sem a coringa', minutos:TEMPOS, estilo:Object.keys(ESTILOS), nivel:Object.keys(NIVEIS), equipamento:['?completa','halteres','corpo'], poupar:[['joelho','ombro','lombar','punho'],'?'], foco:[...Object.keys(FOCOS), 'nenhum', '?'] }, f(c, x, hoje = diaLocal()) {
    if (!OBJETIVOS[x.objetivo]) nao('Escolha o objetivo.'); if (!NIVEIS[x.nivel]) nao('Diga há quanto tempo você treina.');
    const a = listaDias(x.forca), b = listaDias(x.corrida), min = +x.minutos, estilo = ESTILOS[x.estilo] ? x.estilo : 'dupla';
    if (a.length < 2 || a.length > 6) nao('Escolha de 2 a 6 dias de musculação.'); if (b.length < 1 || b.length > 3) nao('Escolha de 1 a 3 dias de corrida.'); if (!TEMPOS.includes(min)) nao('Escolha o tempo por treino.');
    if (x.equipamento) { if (!EQUIP[x.equipamento]) nao('Escolha o equipamento.'); c.equip = x.equipamento; }
    if (x.poupar) c.poupar = Object.keys(PARTE_CORPO).filter(k => x.poupar.includes?.(k));
    if (x.foco) c.foco = FOCOS[x.foco] ? x.foco : null;
    const g = gerar(c, { obj:x.objetivo, nivel:x.nivel, estilo, min, dias:a.length });
    if (Object.values(g.T).some(w => w.tri.length < 2)) nao('Com esse equipamento e essas dores não sobram exercícios para montar o treino. Libere uma parte do corpo ou escolha outro equipamento.');
    c.prog = { obj:x.objetivo, nivel:x.nivel, estilo, min, d:hoje, T:g.T }; c.slots = {}; c.desc = {}; c.tempo = null; c.faixa = faixas(x.objetivo, g.T);
    c.dias = organizar(a, b, Object.keys(g.T), g.perna, c.dias.x !== null);
  } },
  original: { d:'Volta ao plano original. "tudo" não apaga treinos, corridas nem peso registrados, nem os tempos de 5 e 10 km.', p:{ parte:['treino','corrida','comida','tudo'] }, f(c, { parte }) {
    const K = { treino:['prog','tempo','foco','poupar','equip','slots','faixa','desc'], corrida:['volume'], comida:['kcal','prot','refs','fora','itens','sup'] }; K.tudo = [...K.treino, ...K.corrida, ...K.comida, 'dias', 'horas', 'plano'];
    if (!K[parte]) nao('Escolha o que voltar ao original.');
    // O treino montado tem os próprios dias. Ao sair dele, a musculação volta para os dias do plano.
    if (c.prog && K[parte].includes('prog')) for (const t of LETRAS) c.dias[t] = P.PADRAO.dias[t];
    for (const k of K[parte]) c[k] = structuredClone(P.PADRAO[k]);
  } },
};
// Aplica uma ou mais operações em cima dos ajustes atuais, sem gravar nada.
export function propor(c0, ops, hoje) {
  let c = structuredClone(c0);
  for (const { op, p } of ops) { if (!OPS[op]) nao('Não sei fazer essa mudança.'); OPS[op].f(c, p || {}, hoje); c = P.arrumar(c); }
  return { c, mudou:comparar(c0, c), avisos:avisos(c, c0, hoje) };
}

// ---------- antes e depois ----------
const semanaTexto = (c, d) => [...LETRAS.filter(t => c.dias[t] === d).map(nomeTreino), ...['l','q','x','g'].filter(k => c.dias[k] === d).map(k => CORRIDAS[k].toLowerCase())].join(' e ') || 'descanso';
export function comparar(a, b) {
  const A = P.montar(a), B = P.montar(b), m = [], add = (onde, de, para) => { if (String(de) !== String(para)) m.push({ onde, de:String(de), para:String(para) }); };
  // Restrições ficam salvas mesmo quando nada do plano de hoje precisa mudar: elas valem para as próximas trocas.
  const partes = c => juntar(c.poupar.map(k => PARTE_CORPO[k].toLowerCase())) || 'nada', fora = (c, X) => juntar(c.fora.map(k => (X.ALIMENTOS[k] || B.ALIMENTOS[k])?.n.toLowerCase()).filter(Boolean)) || 'nada';
  add('Partes a poupar', partes(a), partes(b)); add('O que você não come', fora(a, A), fora(b, B)); add('Equipamento', EQUIP[a.equip], EQUIP[b.equip]); add('Músculo em foco', a.foco ? FOCOS[a.foco][0] : 'nenhum', b.foco ? FOCOS[b.foco][0] : 'nenhum');
  const anota = c => c.carga ? 'ligado' : 'desligado'; add('Anotar o peso dos exercícios', anota(a), anota(b));
  // Treino novo: um resumo por treino. Mesmo treino: cada exercício, série e descanso que mudou.
  if (JSON.stringify(a.prog?.T) !== JSON.stringify(b.prog?.T)) {
    add('Formato', formato(a), formato(b));
    for (const t of LETRAS) { const x = A.TREINOS[t], y = B.TREINOS[t]; if (x || y) add(nomeTreino(t), x && a.dias[t] !== null ? resumoTreino(x, A.EX) : 'não tinha', y ? resumoTreino(y, B.EX) : 'sai do plano'); }
    const ms = ['peito','costas','ombro','quad','post','glut','bic','tri'], lst = s => ms.map(m => `${MUSCULOS[m].toLowerCase()} ${num(s[m])}`).join(', ');
    add('Séries por semana', lst(P.series(A, a)), lst(P.series(B, b)));
  } else for (const t of LETRAS) {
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
const formato = c => c.prog ? `${ESTILOS[c.prog.estilo]}, ${Object.keys(c.prog.T).length} dias, ${OBJETIVOS[c.prog.obj].toLowerCase()}` : 'Plano de 6 semanas, em pares';
const resumoTreino = (w, EX) => `${w.foco}, ${w.min} min: ${w.tri.flatMap(x => x.ex).map(e => EX[e].n).join(', ')}`;
const NOME = { cafe:'Café da manhã', almoco:'Almoço', lanche:'Lanche', jantar:'Jantar' };

// ---------- avisos: só os que o novo plano cria ----------
function problemas(c) {
  const X = P.montar(c), a = new Map(), s = P.series(X, c), dias = Object.keys(X.TREINOS).filter(t => c.dias[t] !== null);
  for (const t of dias) X.TREINOS[t].tri.forEach((x, i) => { const v = {}; x.ex.forEach(e => (v[X.EX[e].m] ||= []).push(X.EX[e].n.toLowerCase())); for (const [m, l] of Object.entries(v)) if (l.length > 1) a.set(`bloco ${t}${i}${m}`, `No bloco ${i+1} da musculação ${t}, ${juntar(l)} usam o mesmo músculo. O segundo vai render menos: use menos carga nele.`); });
  for (const t of dias) for (const e of X.TREINOS[t].tri.flatMap(x => x.ex)) if (!P.serve(X.EX[e], c)) a.set(`proibido${t}${e}`, `Não achei substituto para ${X.EX[e].n.toLowerCase()} na musculação ${t}, e ele não combina com suas restrições. Pule esse exercício.`);
  for (const m of ['quad','post','glut','peito','costas','ombro']) if (s[m] < 4) a.set('pouco'+m, `${MUSCULOS[m]} fica com ${num(s[m])} séries por semana. É pouco para crescer; dá no máximo para manter.`);
  for (const m in s) if (s[m] > 22) a.set('muito'+m, `${MUSCULOS[m]} passa de 22 séries por semana. Se o desempenho cair, diminua.`);
  for (const [k, n] of [['q','a corrida forte'],['g','a corrida longa']]) if (c.dias[k] !== null) { const j = dias.filter(t => c.dias[t] === c.dias[k]), h = Math.abs(c.horas.treino - c.horas[k === 'g' ? 'longao' : 'corrida']); if (j.length && (h < 360 || c.prog || j.some(t => !EXTRA.includes(t)))) a.set('junto'+k, `${DIAS[c.dias[k]]} tem musculação ${juntar(j)} e ${n} no mesmo dia. Separe por pelo menos 6 horas.`); }
  for (const [k, n] of [['q','a corrida forte'],['g','a corrida longa']]) if (c.dias[k] !== null) { const p = P.pernaDe(X.TREINOS, X.EX), j = dias.filter(t => (c.dias[t]+1)%7 === c.dias[k] && p[t] >= 3); if (j.length) a.set('vespera'+k, `A musculação ${juntar(j)}, que pesa na perna, cai na véspera d${n}. A perna leva até 48 horas para descansar.`); }
  if (c.dias.q !== null) { const v = Math.min((c.dias.g-c.dias.q+7)%7, (c.dias.q-c.dias.g+7)%7); if (v === 1) a.set('colado', 'A corrida forte e a longa ficam em dias seguidos. É a combinação que mais machuca; deixe pelo menos um dia entre eles.'); }
  if (dias.length < 3) a.set('dois', 'Com 2 treinos de força por semana você mantém músculo e ganha devagar.');
  if (c.dias.l === null) a.set('corre', 'Sem a corrida leve, o volume cai e o fôlego evolui mais devagar.');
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
// Avisos que contam algo do corpo. Aparecem na prévia, mas não vão para o assistente com IA.
export const DO_CORPO = /^(magro|idade|alto|piso|fraco)/;
export function avisos(depois, antes, hoje, fora) { const a = problemas(depois), doi = antes && depois.poupar.some(x => !antes.poupar.includes(x));
  if (doi) a.set('dor', 'Trocar o exercício alivia, mas não trata. Se a dor for forte, inchar ou voltar a cada treino, pare e procure um médico ou fisioterapeuta.');
  if (antes && !semConta(depois.perfil) && depois.perfil && depois.perfil.d !== antes.perfil?.d) {
    const l = c => [c.kcal && `${c.kcal > 0 ? 'mais' : 'menos'} ${num(Math.abs(c.kcal),0)} kcal`, c.prot && `${c.prot} g de proteína`].filter(Boolean);
    if (!antes.perfil && l(antes).length) a.set('mao', `Seu ajuste à mão (${juntar(l(antes))}) volta ao padrão, porque valia para a dieta anterior.`);
    else if (l(depois).length) a.set('mao', `Seu ajuste à mão (${juntar(l(depois))}) continua valendo.`);
  }
  const b = antes ? problemas(antes) : new Map(); return [...a].filter(([k, t]) => b.get(k) !== t && !fora?.test(k)).map(x => x[1]); }

// ---------- calibração pela balança ----------
// Compara a queda real de peso com a esperada na dieta e sugere o ajuste de calorias. 1 kg de gordura: cerca de 7.700 kcal.
export function calibrar(c, tendenciaKgSemana) {
  if (tendenciaKgSemana === null) return null;
  if (semConta(c.perfil)) return null;
  const [a, b] = P.planosDe(c)[c.plano].perda, perda = -tendenciaKgSemana; if (perda >= a && perda <= b) return null;
  const d = ((a+b)/2 - perda)*7700/7, passo = Math.max(-200, Math.min(200, Math.round(-d/50)*50)); const k = Math.max(c.perfil && semCorte(c.perfil) ? 0 : -400, Math.min(600, c.kcal + passo)); return passo && k !== c.kcal ? k : null;
}

// ---------- entender texto livre sem internet ----------
const plano = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9:,. ]/g, ' ').replace(/\s+/g, ' ').trim();
const VAZIAS = new Set('de da do das dos com na no em a o as os e para pra por um uma meu minha nao livre'.split(' '));
const pedacos = s => plano(s).split(' ').filter(w => w.length > 2 && !VAZIAS.has(w)).map(w => w.replace(/(oes|ais|es|s)$/, '').slice(0, 7));
// Acha nomes do catálogo dentro do texto, do mais completo para o menos.
export function achar(txt, lista, prefere = []) {
  const w = new Set(pedacos(txt)), r = Object.entries(lista).map(([k, x]) => { const p = pedacos(x.n.replace(/\(.*\)/, '')), n = p.filter(z => w.has(z)).length; return { k, n, q:n/p.length + (prefere.includes(k) ? .6 : 0) + (p.length && w.has(p[0]) ? .5 : -.4) }; }).filter(x => x.n && x.q >= .8);
  return r.sort((a, b) => b.n*1 + b.q - a.n*1 - a.q)[0]?.k || null;
}
const APELIDO = [[/\bleg\b|legpress/, 'leg'],[/bulgaro/, 'bulgaro'],[/hack/, 'hack'],[/subida|step/, 'subida'],[/agachamento|agachar/, 'agacho'],[/abdutora/, 'abdutora'],[/ponta do pe|canela|tibial/, 'pontape'],[/saltinho|salto/, 'saltinhos'],[/supino inclinado/, 'supinc'],[/supino/, 'supreto'],[/stiff|terra/, 'stiff'],[/puxada|pulley/, 'puxada'],[/barra fixa/, 'barra'],[/serrote/, 'serrote'],[/remada/, 'rembaixa'],[/desenvolvimento/, 'desenv'],[/elevacao lateral/, 'lateral'],[/triceps/, 'tricorda'],[/rosca|biceps/, 'roscapol'],[/prancha/, 'prancha'],[/panturrilha/, 'panturr'],[/extensora/, 'extensora'],[/flexora/, 'flexora'],[/flexao/, 'flexao'],[/elevacao pelvica|pelvica/, 'pelvica'],[/voador|peck/, 'voador'],[/crucifixo|crossover/, 'cross']];
const exercicio = (t, X, prefere) => achar(t, X.EX, prefere) || APELIDO.find(([r]) => r.test(plano(t)))?.[1] || null;
const DIA = [['domingo',0],['segunda',1],['terca',2],['quarta',3],['quinta',4],['sexta',5],['sabado',6]];
const MESES = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const dias = t => DIA.map(([n, d]) => [t.indexOf(n), d]).filter(x => x[0] >= 0).sort((a, b) => a[0]-b[0]).map(x => x[1]);
// A primeira chave encontrada no texto vale, então os nomes mais específicos vêm antes.
const BOI = ['patinho','moida','alcatra','contrafile','mignon','coxaomole','musculo'], PEIXE = ['tilapia','atum','salmao','sardinha','merluza'];
export const COMIDA = { lactose:['iogurte','minas','whey'], leite:['iogurte','minas','whey'], gluten:['pao','paoint','macarrao','aveia'], peixe:PEIXE, 'frutos do mar':['camarao'], 'contra file':['contrafile'], sobrecoxa:['sobrecoxa'], 'peito de frango':['frango'], frango:['frango','sobrecoxa'], porco:['lombo'], suin:['lombo'], 'carne de porco':['lombo'], 'carne suin':['lombo'], 'carne de boi':BOI, 'carne de vaca':BOI, 'carne bovin':BOI, 'carne de frango':['frango','sobrecoxa'],
  'carne moida':['moida'], 'carne vermelha':[...BOI, 'lombo'], carne:[...BOI, 'lombo', 'frango', 'sobrecoxa', ...PEIXE, 'camarao'], castanha:['castanha'], amendoim:['amendoim'], ovo:['ovo'], queijo:['minas'], legume:['legumes'], verdura:['legumes','salada'], brocoli:['legumes'], cenoura:['legumes'], abobrinha:['legumes'], salada:['salada'], tomate:['salada'], alface:['salada'] };
// Dias de musculação pedidos por quantidade: "mais dois dias" soma aos atuais, "treinar 5 dias" é o total. null: o texto não fala disso.
// Só passa o que é claramente musculação. Na dúvida, é melhor dizer que não entendeu do que mexer na semana.
const NUMERO = { um:1, uma:1, dois:2, duas:2, tres:3, quatro:4, cinco:5, seis:6 }, QTD = `(\\d|${Object.keys(NUMERO).join('|')})`, ALVO = '(?:musculacao|academia|treinos?|treinar|malhar|forca)', NOMES = DIA.map(x => x[0]).join('|');
const SOMA = new RegExp(`\\bmais ${QTD} (?:dias?|treinos?)\\b|\\b${QTD} (?:dias?|treinos?) (?:(?:por|na|da) semana |(?:de|na|pra|para) (?:a )?${ALVO} )?(?:a mais|extras?)\\b|\\b(?:adicion\\w*|acrescent\\w*|inclu\\w*|som[ae]\\w*|aument\\w*|outr[oa]s?) (?:em )?${QTD} (?:dias?|treinos?)\\b`);
const TOTAL = new RegExp(`\\b(?:treinar|malhar|ir (?:n?a|pra|para a) academia) (?:(?:so|apenas|somente|ate|uns|umas|no maximo|musculacao|na academia) )*${QTD} (?:dias|vezes)\\b|\\b${QTD} (?:dias|vezes) (?:(?:por|na|da) semana )?(?:de|na|pra|para) (?:a )?${ALVO}\\b`);
// O que vem logo depois da quantidade: "mais um dia de folga", "mais um treino leve de corrida".
const OBJETO = new RegExp(`^(?: (?:(?:por|na|da) semana|a mais|extras?|(?:de|na|pra|para) (?:a )?${ALVO})\\b)*(?: (?:bem )?(?:leve|curto|rapido|forte|longo|pesado)s?)?(?: (?:d[aeo]s?|com|para|pra|pro|em|n[ao]s?) (?:(?:as?|os?|uma?|mais) )?([a-z0-9]+))?`);
const FORCA = /muscul|trein|academia|malh|forca/, SUPERIOR = /superior|brac|bicep|tricep|ombro|peit|costas|abdom|fortalec/, OUTRA = '(?:corr|tiro|long|cardio|aerobic|bike|bicicl|pedal|caminh|natac|nadar|yoga|ioga|pilates|futebol|luta)';
const TREINO_DE_OUTRA = new RegExp(`\\btrein\\w* (?:[a-z]+ )?(?:(?:de|para|pra) )?(?:a )?${OUTRA}`), E_CORRIDA = new RegExp(`\\b${QTD} (?:(?:dias?|treinos?|vezes) )?(?:(?:de|para|pra) )?(?:a )?${OUTRA}`), NEGA = /\bnao (?:\w+ ){0,3}?(?:mais|treinar|malhar)\b/;
const FORA = /\bfaz\b|\bha\b|atras|falt(ei|ou|ar)|perdi|pul(ei|ar)|descans|folga|livre|recuper|sem treinar|seguid|\bmenos\b|(por|ao) dia\b|es[st]a semana|amanha|dieta|comida|refeic|bloco|adiar/;
// Dias que o texto dá para uma corrida ou para descansar não são de musculação.
const DA_CORRIDA = new RegExp(`\\b(?:corr|long|tiro)\\w*(?:[ ,]|d[aeo]s?\\b|n[ao]s?\\b|e\\b|[ao]\\b|(?:feira|leve|forte|coringa)\\b|(?:continu|fic|permanec)\\w*|${NOMES})*`, 'g');
const DE_FOLGA = new RegExp(`\\b(?:${NOMES})(?: feira)? (?:(?:fica|continua|segue) )?(?:livre|(?:de |para |pra )?(?:folga|descans\\w*))|\\b(?:folga|livre|descans\\w*) (?:n?[ao]s? |de )?(?:${NOMES})|\\b(?:${NOMES})(?: feira)? (?:eu )?nao (?:posso|consigo|da)\\b|\\bnao (?:posso|consigo|da) (?:n?[ao]s? |de )?(?:${NOMES})`, 'g');
const VETO = /\bnao (?:\w+ ){0,2}?(?:posso|poder|poderei|consigo|conseguir|da|tenho|quero|vou|treino|corro)\b/, DE_PARA = new RegExp(`\\b(?:d[aeo]|n[ao]) (${NOMES})(?: feira)? (?:para|pra|pro|por|pela|pelo) (?:[ao] |de )?(${NOMES})\\b`);
// Lista de dias é só o que está escrito como lista: "segunda, quarta e sexta". Em "a de quarta pode ser na quinta" não há lista.
const CORRIDO = new RegExp(`(${NOMES})(?: feira)? (?:a|ate|ate a) (${NOMES})`), LIGA = new RegExp(`\\b(?:${NOMES}|feiras?|e|em|tambem|n[ao]s?|d[aeo]s?|[ao]s?|aos?)\\b|[ ,]`, 'g');
// "Às terças e quintas" vale como "terça e quinta". Destino: o dia para onde a pessoa pede para mudar.
const PLURAL = new RegExp(`\\b(${NOMES})s\\b`, 'g'), DESTINO = new RegExp(`\\b(?:mud|pass|mov|troc|coloc|jog|bot)\\w* (?:\\w+ ){0,3}?(?:para|pra|pro) (?:[ao] )?(${NOMES})\\b`);
const emLista = t => { const p = DIA.map(([n]) => t.indexOf(n)).filter(i => i >= 0); return p.length < 2 || !t.slice(Math.min(...p), Math.max(...p)).replace(LIGA, ''); };
const deAte = t => { const m = CORRIDO.exec(t); if (!m) return null; const [a, b] = m.slice(1).map(n => (DIA.find(x => x[0] === n)[1] + 6) % 7); return b > a ? Array.from({ length:b-a+1 }, (_, i) => (a+i+1) % 7) : null; };
const semOutrosDias = t => t.replace(DE_FOLGA, ' ').replace(DA_CORRIDA, ' ');
const diasAtuais = c => P.letrasDe(c).filter(k => c.dias[k] !== null).map(k => c.dias[k]);
function pedidoDeDias(texto, c) {
  const t = texto.replace(/\bpelo menos /g, '').replace(/\b(\d) ?x\b/g, '$1 vezes'), limpo = t.replace(DE_FOLGA, ' '), s = SOMA.exec(t), m = s || TOTAL.exec(t);
  if (!m || FORA.test(limpo) || NEGA.test(t) || TREINO_DE_OUTRA.test(t) || E_CORRIDA.test(t)) return null;
  const alvo = OBJETO.exec(t.slice(m.index + m[0].length))[1], gym = FORCA.test(t), sup = SUPERIOR.test(t);
  if (alvo && !FORCA.test(alvo) && !new RegExp(`^(?:\\d|semana|rotina|plano|${NOMES})`).test(alvo) && !(s && (SUPERIOR.test(alvo) || (sup && /foco|enfase|exercic|serie/.test(alvo))))) return null;
  // Sem falar em musculação, só vale o pedido puro: "quero colocar mais dois dias, quarta e sexta".
  if (!gym && !sup && t.replace(m[0], ' ').replace(new RegExp(`\\b(?:eu|quero|queria|gostaria|posso|pode|(?:coloc|adicion|acrescent|inclu|som|bot)\\w*|por|favor|d[aeo]|n[ao]|semana|plano|[aeo]|feira|${NOMES})\\b|[,. ]`, 'g'), '')) return null;
  // Os dias a mais do plano são só de superiores, então pedido só de perna não entra aqui.
  if (/perna|inferior|coxa|quadricep|glute/.test(t) && !sup && !/mant|contin|(sem|nao) (\w+ )?(mexer|mudar|atrapalhar|alterar|tirar|perder|diminuir)/.test(t)) return null;
  const q = m.slice(1).find(Boolean), n = NUMERO[q] || +q, tem = diasAtuais(c), ds = dias(semOutrosDias(t)), total = s ? tem.length + n : n; if (!n) return null;
  // Diminuir os dias só com um pedido claro: "só consigo treinar 3 dias".
  if (total < tem.length && !/quer|consigo|posso|tenho|treinar|malhar|passar|mudar|diminu|reduz|\bso\b|apenas|somente/.test(t)) return null;
  let f = [...new Set(s ? [...tem, ...ds] : [...ds, ...tem])].slice(0, total);
  if (total < tem.length && !ds.length) f = (total === 2 ? ['B','C'] : LETRAS.slice(0, total)).map(k => c.dias[k]).filter(d => d !== null);
  // Completa com os dias livres que menos atrapalham as corridas. Sábado e domingo só entram quando não sobra dia útil.
  const corrida = ['l','q','g'].filter(k => c.dias[k] !== null).map(k => c.dias[k]);
  while (f.length < Math.min(total, 7)) {
    const uteis = [1,2,3,4,5].filter(d => !f.includes(d)), livres = uteis.length ? uteis : [6,0].filter(d => !f.includes(d));
    const custo = d => c.prog || f.length > 4 || f.length < 1 ? 0 : custoSemana(organizar([...f, d], corrida)); f.push(livres.map(d => [custo(d), d]).sort((a, b) => a[0]-b[0])[0][1]);
  }
  // "Mais dois dias de 30 minutos" fala só dos dias novos, que já são curtos. "Só tenho 30 minutos" vale para todos.
  const min = !/corr/.test(t) && (!s || /tenho|tempo|cada|por treino|todos/.test(t)) && /\b(\d{2}) ?min/.exec(t);
  return [{ op:'semana', p:{ forca:f.sort((a, b) => a-b) } }, ...(min ? [{ op:'tempo', p:{ minutos:+min[1] } }] : [])];
}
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
  const t = plano(texto).replace(PEITO_TREINO, ' ').replace(/[,.:]/g, ' ').replace(/\s+/g, ' ').replace(SEM_SINTOMA, ' ').replace(/\bar condicionado|apertad[oa] de tempo|tempo apertado/g, ' ').replace(/\s+/g, ' ');
  return PEITO_DOI.test(t) || /\bfalt(a|ou|ando) (o |de )?ar\b|\bsem ar\b|sufoc|nao (consigo|conseguia|consegui) respirar|\btont(o|a|uras?)\b|\bzonz|desmai|palpitac|coracao (\w+ ){0,2}(dispar|aceler|falh)|vista (\w+ )?(escur|embac)|suor frio|braco (\w+ ){0,2}(dormente|formig)/.test(t);
}
// O que a frase diz sobre dor, para a tela responder mesmo quando nenhum exercício precisa mudar.
export const semParteDolorida = texto => lerDor(plano(texto)).semParte;
export const soMelhora = texto => { const d = lerDor(plano(texto)); return !d.dor.length && !!d.livre.length; };
export const falaDeAlergia = texto => /alergi|intoler/.test(plano(texto));
// Todos os alimentos citados, e não só o primeiro. O nome mais específico vem antes: "peito de frango" não tira a sobrecoxa.
function alimentosDoTexto(t, X) {
  let r = t; const f = new Set();
  for (const k of Object.keys(COMIDA).sort((a, b) => b.length - a.length)) { const re = new RegExp(`\\b${k}\\w*`, 'g'); if (re.test(r)) { COMIDA[k].forEach(a => f.add(a)); r = r.replace(re, ' '); } }
  const w = pedacos(r); for (const [k, a] of Object.entries(X.ALIMENTOS)) { const p = pedacos(a.n); if (['peito','file'].includes(p[0]) ? w.includes(p[1]) : w.includes(p[0]) || (p.length > 1 && achar(r, { a }))) f.add(k); }
  // Alergia a castanha ou a amendoim: saem os dois, para um não entrar no lugar do outro.
  if (/alergi/.test(t) && (f.has('castanha') || f.has('amendoim') || /\bno(z|zes)\b|oleaginos/.test(t))) f.add('castanha').add('amendoim');
  return [...f];
}
export function entender(texto, c, pesos = []) {
  const t = plano(texto).replace(PLURAL, '$1'), X = P.montar(c), r = []; let m;
  const TL = Object.keys(X.TREINOS), usados = TL.flatMap(k => X.TREINOS[k].tri.flatMap(x => x.ex)), letra = /(?:treino|musculacao) ([a-f])\b/.exec(t)?.[1]?.toUpperCase();
  const D = lerDor(t); if (D.dor.length || D.livre.length) {
    const al = /alergi|intoler/.test(t) ? alimentosDoTexto(t, X) : []; // dor e alergia na mesma frase: valem as duas
    return [{ op:'poupar', p:{ partes:[...new Set([...c.poupar, ...D.dor])].filter(x => !D.livre.includes(x)) } }, ...(al.length ? [{ op:'nao_como', p:{ alimentos:[...new Set([...c.fora, ...al])] } }] : [])];
  }
  if (/(so|apenas|somente) (com |tenho )?halter/.test(t)) return [{ op:'equipamento', p:{ modo:'halteres' } }];
  if (/academia completa|voltei ((pra|para|a) )+academia|(voltei|cheguei) (de|da|das) (viagem|ferias)/.test(t)) return [{ op:'equipamento', p:{ modo:'completa' } }];
  if (/\bem casa\b|sem equipamento|sem academia|academia fechad|viagem|viaj|hotel/.test(t)) return [{ op:'equipamento', p:{ modo:'corpo' } }];
  const ds = dias(t), mais = pedidoDeDias(t, c); if (mais) return mais;
  if (!/descanso|corr|km|\b\d+ ?k\b/.test(t) && (m = /(\d{2}) ?(min|minutos)\b/.exec(t)) && /tempo|tenho|treino|so |dura/.test(t)) return [{ op:'tempo', p:{ minutos:+m[1] } }];
  // "4,5 km" não é 5 km, e meta não é tempo atual.
  const meta = /quero|queria|meta|objetivo|sonho|pretendo|gostaria|vou (correr|fazer|fechar)/.test(t) && !/corri|fiz|fechei|completei|terminei|atualiz|registr|meu tempo|tempo atual/.test(t);
  if (!meta && (m = /(?:^|[^\d,.])(5|10) ?(km|k)\b.*?(?:(\d) ?h(?:oras?)? ?(?:e )?(?:(\d{1,2})(?!\d| ?k))?|(\d{2}) ?(?:min(?:utos?)?|:) ?(?:e )?(?:(\d{2})(?! ?k))?)/.exec(t)) && /tempo|corri|fiz|marca|fech|complet|termin/.test(t)) {
    const s = m[3] ? m[3]*3600 + (+m[4] || 0)*60 : m[5]*60 + (+m[6] || 0), p = P.semTempos(c) ? {} : { cinco:c.marca[5], dez:c.marca[10] }; p[m[1] === '5' ? 'cinco' : 'dez'] = s; if (p.cinco && p.dez && p.dez < p.cinco*2) delete p[m[1] === '5' ? 'dez' : 'cinco']; return [{ op:'marca', p }];
  }
  if (/bloco|recomec/.test(t) && (m = /\b(\d{1,2}) ?(?:\/|de )? ?(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)\w*(?: de (\d{4}))?/.exec(t))) { const mm = MESES.indexOf(m[2]) + 1, h = new Date(), an = m[3] || (new Date(h.getFullYear(), mm-1, +m[1]+40) < h ? h.getFullYear()+1 : h.getFullYear()); return [{ op:'inicio', p:{ data:`${an}-${String(mm).padStart(2,'0')}-${m[1].padStart(2,'0')}` } }]; }
  if ((m = /\b(3|tres|4|quatro) refeic/.exec(t))) return [{ op:'refeicoes', p:{ quantas:/3|tres/.test(m[1]) ? 3 : 4 } }];
  // Dia que a pessoa não pode usar nunca vira dia de treino. "De quarta para quinta" move só o que está na quarta.
  const veta = VETO.test(t.replace(DE_FOLGA, ' ')), troca = DE_PARA.exec(t);
  const destino = DESTINO.exec(t)?.[1]; // "não consigo no sábado, passa para domingo": o dia pedido vale, o vetado não
  if ((!veta || destino) && ds.length && /long[ao]|tiro|forte|coringa|leve|(treino|musculacao) [a-f]\b/.test(t) && /mud|pass|troc|mov|fazer|coloc|para|pra/.test(t)) return [{ op:'mover', p:{ item:letra || (/long[ao]/.test(t) ? 'g' : /tiro|forte/.test(t) ? 'q' : /coringa/.test(t) ? 'x' : 'l'), dia:destino ? DIA.find(x => x[0] === destino)[1] : ds.at(-1) } }];
  if (troca && !veta && !/descans|folga|horario|jantar|almoco|cafe|lanche|refeic|comida|prato|dieta/.test(t) && /mud|pass|troc|mov|adi|antecip|jog|coloc|bot/.test(t)) {
    const [de, para] = troca.slice(1).map(n => DIA.find(x => x[0] === n)[1]), corre = ['l','q','x','g'].find(k => c.dias[k] === de), pega = LETRAS.find(k => c.dias[k] === de);
    const item = /corr/.test(t) ? corre : /muscul|academia|forca|malh/.test(t) ? pega : /trein/.test(t) ? pega || corre : pega && corre ? null : pega || corre;
    return item ? [{ op:'mover', p:{ item, dia:para } }] : [];
  }
  if (!veta && ds.length > 1 && emLista(t) && !deAte(t) && /corr/.test(t) && !/muscul|treinar|academia|peso|forca/.test(t)) return [{ op:'semana', p:{ corrida:ds.slice(0,3) } }];
  // "Trocar o supino por flexão nos treinos de terça e quinta" fala do exercício, não dos dias.
  const so = semOutrosDias(t), df = deAte(so) || dias(so), doExercicio = /troc|substitu|no lugar|em vez/.test(t) && /\b(por|pelo|pela|no lugar|em vez)\b/.test(t) && exercicio(t, X, usados);
  if (!veta && !doExercicio && df.length > 1 && emLista(so) && /muscul|treinar|treino|academia|forca/.test(t) && !/corr/.test(t) && !NEGA.test(t)) {
    // "Mais musculação na quarta e na sexta" soma aos dias de hoje; sem "mais", a lista é a semana inteira.
    const soma = SOMA.test(t) || /\bmais (dias? de |treinos? de )?(muscul|trein|academia|forca)|tambem|acrescent|adicion/.test(t);
    return [{ op:'semana', p:{ forca:soma ? listaDias([...diasAtuais(c), ...df]) : df.slice(0,c.prog ? 6 : 5) } }];
  }
  const FC = { peito:/peit/, costas:/costas/, ombro:/ombro/, braco:/braco|biceps|triceps/, perna:/perna|coxa|quadriceps/, gluteo:/glute|bunda/, abdomen:/abdom|barriga/ };
  if (/foc|prioriz|mais (volume|enfase|serie)|enfase|quero mais|aumentar (o|a)? ?(peit|costa|ombr|brac|pern|glut)/.test(t)) { const g = Object.keys(FC).find(k => FC[k].test(t)); if (g) return [{ op:'foco', p:{ grupo:g } }]; }
  if (/nao (como|gosto|posso comer)|alergi|intoler|sem (lactose|gluten|leite|carne|ovo|peixe|queijo)|tir(a|e|ar) (o |a )?(atum|ovo|queijo|leite|feijao|arroz|peixe|whey)|enjoei|odeio/.test(t)) {
    const f = alimentosDoTexto(t, X); if (f.length) return [{ op:'nao_como', p:{ alimentos:[...new Set([...c.fora, ...f])] } }];
  }
  if (/troc|substitu|tir(a|e|ar)|mud(a|e|ar)|no lugar|em vez|prefiro|ocupad|nao (gosto|quero|consigo)/.test(t)) {
    let sai, entra; const q = /^(.*?)\b(?:por|pelo|pela|no lugar d[eoa]|em vez d[eoa]|ao inves d[eoa])\b(.*)$/.exec(t);
    if (q) { const inv = /no lugar|em vez|ao inves/.test(t), a = exercicio(q[1], X, usados), b = exercicio(q[2], X, inv ? usados : []); [sai, entra] = inv ? [b, a] : [a, b]; } else sai = exercicio(t, X, usados);
    if (sai && !usados.includes(sai)) sai = usados.find(u => X.EX[u].m === X.EX[sai].m && X.EX[u].c === X.EX[sai].c) || null;
    if (sai && entra !== sai) return TL.filter(L => (letra ? L === letra : true) && onde(X.TREINOS, L, sai) && !(entra && onde(X.TREINOS, L, entra))).map(L => ({ op:'trocar_exercicio', p:{ treino:L, sai, ...(entra ? { entra } : {}) } }));
  }
  if (/mais calor|mais comida|com fome|muita fome|comer mais/.test(t)) return [{ op:'calorias', p:{ delta:Math.min(600, c.kcal+100) } }];
  if (/menos calor|menos comida|comer menos/.test(t)) return [{ op:'calorias', p:{ delta:Math.max(-400, c.kcal-100) } }];
  if ((m = /dieta (ideal|apertada|mediana)/.exec(t))) return [{ op:'dieta', p:{ plano:m[1] } }];
  if (/original|desfaz(er)? tudo|comecar do zero|resetar/.test(t)) return [{ op:'original', p:{ parte:/treino/.test(t) ? 'treino' : /corrida/.test(t) ? 'corrida' : /comida|dieta/.test(t) ? 'comida' : 'tudo' } }];
  return r;
}
