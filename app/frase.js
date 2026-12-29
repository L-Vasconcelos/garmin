// Frase: põe o que a pessoa escreveu em uma forma só, para o leitor da semana não precisar conhecer cada jeito de dizer.
// "hj n vou, sexta faço 8k" vira "hoje nao vou , sexta faco 8 km". Nada aqui decide o que muda.
import { somaDias, data } from './regras.js';
import { simples } from './ajustes.js';

export const NOMES = ['domingo','segunda','terca','quarta','quinta','sexta','sabado'];
export const DIA = NOMES.join('|');
export const NUMERO = { um:1, uma:1, dois:2, duas:2, tres:3, quatro:4, cinco:5, seis:6, sete:7 };
export const idx = d => (d+6)%7; // 0 é segunda
const MESES = 'janeiro fevereiro marco abril maio junho julho agosto setembro outubro novembro dezembro'.split(' '), MES = MESES.join('|');

// ---------- palavras ----------
// Letra trocada, faltando ou fora de lugar nas palavras da semana: "trieno", "corida", "smeana".
const CERTAS = 'treino treinos treinar musculacao academia corrida corridas correr longo longa longao tiros semana proxima segunda terca quarta quinta sexta sabado domingo segundas tercas quartas quintas sextas sabados domingos amanha descansar descanso menos colocar tirar passar mudar aumentar diminuir cancelar superior superiores coringa'.split(' ');
const OUTRAS = new Set('quanto quanta quantos quantas quatro quarto quinto sexto segundo longe longos longas menor menores terra certa cesta treina treine treinei corria correto corre semanas passei passa passe mudei tiras tire coloque coloca manha manhas forca logo parte porta serie series treinou correu'.split(' '));
const umErro = (a, b) => {
  if (Math.abs(a.length-b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i+1) === b.slice(i+1) || (a[i] === b[i+1] && a[i+1] === b[i] && a.slice(i+2) === b.slice(i+2));
  return a.length > b.length ? a.slice(i+1) === b.slice(i) : a.slice(i) === b.slice(i+1);
};
const corrigir = w => { if (w.length < 5 || CERTAS.includes(w) || OUTRAS.has(w)) return w; const l = CERTAS.filter(x => umErro(w, x)); return l.length === 1 ? l[0] : w; };
const CURTAS = { hj:'hoje', hje:'hoje', amnh:'amanha', amanh:'amanha', n:'nao', nn:'nao', nunca:'nao', jamais:'nao', q:'que', pq:'porque', tb:'tambem', tbm:'tambem', vc:'voce', qnd:'quando', qdo:'quando', qto:'quanto', qtos:'quantos', to:'estou', tou:'estou', ta:'esta', pra:'para', pro:'para', pras:'para', pros:'para', p:'para',
  seg:'segunda', qua:'quarta', qui:'quinta', sex:'sexta', sab:'sabado', dom:'domingo', acad:'academia', findi:'fds', bora:'quero', vamos:'quero', partiu:'quero', skip:'pular', opcional:'coringa', rodagem:'leve', longao:'longo', longoes:'longos' };
const DIA_CURTO = new RegExp(`^(?:${DIA}|seg|qua|qui|sex|sab|dom)$`), VERBO_TER = /^(?:vou|vai|pode|posso|quero|queria|dar|deve|devo|sem|por|para|de|ia|preciso|que|pra)$/;
// "Ter" é terça só quando está ao lado de outro dia: "seg, ter e sab". Em "vou ter que faltar" é o verbo.
const eTerca = (w, i) => { const vizinho = p => { let j = i+p; while (/^(?:e|,|a|ate)$/.test(w[j] || '')) j += p; return w[j] || ''; }; return !VERBO_TER.test(w[i-1] || '') && (/^(?:na|da|toda)$/.test(w[i-1] || '') || DIA_CURTO.test(vizinho(-1)) || DIA_CURTO.test(vizinho(1))); };

// ---------- jeitos de dizer a mesma coisa ----------
const VAI = '(?:estou|estarei|vou estar|fico|ficarei|vou ficar)';
const IGUAIS = [
  [/\b(?:por favor|pfv?|ne|de novo|mesmo|ai|tipo|gente|blz|beleza|obrigad[oa])\b/g, ' '], [/\bnao mais\b/g, 'nao quero mais'], [/\b(?:fim|final) de semana\b/g, 'fds'],
  // Só esta semana, a próxima ou sempre.
  [/\b(?:so |somente |apenas )?[dn]?(?:ess[ae]|est[ae]) vez\b/g, 'essa semana'], [/\b(?:so|somente|apenas) ((?:para )?[dn]?(?:essa|esta) semana|hoje|(?:na |para a )?(?:semana que vem|proxima semana))\b/g, '$1'],
  [/\b(?:a partir d[ae] (?:semana que vem|proxima semana)|a partir de (?:agora|hoje)|de (?:agora|hoje) em diante|daqui (?:para|em) (?:a )?(?:frente|diante)|por enquanto|permanentemente|definitiv\w*|para sempre|toda semana|todas as semanas|de vez)\b/g, 'sempre'],
  [new RegExp(`\\btod[ao]s? (?:as |os |a |o )?(${DIA})s?\\b`, 'g'), '$1s'],
  // Treinos e corridas.
  [/\bcorrid(?:inha|inhas|ona|ao)\b/g, 'corrida'], [/\btrein(?:inho|inhos|ao)\b/g, 'treino'], [/\b(?:sprints?|tirinhos?|treino de velocidade)\b/g, 'tiros'], [/\bpernas? pesadas?\b/g, 'letrac'], [/\bpernas? (?:uma de cada vez|leve)\b/g, 'letraa'], [/\b(?:os )?(?:dois )?treinos extras?\b/g, 'letrad e letrae'], [/\bcorrida (?:comprida|grande|mais longa)\b/g, 'corrida longa'], [/\bvolume\b/g, 'distancias'], [/\bnao quero saber d[aeo]s?\b/g, 'nao quero'], [/\bmais (\w+) de (corrida|musculacao|treino)\b/g, 'mais $1 $2'], [/\b(dias?|treinos?) com (?:foco|enfase) (?:em|n[ao]s?)\b/g, '$1 de'],
  // Tirar, parar e voltar.
  [/\b(?:nada de|zero|nenhuma?) academia\b/g, 'sem musculacao'], [/\b(?:nada de|zero|nenhuma?) (?=(?:corr|trein|academia|muscul|tiro|long|perna))/g, 'sem '], [/\b(?:vou )?d(?:ar|ou|a) um tempo (?:com [ao]s?|n[ao]s?|d[aeo]s?|com|em)\b/g, 'tirar'],
  [/\bpar(?:ar|ei|o) (?:de|com) (?=(?:correr|treinar|malhar|fazer)\b)/g, 'nao quero mais '], [/\b(?:par(?:ar|ei|o)|larg(?:ar|uei|o)|abandon(?:ar|ei|o)|desist(?:ir|i|o)) (?:com|d[aeo]s?)\b/g, 'tirar'], [/\bretom(?:ar|o|a|e)\b/g, 'voltar'],
  // Falta, folga e cansaço. "Semana sem treino" é esta.
  [/(?<!\b(?:essa|esta|dessa|nessa|proxima|uma|por|toda|da|na) )\bsemana (?=(?:sem (?:trein|corr|academia|muscul)\w*|livre|de (?:folga|descanso|repouso))\b)/g, 'essa semana '],
  [/\bnao (?:corri|treinei|fiz|fui|consegui|pude|deu tempo)\b/g, 'faltei'], [/\b(?:(?:vou|vai) )?(?:(?:ter|tenho|terei|preciso|precisar) (?:que |de )?)?falt(?:ar|o|arei)\b/g, 'nao posso treinar'], [/\bo que (?:que )?acontece\b|\be se eu\b/g, ' '],
  [new RegExp(`\\b${VAI} (?:de plantao|ocupad[oa]|enrolad[oa]|trabalhando|impossibilitad[oa])\\b`, 'g'), 'nao posso'], [/\bo dia (?:todo|inteiro)\b/g, 'nao posso'], [/\b(?:a trabalho|a servico)\b/g, 'viajando'], [/\b(?:ficar|fico) (?:de boa|sossegad[oa]|parad[oa])\b/g, 'descansar'],
  [/\b(?:sem (?:pique|gas|forcas?|energia|animo|disposicao|vontade)|acabad[oa]|quebrad[oa]|mort[oa]|destruid[oa]|exaust[oa]s?|esgotad[oa])\b/g, 'cansado'], [/\bsemana (?:corrida|cheia|apertada|louca|complicada|dificil)\b/g, 'semana puxada'], [/\bdia (?:corrido|cheio)\b/g, 'dia puxado'],
  [/\b(?:peg(?:a|ar|ue|o) leve|alivi\w*|diminuir o ritmo|(?:cort|tir)(?:ar|a) alg(?:o|uma coisa))\b/g, 'aliviar'], [/\bsemana (?:mais )?(?:leve|tranquila|light)\b(?! (?:de|com|n[ao]|hoje|amanha|\d))/g, 'semana aliviar'], [/\bnao (?:\w+ ){1,4}?(?:tudo|todos os treinos|a semana (?:toda|inteira))\b/g, 'aliviar'],
  // O que é para ficar como está não é pedido: "sem mexer nas pernas", "manter a corrida de segunda, quarta e sábado".
  [new RegExp(`(?: ,| e)? \\b(?:mant(?:er|em|enha|endo|ido)|sem (?:mexer|mudar|atrapalhar|alterar|tirar|perder|diminuir|tocar)|nao (?:mex(?:er?|a)|mud(?:e|ar)|alter(?:e|ar)|atrapalh(?:ar|e)))\\b(?:(?! , | e (?:coloc|bot|adicion|acrescent|quero|mais|poe|tir|pass|mud|jog)).)*(?:(?: ,| e) (?:n[ao]s? |ao? )?(?:${DIA})s?\\b)*`, 'g'), ' '],
  [/^(?:em vez|no lugar|ao inves) d([eoa]s?) ([^,]+) , (.+)$/, '$3 em vez d$1 $2'],
];

// "Não vou treinar até sexta" é um período que começa hoje. "Adia o treino até sexta" é destino.
const ATE = new RegExp(` ate (?=(?:a |o )?(?:${DIA}|amanha|data\\d))`, 'g'), LEVAR = /\b(?:pass|mud|adi|empurr|jog|transfer|remarc|antecip|adiant|lev|mov|troc)\w*/;
// ---------- números ----------
const N = '(\\d|um|uma|dois|duas|tres|quatro|cinco|seis|sete)', COISA = '(dias?|treinos?|vez(?:es)?|corridas?|musculac\\w*)';
// "Pelo menos 3 km" e "mais ou menos 3 km" falam do número, sem somar nem tirar. "Mais de 3 dias" são 4; "não consigo mais de 3 dias" são só 3.
const quantia = t => t.replace(/\b(?:pelo|ao|mais ou) menos\b|\bno minimo\b|\bcerca de\b|\bpor volta de\b/g, ' ')
  .replace(new RegExp(`\\bnao (?:\\w+ ){1,3}?mais (?:de|que|do que) ${N} (?=${COISA})`, 'g'), s => s.replace(/^nao /, '').replace(/ mais (?:de|que|do que) /, ' so '))
  .replace(new RegExp(`\\b(mais|menos) (?:de|que|do que) ${N} (?=${COISA})`, 'g'), (s, m, n) => `${Math.max(0, (NUMERO[n] || +n) + (m === 'mais' ? 1 : -1))} `);
export const DIST = /(\d{1,2}(?:[.,]\d)?) km\b/;
export const FAIXA = /\b(\d{1,2}(?:[.,]\d)?) (?:km )?(?:a|ate) (\d{1,2}(?:[.,]\d)?) km\b/;
export const CORRE = /\b(?:corr(?:e|er|o|ida|idas|endo|emos)|long(?:o|a|os|as)|tiros?|intervalad[oa]s?|regenerativ[oa]s?|coringa|distancias?|quilometragem)\b|\b[nd]?a leve\b|\bleve (?:de|com|para|n[ao])\b|\bleve \d/;
const SEM_UNIDADE = '(?= |$)(?! (?:km|vez|dias?|trein|corrid|min|hora|semana|tiros?|serie|a \\d|ate \\d))';
// Quem fala da corrida nem sempre escreve "km": "aumenta a longa para 9", "correr 7 em vez de 4".
function comKm(t) {
  if (new RegExp(`\\btreinar \\d${SEM_UNIDADE}`).test(t)) t = t.replace(new RegExp(`\\b(treinar|correr) (\\d)${SEM_UNIDADE}`, 'g'), '$1 $2 vezes'); if (!CORRE.test(t) && !DIST.test(t)) return t;
  return t.replace(/\b(?:em vez|no lugar|ao inves) d[eoa]s? \d{1,2}(?:[.,]\d)?(?: km)?(?= |$)/g, ' ').replace(new RegExp(`\\b(\\d{1,2}) (a|ate) (\\d{1,2})${SEM_UNIDADE}`, 'g'), '$1 $2 $3 km')
    .replace(new RegExp(`\\b(para|com|de|em|faz|fazer|faco|corro|correr|uns|umas|ter|ser|so|long[oa]|leve|coringa|corrida) (\\d{1,2}(?:[.,]\\d)?)${SEM_UNIDADE}`, 'g'), (s, p, n) => parseFloat(n.replace(',', '.')) >= (/^(?:corr|faz|faco)/.test(p) ? 4 : 2) ? `${p} ${n} km` : s);
}
// Quantidades: "mais um treino", "2 corridas a menos", "treinar 5 dias". Uma frase pode ter uma de cada tipo.
const SOMAR = 'adicion\\w*|acrescent\\w*|inclu\\w*|outr[oa]s?|coloc\\w*|bot(?:a|ar|e|o)|poe|ponha|marc(?:a|ar|e|o)|agend\\w*|encaix\\w*|por', TIRA = 'tir(?:a|e|ar)|limp(?:a|ar|e)|zer(?:a|ar|e)|apag(?:a|ar|ue)|cort\\w*|retir\\w*|remov\\w*|diminu\\w*|reduz\\w*|pul(?:ar|a|e|o)|cancel\\w*|desmarc\\w*|elimin\\w*|exclu\\w*';
export function quantidades(t) {
  const l = [], usa = (re, sinal) => { t = t.replace(new RegExp(`${re}(?: (?:de |para )?(corr\\w*|musculac\\w*|malhar|academia))?`, 'g'), (s, n, coisa, de) => { l.push({ n:NUMERO[n] || +n, sinal, coisa, de }); return ' # '; }); };
  usa(`\\bmais ${N} ${COISA}`, 1); usa(`\\b${N} ${COISA} (?:a mais|extras?)\\b`, 1); usa(`\\b(?:${SOMAR}) ${N} ${COISA}`, 1); usa(`\\bmenos ${N} ${COISA}`, -1); usa(`\\b${N} ${COISA} a menos\\b`, -1); usa(`\\b(?:${TIRA}) ${N} ${COISA}`, -1); usa(`\\b${N} ${COISA}`, 0); return l;
}

// ---------- datas ----------
// Datas viram uma palavra só, "data0401" para 4/1 e "data3100" para dia 31: assim o número não é lido como quantidade nem distância.
const marca = (d, m = 0) => `data${String(d).padStart(2, '0')}${String(m).padStart(2, '0')}`;
const datas = s => s
  .replace(new RegExp(`\\b(\\d{1,2})[oº°]? ?(?:a|ate|ao) ?(?:dia )?(\\d{1,2})[oº°]? de (${MES})\\b`, 'g'), (x, a, b, m) => +b > +a && b-a < 14 ? Array.from({ length:b-a+1 }, (_, i) => marca(+a+i, MESES.indexOf(m)+1)).join(' e ') : x)
  .replace(new RegExp(`\\b(?:dias? )?(\\d{1,2}(?: ?, ?\\d{1,2})*) e (\\d{1,2}) de (${MES})\\b`, 'g'), (x, l, b, m) => [...l.split(/ ?, ?/), b].map(n => marca(n, MESES.indexOf(m)+1)).join(' e '))
  .replace(new RegExp(`\\b(?:dia )?(\\d{1,2})[oº°]? de (${MES})\\b`, 'g'), (x, a, m) => marca(a, MESES.indexOf(m)+1))
  .replace(/\b(?:dia )?(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?\b/g, (x, a, m) => +a <= 31 && +m >= 1 && +m <= 12 ? marca(a, m) : x)
  .replace(/\bdias? (\d{1,2}[oº°]?(?:(?: ?, ?| e | a | ate )\d{1,2}[oº°]?)*)/g, (x, l, i, tudo) => /(?:\d|\b(?:um|uma|dois|duas|tres|quatro|cinco|seis|sete|mais|menos)) $/.test(tudo.slice(0, i)) || /^ ?(?:km|k\b|min|h\b|x\b|vez|dias?\b|trein|corrid|\d)/.test(tudo.slice(i+x.length)) ? x : l.replace(/(\d{1,2})[oº°]?/g, (z, n) => marca(n)).replace(/ ?, ?/g, ' e '));

export function normal(texto) {
  let s = String(texto);
  // Letra de treino: "o D", "treino C". A e E também são palavras, então só valem depois de um nome.
  if (!/vitamina/i.test(s)) s = s.replace(/(^|[^\wÀ-ÿ])([BCD])(?![\wÀ-ÿ])/g, '$1letra$2').replace(/([Tt]reino|[Mm]uscula[cç][aã]o|[a-zà-ÿ0-9]|letra[A-E]|,) ([AE])(?![\wÀ-ÿ])/g, '$1 letra$2');
  s = datas(s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\b([2-6])(?:ª|a)(?:[ -]?feira)?(?![a-z0-9])/g, (x, n) => NOMES[n-1]).replace(/\bc\/ ?/g, 'com ').replace(/\bs\/ ?/g, 'sem ').replace(/\bp\/ ?/g, 'para ').replace(/[;!?()\n]+/g, ' , '));
  const w = simples(s).replace(/(\d)x\b/g, '$1 vezes').replace(/(\d) ?(?:kms?|k|quilometros?|kilometros?)\b/g, '$1 km').replace(/(\D|^)[,.:]+|[,.:]+(?=\D|$)/g, '$1 , ').replace(/\bfeiras?\b/g, ' ').replace(/\s+/g, ' ').trim().split(' ');
  let t = ` ${w.map((x, i) => x === 'seg' && /^\d/.test(w[i-1] || '') ? x : x === 'ter' ? (eTerca(w, i) ? 'terca' : x) : CURTAS[x] || corrigir(x)).join(' ')} `;
  const limpa = x => x.replace(/\s+/g, ' ').replace(/(?: ,)+(?= |$)/g, ' ,').replace(/^ ?(?:,|e) | , ?$/g, ' ').replace(/\s+/g, ' ');
  for (const [a, b] of IGUAIS) t = limpa(t).replace(a, b);
  t = t.replace(ATE, (x, i, tudo) => { const antes = tudo.slice(0, i).split(' , ').at(-1); return antes.match(CITA) || LEVAR.test(antes) ? x : /\b(?:semana que vem|proxima semana)\b/.test(tudo) ? ' de segunda ate ' : ' de hoje ate '; });
  t = t.replace(/ (?:de|com) (\d{2}) ?min(?:utos?)?\b/g, (x, m, i) => /\bmais \w+ (?:dias?|treinos?)/.test(t) ? '' : quantidades(t.slice(0, i)).length ? ` , so tenho ${m} min` : x);
  t = t.replace(/\b(?:treino|musculacao) ([a-e])(?= |$)(?= ?(?:$|,|de |d[ao] |n[ao] |para |com |por |pel[ao] |hoje|amanha|ess[ae]|nessa|e letra))/g, 'letra$1').replace(/\b(o|do|no|pelo) ([bcd])(?= |$)/g, '$1 letra$2');
  return limpa(comKm(limpa(quantia(t)))).trim();
}

// ---------- dias e itens ----------
// Dias citados, com o lugar no texto: "hoje", "amanhã", "dia 2", "30/12", "quinta", "fim de semana".
export const CITA = new RegExp(`\\bdepois de amanha\\b|\\bamanha\\b|\\bhoje\\b|\\bdata(\\d\\d)(\\d\\d)\\b|\\b(${DIA})(s?)\\b(?! (?:corrida|vez|parte))|\\bfds\\b`, 'g');
export function citados(t, hoje) {
  const l = []; for (const m of t.matchAll(CITA)) {
    const x = { i:m.index, fim:m.index + m[0].length }, s = m[0];
    if (/amanha/.test(s)) x.d = somaDias(hoje, s.length > 6 ? 2 : 1); else if (s === 'hoje') x.d = hoje;
    else if (m[1]) { x.d = Array.from({ length:45 }, (_, i) => somaDias(hoje, i)).find(d => +d.slice(8) === +m[1] && (!+m[2] || +d.slice(5,7) === +m[2])); if (!x.d) continue; }
    else if (m[3]) { x.dow = NOMES.indexOf(m[3]); x.plural = !!m[4]; } else x.fds = true;
    if (x.d) x.dow = data(x.d).getDay(); l.push(x);
  }
  for (let i = l.length-1; i > 0; i--) { const a = l[i-1], b = l[i]; if (a.dow === b.dow && !a.d !== !b.d && /^[ ,]*$/.test(t.slice(a.fim, b.i))) l.splice(i-1, 2, { ...a, ...b, i:a.i }); }
  // "De 4/1 a 6/1": os dias do meio entram também.
  for (let i = l.length-1; i > 0; i--) { const a = l[i-1], b = l[i]; if (a.d && b.d && b.d > a.d && /^ (?:a|ate|ao|ate o) $/.test(t.slice(a.fim, b.i))) { const meio = []; for (let d = somaDias(a.d, 1); d < b.d && meio.length < 13; d = somaDias(d, 1)) meio.push({ i:b.i, fim:b.i, d, dow:data(d).getDay(), segue:true }); b.segue = true; l.splice(i, 0, ...meio); } }
  return l;
}
// Dias escritos como lista ("terça e quinta") ou intervalo ("de segunda a sexta") ficam no mesmo grupo.
export function grupos(t, l) {
  const g = []; for (const x of l.filter(x => x.dow != null)) {
    const u = g.at(-1), meio = u && t.slice(u.at(-1).fim, x.i).trim();
    if (u && /^(?:a|ate|ate a)$/.test(meio) && !x.d && idx(x.dow) > idx(u.at(-1).dow)) { for (let k = idx(u.at(-1).dow)+1; k < idx(x.dow); k++) u.push({ dow:(k+1)%7 }); u.push(x); }
    else if (u && (x.segue || (!meio && x.dow === u.at(-1).dow) || (!meio && !x.d && !u.at(-1).d) || (/^(?:(?:,|e|ou|nem|tambem|n[ao]s?|[ao]s?|aos|d[aeo]s?) ?)+$/.test(meio) && /,|\be\b|\bou\b|nem|tambem/.test(meio)))) u.push(x); else g.push([x]);
  }
  return g;
}
// Treinos (A a E) e corridas (l leve, q forte, x coringa, g longa) chamados pelo nome, na ordem da frase.
export function itens(t, musc = false, treino = false) {
  const l = [], acha = (re, f) => { for (const m of t.matchAll(re)) l.push([m.index, f(m)]); };
  acha(/\bletra([a-e])\b/g, m => m[1].toUpperCase()); acha(/\blong(?:o|a|os|as)\b/g, () => 'g'); acha(/\bcoringa\b/g, () => 'x'); acha(/\b(?:tiros?|intervalad\w*)\b/g, () => 'q'); if (!musc) acha(/\bfortes?\b/g, () => 'q');
  acha(/\bcorridas? leves?\b|\b[nd]?a leve\b|\bregenerativ\w*/g, () => 'l'); if (!musc && (CORRE.test(t) || !treino)) acha(/\bleves?\b/g, () => 'l');
  return [...new Set(l.sort((a, b) => a[0]-b[0]).map(x => x[1]))];
}

// ---------- mais de um pedido ----------
const COMECA = `(?:(?:quero|queria|pode|da para|preciso|vou) )?(?:${TIRA}|coloc\\w*|bot(?:a|ar|e|o)|poe|ponha|marc(?:a|ar|e|o)|encaix\\w*|adicion\\w*|acrescent\\w*|inclu\\w*|pass(?:a|ar|e|o)|mud(?:a|ar|e|o)|jog\\w*|empurr\\w*|adi(?:a|ar|e|o)|adiant\\w*|antecip\\w*|troc\\w*|aument\\w*|sob(?:e|ir)|baix(?:a|ar)|som(?:a|ar)|volt(?:a|ar|e)|lev(?:a|ar|o)|folg\\w*|descans\\w*|mais|menos|nao|sem|so)\\b|com (?:o |a )?(?:letra|treino|corrida|long|leve|coringa|tiro)|(?:(?:${DIA})s?|hoje|amanha|depois de amanha|data\\d{4}) (?:que vem )?(?:eu )?(?:faco|vou|quero|corro|treino|nao|folg\\w*|descans\\w*)\\b|(?:quero|queria|vou|posso|consigo) (?:\\w+ )?(?:trein|corr|faz)|(?:[dn]?(?:essa|esta) semana|(?:na )?(?:semana que vem|proxima semana)) (?:eu )?(?:quero|queria|nao|vou|so|posso|mais|menos|sem|treino|corro|folg\\w*|descans\\w*)\\b`;
const DOIS_DIAS = new RegExp(` e (?=(?:(?:o|a|os|as) )?(?:treinos?|musculacao|corridas?|long[oa]|leve|coringa|tiros?|letra[a-e]|superior\\w*|pernas?)\\b[^,]*\\b(?:n[ao]|d[aeo]|para|ao?) (?:o |a )?(?:${DIA}|data)|(?:o|a) d[aeo] (?:${DIA}|data))`);
const separa = p => { const l = p.split(DOIS_DIAS); return l.length > 1 && l.every(x => x.match(CITA)) ? l : [p]; };
// "Hoje não vou treinar e leve de 6 km": a distância vem depois de outro pedido. "Aumenta a leve e a coringa para 8 km" fica junto.
const COM_KM = / e (?=(?:(?:quero|faz|faco|com) )?(?:o |a )?(?:corrida )?(?:leve|long[oa]|coringa)\b[^,]*? \d{1,2}(?:[.,]\d)? km\b)/, PEDIU = new RegExp(`\\b(?:nao|descans\\w*|folg\\w*|pass(?:a|ar|o)|mud\\w*|troc\\w*|adi(?:a|ar|o)|jog\\w*|coloc\\w*|poe|bot(?:a|ar)|${TIRA}|(?:mais|menos) (?:treinos?|corridas?|dias?|muscul\\w*))\\b`);
// "Menos corridas e o longo no domingo": o primeiro já é um pedido inteiro.
const INTEIRO = p => quantidades(p).length > 0 || /\b(?:mais|menos) (?:treinos?|corridas?|dias?|muscul\w*)\b|\bnao\b|\bfolg\w*|\bdescans\w*/.test(p);
const COM_DIA = new RegExp(` e (?=(?:(?:o|a|os|as) )?(?:corridas?|long[oa]|leve|coringa|tiros?|treinos?|letra[a-e]|musculacao)\\b[^,]*\\b(?:${DIA}|hoje|amanha|data))`);
const separaKm = p => { const l = p.split(COM_KM); if (l.length > 1 && (DIST.test(l[0]) ? l[0].match(CITA) : PEDIU.test(l[0]) || quantidades(l[0]).length || l[0].match(CITA))) return l;
  const m = p.split(COM_DIA); return m.length > 1 && (DIST.test(m[0]) || INTEIRO(m[0])) && !m.slice(1).some(x => DIST.test(x)) ? m : [p]; }; // "leve de 6 km e o longo no domingo"
export const pedacos = t => t.split(new RegExp(` , (?:(?:mas|porem|e|entao) )?| (?:mas|porem) | (?:(?:e|porque|pois|ja que|por isso) )?(?=nao (?:(?:posso|consigo|devo) comer|como)\\b)| e (?=${COMECA})| e (?=(?:o|a|os|as) [^,]*\\bpara (?:o |a )?(?:${DIA}|hoje|amanha|data|fds))`)).flatMap(separa).flatMap(separaKm).map(s => s.trim()).filter(Boolean);
