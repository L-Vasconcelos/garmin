// Semana: lê pedidos sobre treinos e corridas do jeito que a pessoa fala ("mais um treino", "tira a corrida de sexta",
// "não vou treinar amanhã") e diz como a semana fica. Não grava nada. lerPedido lê a frase inteira, com dor, alergia e outros
// assuntos, e é o que a tela usa. lerSemana lê só a semana e devolve uma destas formas:
//   { ops, alcance:'semana'|'sempre', seg, troca, nota, varias }  uma mudança, para mostrar antes e depois
//   { resposta }                                                  já está assim, não dá para fazer, ou era uma pergunta
//   { pergunta, nota, opcoes:[{ r, ops, alcance, seg, nota, pede }] }   falta a pessoa escolher; pede é outra frase para ler
//   { abre:'horarios'|'semana', prox } ou { desfazer:true }       outra tela resolve
//   null                                                          o texto não fala da semana
// varias: 'datas' quando a frase muda mais de uma semana, 'misto' quando parte vale para sempre e parte não.
// outros: pedaços de outro assunto, na ordem da frase, [{ p, saude, sobra }]. saude marca os de dor e alergia.
import * as P from './plano.js';
import { TREINOS, EXTRAS } from './dados-treino.js';
import { somaDias, segunda, data, diff, agenda, num } from './regras.js';
import { simples, lerDor, lerSaude, falaDeAlergia, exercicio, outroAssunto, custoSemana, executar, entender, urgente, soMelhora, Recusa } from './ajustes.js';
import { normal, pedacos, citados, grupos, itens, quantidades, idx, DIA, CITA, CORRE, DIST, FAIXA } from './frase.js';

// O plano montado de cada configuração: uma frase é lida em vários pedaços, e montar é a parte lenta.
const montados = new WeakMap(), plano = c => { if (!montados.has(c)) montados.set(c, P.montar(c)); return montados.get(c); };
const F = ['A','B','C','D','E'], R = ['l','q','x','g'], dow = d => data(d).getDay();
const nome = k => F.includes(k) ? P.nomeTreino(k) : P.CORRIDAS[k], curto = k => nome(k)[0].toLowerCase() + nome(k).slice(1), dataCurta = d => `${d.slice(8)}/${d.slice(5,7)}`, maiuscula = s => s[0].toUpperCase() + s.slice(1);

// ---------- do que a frase fala ----------
const SUPERIOR = /\b(?:superior\w*|brac\w*|bicep\w*|tricep\w*|ombros?|peito\w*|costas|abdom\w*)\b/, PERNA = /\b(?:inferior\w*|pernas?|coxas?|gluteo\w*|quadricep\w*|panturrilh\w*)\b/;
const MUSC = /\b(?:muscul\w*|academia|malh\w*|forca|pesos?|fortalec\w*|letra[a-e])\b/, TREINO = /\btrein\w*\b/;
// Assuntos que não são a semana: comida, tempo de prova, minutos por treino, outro esporte, relato do que já foi feito.
const FORA = /\b(?:almoc\w*|jantar\w*|cafe|lanche\w*|comida\w*|comer|come|dieta|pratos?|protein\w*|calorias?|kcal|suplement\w*|creatina|whey|refeic\w*|emagre\w*|gordura|bloco|recomec\w*|horarios?|minutos?|min|horas?|seguid[oa]s|foco|enfase|series?|ferias|praia|meta|objetivo|sonho|tempo|bike|bicicl\w*|pedal\w*|natac\w*|nadar|em casa|hotel|equipamentos?|aparelhos?|yoga|ioga|pilates|futebol|luta|cardio|aerobic\w*|caminh\w*|corri|treinei|fiz|fechei|completei|terminei|perdi|pulei|fiquei|volto)\b|\b(?:por|ao) dia\b|\bas \d|\b\d+ ?h\b/;
const JEITO = /\bmais (?:leves?|pesad[oa]s?|curt[oa]s?|rapid[oa]s?|devagar|tranquil[oa]s?|fac(?:il|eis)|dific(?:il|eis))\b/, PESADO = /\bpuxad[oa]s?\b|\bpesad[oa] demais\b/;
const HORA = /\b(?:de|pela|a|as|no) (?:manha|tarde|noite|almoco)\b|\bmeio dia\b|\bas \d|\b\d{1,2} ?h\b|\bhorarios?\b|\bmais (?:cedo|tarde)\b/;
// ---------- o que a pessoa quer ----------
const NEGA = new RegExp(`\\bnao (?:\\w+ ){0,2}?(?:curto|vou|posso|pode\\w*|consigo|consegu\\w*|quero|queria|da|dar|deu|rola|rolar|terei|tenho como|tem como (?:treinar|correr|ir|malhar|fazer)|aguento|gosto|treino|treinar|treinarei|corro|correr|correrei|irei|faco|cobr\\w*|marc\\w*|poe|coloc\\w*|bot\\w*|cont\\w*)\\b|\\bnao estou (?:muito |mais |tao )?(?:a fim|afim|com (?:vontade|tempo|animo)|em condicoes|conseguindo|podendo|dispost\\w*|animad\\w*|bem)\\b|\\bsem (?:treinar|treino|correr|corrida|musculacao|academia|chance|condic\\w*|jeito|como)\\b|\\b(?:${DIA}|hoje|amanha) (?:tambem )?nao\\b`);
const DESCANSO = /\b(?:descans\w*|folg\w*|livre|repous\w*)\b/, CANSACO = /\bcansad[oa]s?\b(?! d[eoa]s? (?!treinar|correr|malhar|treinos?|corridas?|musculacao|academia))|\bsem tempo\b|\bnao (?:tenho|terei|vou ter|tem|tera) (?:\w+ )?tempo\b/;
// "Mais um dia de folga" e "quero descansar 2 dias" pedem menos treino. "Tenho 3 dias livres" é tempo para treinar.
const DIAS_FOLGA = /\b(?:\d|um|uma|dois|duas|tres|quatro) dias? (?:de )?(?:descanso|folga|livres?)\b|\bdescansar (?:mais )?(?:\d|um|dois|tres) dias?\b/, DISPONIVEL = /\b(?:tenho|terei|temos|sobr\w*|vou ter|estou|estarei|vou estar)\b(?: \w+){0,4}? livres?\b/;
const ALIVIO = /\baliviar\b|\brespiro\b|\bnao (?:tenho|terei|vou ter|tem|tera) (?:\w+ )?tempo\b|\bsem tempo\b|\bpuxad[oa]s?\b|\bcansad[oa]s?\b(?! d[eoa]s? (?!treinar|correr|malhar|treinos?|corridas?|musculacao|academia))|\bpesad[oa] demais\b|\bdescansar mais\b|\bmais descanso\b/, DESFAZ = /^(?:desfaz\w*|volta\w* (?:tudo )?(?:como (?:era|estava)|atras))\b/;
const VIAGEM = /\bviaj\w*|\bviagem\b|\bplantao\b|\bfora\b(?! d[aeo] (?:semana|plano|rotina))/, VOLTEI = /\b(?:voltei|cheguei|voltando)\b/, RETORNO = /\b(?:volto|retorno|chego)\b/, FECHADA = /\bacademia (?:\w+ ){0,3}?(?:fech\w*|nao (?:abre|abrir|funciona))\b|\bsem academia\b/;
const SO = /\b(?:so|apenas|somente|no maximo)\b/, SOMA = /\b(?:mais|tambem|outr[oa]s?|extras?|adicion\w*|acrescent\w*|inclu\w*|som[ae]\w*|aument\w*)\b/;
const EVENTO = /\b(?:cancel\w*|desmarc\w*|esquec(?:e|er|a)|suspend\w*|dispens\w*|pul(?:ar|a|e|o))\b/, TIRAR = new RegExp(`${EVENTO.source}|\\b(?:tir(?:a|e|ar)|limp(?:a|ar|e)|zer(?:a|ar|e)|apag(?:a|ar|ue)|sumir com|remov\\w*|cort\\w*|retir\\w*|exclu\\w*|elimin\\w*|desist\\w*|sem)\\b`);
const MOVER = /\b(?:pass(?:a|ar|e|o)|mud(?:a|ar|e|o|em)|mex(?:e|er|a)|lev(?:a|ar|o)|mov(?:e|er|a)|transfer\w*|jog\w*|empurr\w*|adi(?:ar|a|e|o)|adiant\w*|antecip\w*|troc\w*|inver\w*|remarc\w*|outro dia)\b/, TROCAR = /\b(?:troc\w*|inver\w*)\b/;
const PUT = /\b(?:coloc\w*|bot(?:a|ar|e|o)|poe|ponha|marc(?:a|ar|e|o)|encaix\w*|faz(?:er)?|faco|deix\w*|pode ser)\b/, TEM = /^(?:\w+ ){0,3}?(?:tem|vai ter|e dia de)\b(?! (?:como|jeito))/;
const POR = /\b(?:coloc\w*|bot(?:a|ar|e|o)|poe|ponha|marc(?:a|ar|e|o)|agend\w*|encaix\w*|quer\w*|gostaria|vou|posso|adicion\w*|acrescent\w*|inclu\w*|som(?:a|ar)|faz(?:er)?|faco|deix\w*|treinar|correr|corro|mais|pode ser)\b/;
const VOLTAR = /\b(?:volt(?:a|ar|e)|devolv\w*|recoloc\w*|traz\w*)\b/, SUMIU = /\b(?:cade|sumi\w*)\b/, ONDE = /\b(?:cade|sumiu|sumiram|qual|quais|quant[oa]s?|o que|que dia|quando|ver|saber|mostr(?:a|ar|e)|lembra)\b/;
// ---------- para quando ----------
const PROX = new RegExp(`\\b(?:semana que vem|proxima semana|outra semana|semana seguinte)\\b|\\b(?:${DIA})s? que vem\\b`), ESTA = /\b[dn]?(?:essa|esta) semana\b|\ba semana (?:toda|inteira)\b/, SEMPRE = /\bsempre\b|\bnao (?:quero|vou|posso|consigo|aguento|da|treino|corro|faco) mais\b|\bpassa(?:r|m)? a ser\b|\bagora (?:e|vai ser|fica)\b|\bnovo dia\b/, ESSE_DIA = new RegExp(`\\b[dn]?(?:ess[ae]|est[ae]) (?:${DIA})\\b`);
const ESCOPO = t => PROX.test(t) || ESTA.test(t) || /\bsempre\b/.test(t);
const DISTANCIA_LIVRE = 'Dá para mudar a leve, a coringa e a longa.', CINCO = 'O plano vai até cinco dias de musculação, para a perna aguentar as corridas.';

// ---------- semana ----------
const PRIORIDADE = ['C','B','A','D','E'], SAI_F = ['E','D','A','B','C'], SAI_R = ['x','l','q','g'], TOTAL_R = { 1:['g'], 2:['q','g'], 3:['l','q','g'], 4:['l','q','x','g'] };
// Quanto a semana atrapalha a perna: as regras do plano, mais perna pesada e tiros logo depois da longa.
const custo = d => custoSemana({ l:null, q:null, x:null, g:null, ...d, ...(d.g == null ? { g:undefined } : {}) }) + (d.g == null ? 0 : ['A','C'].filter(k => d[k] === (d.g+1)%7).length*3 + (d.q === (d.g+1)%7 ? 2 : 0));
const tipoDe = k => F.includes(k) ? F : R, ocupa = (d, k, dia) => tipoDe(k).find(z => z !== k && d[z] === dia), sem = (d, l) => ({ ...d, ...Object.fromEntries(l.map(k => [k, null])) });
// Melhor lugar para cada item, um dia por item, sem mexer nos outros. dias: os que podem ser usados.
function encaixar(d, novos, dias) {
  let m = null, e = Infinity; const tenta = (x, l) => {
    if (!l.length) { const c = custo(x) + novos.filter(k => [0,6].includes(x[k]) && k !== 'g').length*3; if (c < e) { e = c; m = x; } return; }
    const [k, ...resto] = l; for (const v of dias) if (!ocupa(x, k, v)) tenta({ ...x, [k]:v }, resto);
  };
  tenta(sem(d, novos), novos); return m && { d:m, custo:e };
}
const dias07 = min => [1,2,3,4,5,6,0].filter(x => idx(x) >= min);
// A pessoa não pode nesses dias: cada sessão vai para outro dia bom ou sai. A coringa é opcional, então só sai.
function faltar(base, vetados, quem, min, limite) {
  const saem = quem.filter(k => vetados.includes(base[k]) && idx(base[k]) >= min), perdidos = []; let d = sem(base, saem);
  for (const k of [...saem].sort((a, b) => (a === 'x') - (b === 'x'))) {
    if (k === 'x' || vetados.length > 2) { perdidos.push(k); continue; }
    const antes = custo(d), livres = dias07(min).filter(x => !vetados.includes(x) && !(R.includes(k) && ocupa(d, k, x) && ocupa(d, k, x) !== 'x')), semX = R.includes(k) ? { ...d, x:null } : d;
    const e = encaixar(livres.some(x => !ocupa(d, k, x)) && encaixar(d, [k], livres)?.custo - antes <= limite ? d : semX, [k], livres); if (e && e.custo - antes <= limite) d = e.d; else perdidos.push(k);
  }
  const some = vetados.length > 2 ? [] : perdidos.filter(k => k !== 'x');
  return { d, saem, nota:some.length ? `Não achei outro dia bom para ${P.juntar(some.map(k => 'a '+curto(k)))}, então ${some.length > 1 ? 'saem' : 'sai'} ${limite < 9 ? 'só desta vez' : 'da semana'}. Se quiser mesmo assim, escreva para qual dia passar.` : '' };
}
export function descreve(c, d) {
  const a = agenda(d, c.inicio, P.diasDaSemana(c, segunda(d))), l = [a.treino && curto(a.treino), a.corrida && `${a.corrida.n.toLowerCase()}, ${num(a.corrida.km)} km${a.corrida.txt ? ` com ${a.corrida.txt.toLowerCase()}` : ''}`].filter(Boolean);
  return `${P.DIAS[dow(d)]}, ${dataCurta(d)}: ${l.join(' e ') || 'descanso'}.`;
}
const proximaVez = (c, ks, hoje) => Array.from({ length:14 }, (_, i) => somaDias(hoje, i)).find(d => { const D = P.diasDaSemana(c, segunda(d)); return ks.some(k => D[k] === dow(d)); });
function kmDaSemana(c, seg, quando) {
  const l = [0,1,2,3,4,5,6].map(i => agenda(somaDias(seg, i), c.inicio, P.diasDaSemana(c, seg)).corrida).filter(Boolean), fixas = l.filter(x => x.tipo !== 'x'), x = l.find(z => z.tipo === 'x');
  return `${fixas.length ? `São ${num(fixas.reduce((s, z) => s+z.km, 0))} km ${quando}: ${P.juntar(fixas.map(z => `${z.n.toLowerCase()} de ${num(z.km)}`))}` : `Não há corrida marcada ${quando}`}.${x ? ` A coringa, opcional, soma ${num(x.km)}.` : ''}`;
}

// ---------- leitura ----------
// alcance: a pessoa trocou, na prévia, entre "só nesta semana" e "toda semana".
export function lerSemana(texto, c, hoje, alcance = null) {
  const t = normal(texto), inter = /\?/.test(texto); if (PROX.test(t) && /\bess[ae] (?:eu )?nao\b/.test(t)) return null; // "só semana que vem, essa eu não faço"
  return varios(t, c, hoje, alcance, inter) || (temSaude(lerSaude(t, plano(c))) ? null : ler(t, c, hoje, alcance, inter));
}
// Dor e alergia no meio do pedido: em "não vou correr amanhã porque meu joelho dói", a dor segue para o outro leitor e o que sobra é lido aqui.
const CORPO = '(?:pes?|pernas?|coxas?|canelas?|panturrilhas?|tornozelos?|calcanhar\\w*|quadril|virilha|gluteos?|barriga|estomago|abdomen|costelas?|costas|pescoco|cabeca|bracos?|biceps|triceps|cotovelos?|maos?|dedos?|dentes?|garganta|corpo|muscul\\w*|posterior\\w*|tendao|sola)';
const ANTES = new RegExp(`(?:^| )(?:,|e|mas|porque|pois|ja|que|como|por|causa|isso|com|em|d[aeo]s?|n[ao]s?|[ao]s?|ess[ae]|est[ae]|estao|aquela|uma?s?|muit[ao]s?|pouc[ao]|bem|meio|tao|eu|me|estou|sou|tenho|tive|fiquei|ficou|acordei|and[oa]|sint[oa]|senti\\w*|descobri|continu[oa]|ainda|meus?|minhas?|entao|tambem|crise|${CORPO})$`);
const DEPOIS = new RegExp(`^ ?(?:,|e|mas|entao|por isso|muit[ao]|demais|bastante|forte|leve(?! de \\d| \\d)|chat[ao]|direit[oa]|esquerd[oa]|tambem|ainda|(?:(?:em|n[ao]s?|d[aeo]s?|[ao]s?|meus?|minhas?) )*${CORPO})(?= |$)`);
// "Dói quando corro" e "dor no pé faz 2 dias" explicam a dor: não são pedidos.
const CONTEXTO = /^(?:(?:so|mais|muito|principalmente|sempre) )*(?:quando|toda vez|cada vez|depois (?!de amanha)|durante|ao|apos|enquanto|desde|correndo|treinando|fazendo|n[ao]s? (?:treinos?|corridas?|longo|leve|academia|musculacao|exercicio|ultim\w*|hora)|(?:ha|faz|tem|por) (?:\d|uma?|dois|duas|tres|uns|umas|dias?|tempo))\b/;
const PEDE = t => [NEGA, TIRAR, MOVER, VOLTAR, SUMIU, VIAGEM, ALIVIO, DESCANSO, SO, DIST].some(re => re.test(t)) || quantidades(t).length > 0 || /\b(?:quer\w*|gostaria|coloc\w*|bot(?:a|ar)|poe|ponha|marc(?:a|ar)|encaix\w*|adicion\w*|acrescent\w*|aument\w*|diminu\w*|qual|quais|quant[oa]s?|(?:mais|menos) (?:trein\w*|corr\w*|muscul\w*|dias?))\b/.test(t);
const daRotina = t => CORRE.test(t) || MUSC.test(t) || TREINO.test(t) || SUPERIOR.test(t) || PERNA.test(t) || PROX.test(t) || ESTA.test(t) || t.match(CITA) !== null, temSaude = z => z.dor.length + z.livre.length > 0 || z.semParte || z.alergia;
// Corta o pedaço no menor trecho que diz a mesma coisa sobre a saúde. sobra: havia um pedido que não deu para separar.
function partir(p, X) {
  const z = lerSaude(p, X); if (!temSaude(z)) return [{ p }]; const w = p.split(' '), k = JSON.stringify(z), igual = (a, b) => JSON.stringify(lerSaude(w.slice(a, b).join(' '), X)) === k; let a = 0, b = w.length;
  while (a < b-1 && igual(a+1, b)) a++; while (b > a+1 && igual(a, b-1)) b--;
  let e = w.slice(0, a).join(' '), d = w.slice(b).join(' '); if (z.alergia && !z.alimentos.length) d = d.replace(/^(?:a|ao|aos|as|d[aeo]s?|com) \w+ ?/, '');
  while (ANTES.test(e)) e = e.replace(ANTES, ''); while (DEPOIS.test(d)) d = d.replace(DEPOIS, '').trim();
  const lados = [e, d].filter(Boolean), uteis = lados.filter(x => !CONTEXTO.test(x)), pedidos = (uteis.length > 1 && !uteis.every(PEDE) ? [uteis.join(' ')] : uteis).filter(PEDE);
  const sobra = lados.some(x => CONTEXTO.test(x) && (NEGA.test(x) || TIRAR.test(x) || MOVER.test(x)) && daRotina(x)); // "há 3 dias não consigo correr"
  return pedidos.length ? [...pedidos.flatMap(x => partir(x, X)), { p:w.slice(a, b).join(' '), saude:true, sobra }] : [{ p, saude:true, sobra }];
}
const SO_DIA = new RegExp(`^(?:(?:n[ao]s?|[ao]s?|aos|e|ou|de|para|em|,|(?:${DIA})s?|hoje|amanha|fds|data\\d{4})(?: |$))+$`), FICA = /\b(?:continu\w*|permanec\w*|ficam? (?:n[ao]s?|como|igual))\b/;
const NO_DIA = new RegExp(`\\bn[ao]s? (?:${DIA})|(?<!para )\\b(?:hoje|amanha)\\b`);
function dividir(t, c) { const l = pedacos(t), X = plano(c); while (l.length > 1 && SO_DIA.test(l[0])) l.splice(0, 2, `${l[0]} e ${l[1]}`); return l.flatMap(p => partir(p, X)); }
// Para quando é cada pedaço. "Hoje", "amanhã" e "dia 2" já dizem a data. "Semana que vem" no começo vale dali em diante; no fim, também para o que veio antes.
const QUANDO = p => PROX.test(p) ? 'semana que vem' : /\b[dn]?(?:essa|esta) semana\b/.exec(p)?.[0] || /\bsempre\b/.exec(p)?.[0] || '', NO_COMECO = new RegExp(`^(?:(?:e|mas|so|ja|para|n[ao]|a|agora|entao) )*(?:(?:${DIA})s? que vem|semana que vem|proxima semana|outra semana|semana seguinte|[dn]?(?:essa|esta) semana|sempre)\\b(?!(?: (?:assim|mesmo|viu|ta|isso|tudo))*$)`);
const temQuando = (p, hoje) => ESCOPO(p) || SEMPRE.test(p) || /\bpor semana\b/.test(p) || citados(p, hoje).some(x => x.d || x.plural); // "hoje", "não quero mais", "às sextas"
function herdar(todos, i, hoje) {
  const { p } = todos[i], dia = p.match(CITA) !== null; if (temQuando(p, hoje)) return '';
  const antes = todos.slice(0, i).reverse().find(z => QUANDO(z.p)), depois = todos.slice(i+1).find(z => QUANDO(z.p));
  if (antes && !(dia && QUANDO(antes.p) === 'sempre' && !NO_COMECO.test(antes.p))) return QUANDO(antes.p); return dia && depois && !NO_COMECO.test(depois.p) ? QUANDO(depois.p) : '';
}
// Mais de um pedido na mesma frase: "acrescenta o E na sexta e tira a coringa". Cada pedaço é lido sozinho, um depois do outro.
function varios(t, c, hoje, alcance, inter) {
  const X = plano(c), todos = dividir(t, c), osDias = p => citados(p, hoje).filter(x => x.dow != null), mesmo = (x, y) => x.d && y.d ? x.d === y.d : x.dow === y.dow; let g = [];
  todos.forEach((z, i) => {
    if (z.saude) return; const { p } = z, a = g.at(-1), dias = citados(p, hoje).length > 0, tem = CORRE.test(p) || MUSC.test(p) || TREINO.test(p) || SUPERIOR.test(p) || PERNA.test(p), qt = quantidades(p).length > 0, falta = NEGA.test(p) || DESCANSO.test(p) || CANSACO.test(p) || VIAGEM.test(p);
    if ((FICA.test(p) && !DESCANSO.test(p) && !MOVER.test(p)) || /^(?:junto|igual) /.test(p)) { z.lido = true; return; } // "o longo continua no domingo": nada muda
    const outro = !tem && !dias && !qt && ![ALIVIO, DESCANSO, VIAGEM, FECHADA, DESFAZ].some(re => re.test(p)) && outroAssunto(p, c, X); // "tira a coringa e troca o arroz por batata": o arroz não é o dia da coringa
    if (outro) return; const continua = a && ((DIST.test(p) && !itens(p).length && !dias && a.corre) || (TIRAR.test(p) && !tem && !dias && a.dias) || SO_DIA.test(p.replace(/^nao (?:pode ser |quero )?/, '')) || RETORNO.test(p) || (/\boutro dia\b/.test(p) && !dias && a.dias)
      || ((MOVER.test(p) || (PUT.test(p) && !falta)) && !tem && !qt)                                    // "passa para sexta": fala do que veio antes
      || (falta && !dias && !qt && !ESCOPO(p) && a.dias)                                   // "quinta tenho reunião, não rola treinar"
      || (a.soma && falta && dias && !tem)                                                 // "mais um treino, não posso na sexta"
      || (a.falta && a.dias && dias && !qt && (MOVER.test(p) || POR.test(p)) && /\b(?:o treino|a corrida|ess[ea] (?:treino|corrida))\b/.test(p) && !itens(p).length && (osDias(p).length < 2 || osDias(a.p).some(y => mesmo(osDias(p)[0], y))))); // "não vou quinta, coloca o treino na sexta"
    if (continua) { a.p += ` , ${p}`; a.dias ||= dias; a.falta ||= falta; z.dono = a; return; }
    // "Tira a coringa, o longo no domingo": o longo não está no domingo, então é para lá que ele vai, e não para fora.
    const naquele = p => { const k = itens(p), d = osDias(p).map(x => x.dow); return /\bd[aeo]s? $/.test(p.slice(0, citados(p, hoje)[0].i)) || (NO_DIA.test(a.p) && (!k.length || k.every(x => d.includes(c.dias[x])))); };
    // "Tira a corrida de sexta e o treino de quinta": o verbo vale para os dois.
    const verbo = a && tem && dias && !falta && ![TIRAR, MOVER, POR, ONDE].some(re => re.test(p)) && (naquele(p) && (EVENTO.exec(a.p) || TIRAR.exec(a.p)) || (!TIRAR.test(a.p) && (MOVER.exec(a.p) || PUT.exec(a.p))))?.[0];
    g.push(z.dono = { i, p:verbo && verbo !== 'sem' ? `${verbo} ${p}` : p, dias, falta, tem, corre:CORRE.test(p), soma:quantidades(p).some(q => q.sinal > 0) });
  });
  // "Menos um treino, tira o C": o nome já diz qual sai. "Quero treinar 2 dias, tira o B": primeiro sai o B, depois a conta. Só vale quando os dois falam da mesma coisa, treino ou corrida.
  const nomes = g.filter(x => TIRAR.test(x.p)).flatMap(x => itens(x.p)), contas = p => { const l = quantidades(p), m = !l.length && /\bmenos (treinos?|corridas?|musculac\w*|dias?)\b/.exec(p); return m ? [{ n:1, sinal:-1, coisa:m[1] }] : l; }, conta = x => !TIRAR.test(x.p) ? contas(x.p).filter(q => q.sinal <= 0 && nomes.some(k => R.includes(k) === (/^corr/.test(q.de || q.coisa) || (x.corre && !MUSC.test(x.p) && !TREINO.test(x.p))))) : [];
  g = g.filter(x => { x.lido = conta(x).some(q => q.sinal < 0); return !x.lido; }); g = [...g.filter(x => !conta(x).length), ...g.filter(x => conta(x).length)];
  const fica = g.filter(x => /\bfica\w*\b/.test(x.p) && !x.falta).flatMap(x => itens(x.p));
  // "A leve na segunda e os tiros na quinta", dito na terça: segunda já passou, então é a semana que vem. Falta ou retirada que veio antes continua nesta. "A leve de segunda" e listas de dias falam da rotina.
  const foi = g.length < 2 || PROX.test(t) ? -1 : g.findIndex(x => { const l = citados(x.p, hoje).filter(y => y.dow != null); return !x.falta && l.length === 1 && !l[0].d && !l[0].plural && idx(l[0].dow) < idx(dow(hoje)) && !DIST.test(x.p) && !/\b(?:faltei|fiz)\b/.test(x.p) && !/\bd[aeo] $/.test(x.p.slice(0, l[0].i)); });
  const sobrou = () => todos.filter(z => z.saude || (!z.lido && !z.dono?.lido)), h = g.map((x, i) => herdar(todos, x.i, hoje) || (foi >= 0 && x.dias && (i >= foi || !(x.falta || TIRAR.test(x.p) || POR.test(g[foi].p) || MOVER.test(g[foi].p))) && !temQuando(x.p, hoje) ? 'semana que vem' : ''));
  if (g.length < 2) { const z = g.length && g[0].p !== t && ler(h[0] ? `${g[0].p} ${h[0]}` : g[0].p, c, hoje, alcance, inter); if (z) g[0].lido = true; return z ? { ...z, outros:sobrou() } : null; }
  // vetos: o dia que a pessoa recusou em um pedaço não recebe o que ela pede no seguinte.
  const roda = alc => { let k = c, sairam = []; const vetos = []; return g.map((x, i) => {
    let z = ler(h[i] ? `${x.p} ${h[i]}` : x.p, k, hoje, alc[i], inter, { sairam, fica, vetados:vetos }); if (x.falta && x.dias) vetos.push(...citados(x.p, hoje).filter(y => y.dow != null).map(y => y.dow));
    if (z?.ops) try { k = executar(k, z.ops, hoje); sairam = z.ops.flatMap(o => Object.entries(o.p.dias || {}).filter(y => y[1] === null).map(y => y[0])); } catch (e) { z = { resposta:e.message }; } return z; }); };
  let r = roda(g.map(() => alcance));
  // "Acrescenta o E na sexta e tira a coringa": o que não diz para quando é acompanha a semana do vizinho. Distância e quantidade por semana continuam valendo para sempre.
  if (!alcance) { const semDia = g.map((x, i) => r[i]?.ops && r[i].alcance === 'sempre' && !h[i] && !x.dias && !temQuando(x.p, hoje) && !DIST.test(x.p) && !quantidades(x.p).some(q => !q.sinal)), seg = r.map((z, i) => ESCOPO(g[i].p) ? (PROX.test(g[i].p) ? somaDias(segunda(hoje), 7) : ESTA.test(g[i].p) ? segunda(hoje) : null) : z?.ops ? z.seg : null);
    const alc = g.map((x, i) => semDia[i] ? seg.slice(0, i).reverse().find(Boolean) || seg.find((y, j) => j > i && y && !NO_COMECO.test(g[j].p)) || null : null); if (alc.some(Boolean)) { const n = roda(alc); if (n.every((z, i) => !!z?.ops === !!r[i]?.ops)) r = n; } }
  g.forEach((x, i) => { x.lido = !!r[i]; }); const feitos = r.filter(z => z?.ops), outros = sobrou();
  if (!feitos.length) { const u = r.filter(Boolean), q = u.find(z => z.pergunta), d = [...new Set(u.map(z => z.resposta).filter(Boolean))].join(' '); return !u.length ? null : { ...(q ? { ...q, nota:[q.nota, d].filter(Boolean).join(' ') } : u[0].resposta ? { resposta:d } : u[0]), outros }; }
  // Pedaço que pedia algo e ficou de fora: a pessoa precisa saber.
  const faltou = g.some((x, i) => (!r[i] && x.tem && (TIRAR.test(x.p) || MOVER.test(x.p) || quantidades(x.p).length)) || (r[i]?.pergunta && x.tem)), outras = r.filter(z => z?.resposta && !z.passou && !z.ja).map(z => z.resposta);
  const segs = feitos.map(z => z.alcance === 'semana' ? z.seg : null), varias = feitos.find(z => z.varias)?.varias || (new Set(segs).size < 2 ? null : segs.includes(null) ? 'misto' : 'datas');
  return { ops:feitos.flatMap(z => z.ops), alcance:segs.some(Boolean) ? 'semana' : 'sempre', seg:segs.filter(Boolean).sort()[0] || null, troca:!varias && feitos.every(z => z.troca), ...(varias ? { varias } : {}), nota:[...new Set([...feitos.map(z => z.nota), ...outras, faltou && PARTE].filter(Boolean))].join(' '), outros };
}
// Da mesma frase. sairam: o que o pedaço anterior tirou da semana. fica: o que a pessoa disse que continua. vetados: dias em que ela não pode.
const PARTE = 'Entendi só uma parte. Peça o resto em outra frase.';
function ler(t, c, hoje, alcance, inter, extra) {
  const r = decidir(t, c, hoje, alcance, inter, extra); if (!r?.ops || r.ops.some(o => o.op === 'volume_corrida')) return r;
  const mexeu = new Set(r.ops.flatMap(o => [...Object.keys(o.p.dias || {}), o.p.corrida])), D = r.seg ? P.diasDaSemana(c, r.seg) : c.dias, falta = itens(t, MUSC.test(t)).filter(k => !mexeu.has(k) && !r.nota?.includes(`${curto(k)} desta semana já passou`) && !citados(t, hoje).some(x => x.dow === D[k]) && (c.dias[k] === null || !DIST.test(t)) && !/\bfica\b/.test(t)); return falta.length ? { ...r, nota:[r.nota, PARTE].filter(Boolean).join(' ') } : r;
}
// alcance também pode ser a segunda-feira da semana de outro pedaço da mesma frase.
function decidir(t, c, hoje, alcance, inter, { sairam = [], fica = [], vetados = [] } = {}) {
  // Dor em joelho, ombro, lombar ou punho e alergia são do outro leitor. Dor em outra parte só segue se a pessoa pediu para parar.
  const dor = lerDor(t); if (dor.dor.length || dor.livre.length || falaDeAlergia(t) || (dor.semParte && !NEGA.test(t) && !DESCANSO.test(t))) return null;
  if (DESFAZ.test(t)) return { desfazer:true };
  const corre = CORRE.test(t) || DIST.test(t), sup = SUPERIOR.test(t), perna = PERNA.test(t), musc = MUSC.test(t) || sup || perna, treino = TREINO.test(t), fala = corre || musc || treino, seg0 = segunda(hoje), hj = dow(hoje), fixa = /^\d/.test(alcance || '') ? alcance : null;
  const cit = citados(t, hoje), dia1 = cit.filter(x => x.dow != null), exata = dia1.find(x => x.d), fds = cit.some(x => x.fds), plural = cit.some(x => x.plural), G = grupos(t, cit);
  const prox = PROX.test(t), esta = !prox && ESTA.test(t), sempre = !prox && !esta && (plural || SEMPRE.test(t)), viaja = VIAGEM.test(t) && !VOLTEI.test(t), fechada = FECHADA.test(t), faltei = /\bfaltei\b/.test(t), hojeNao = faltei && exata?.d === hoje && !/\bontem\b|\bposso\b/.test(t);
  // "Só volto segunda", ou "não vou até segunda" dito na terça: a falta passa para a outra semana.
  const volta = RETORNO.exec(t), retorno = volta ? dia1.find(x => x.i > volta.index) : dia1.length === 2 && dia1[0].d === hoje && !dia1[1].d && idx(dia1[1].dow) <= idx(hj) && /\bate (?:a |o )?$/.test(t.slice(0, dia1[1].i)) ? dia1[1] : null;
  if (HORA.test(t) && fala && !DIST.test(t) && !(NEGA.test(t) && dia1.length)) return { abre:'horarios' };
  if (!MOVER.test(t) && !hojeNao && (faltei || /\bontem\b.*\bnao\b|\bnao\b.*\bontem\b|\bperdi\b.*\b(?:treino|corrida|ontem)\b/.test(t))) return { passou:true, resposta:'O que ficou para trás pode ser feito em qualquer dia até domingo, e conta do mesmo jeito. Se quiser marcar o dia, escreva, por exemplo, "passar o treino de segunda para sexta".' };
  // Viagem sem dizer o dia, ou de vários dias, muda só aquela semana, e há mais de um jeito de passar por ela.
  const dias = /\bviaj|\bviagem/.test(t) && viaja && !retorno && G.length === 1 && G[0].length > 2 ? G[0].map(x => x.dow) : null;
  if ((viaja || (fechada && (prox || esta))) && (!dia1.length || dias) && !fds) {
    const seg = prox ? somaDias(seg0, 7) : exata ? segunda(exata.d) : seg0, base = P.diasDaSemana(c, seg), min = seg === seg0 ? idx(hj) : 0, zera = l => ({ alcance:'semana', seg, ops:[{ op:'dias', p:{ semana:seg, dias:Object.fromEntries(l.filter(k => base[k] !== null && idx(base[k]) >= min && (!dias || dias.includes(base[k]))).map(k => [k, null])) } }] });
    return { pergunta:dias ? 'Nesses dias, o que você quer fazer?' : `Na semana de ${dataCurta(seg)}, o que você quer fazer?`, opcoes:[{ r:'Só as corridas', ...zera(F) }, { r:'Treinar sem aparelhos', alcance:'sempre', nota:'Quando voltar, escreva "voltei de viagem" para ter os aparelhos de novo.', ops:[{ op:'equipamento', p:{ modo:'corpo' } }] }, { r:dias ? 'Folga nesses dias' : 'Semana livre', ...zera([...F, ...R]) }] };
  }
  if ((JEITO.test(t) || (PESADO.test(t) && dia1.length && !NEGA.test(t))) && fala && !DIST.test(t)) return { resposta:'Para um treino mais curto, abra o treino do dia e toque em "Menos tempo hoje". Para correr menos, diga a distância, como "leve de 5 km".' };
  const sobra = DISPONIVEL.test(t), pedeFolga = DIAS_FOLGA.test(t) && !sobra, alivio = ALIVIO.test(t) || pedeFolga;
  // Trocar outra coisa, como "o pão de hoje por aveia", não é daqui: sem falar em treino ou corrida, só valem os dias.
  if (MOVER.test(t) && !fala && t.replace(new RegExp(MOVER.source, 'g'), ' ').replace(CITA, ' ').replace(/\b(?:a|o|as|os|d[aeo]s?|para|por|pel[ao]|com|n[ao]s?|em|e|eu|quero|queria|posso|pode|ser|dia|dias|tudo|isso|favor|ess[ae]|est[ae]|semana|que|vem|so|proxima|nao|vou|consigo|consegu\w*|em vez|ao|inves|lugar|sempre)\b|[,. ]/g, '')) return null;
  if (!alivio && !retorno && (FORA.test(t) || (!fala && !DESCANSO.test(t) && !MOVER.test(t) && !viaja && !/\btudo\b|\bmais (?:\d|um|dois|tres) dias?\b/.test(t) && !((NEGA.test(t) || inter || ONDE.test(t) || TEM.test(t) || TIRAR.test(t)) && (dia1.length || fds || prox || esta))))) return null;
  if ((TROCAR.test(t) || /\b(?:substitu\w*|no lugar|em vez)\b/.test(t) || TIRAR.test(t) || NEGA.test(t)) && exercicio(t, plano(c), [])) return null;

  // "Tiros na sexta no lugar da coringa": o que vem depois de "no lugar" sai.
  const vez = /\b(?:em vez|no lugar|ao inves) d(?:[eoa]s?)?\b/.exec(t), antes = vez ? t.slice(0, vez.index) : t, depois = vez ? t.slice(vez.index + vez[0].length) : '';
  const tipos = itens(antes, musc, treino), trocados = itens(depois).filter(k => !tipos.includes(k)), letras = tipos.filter(k => F.includes(k)), umDia = dia1.length > 0;
  const qt = pedeFolga && umDia ? [] : quantidades(t), soma = SOMA.test(t), so = SO.test(t), nega = NEGA.test(t) || hojeNao || ((viaja || fechada) && umDia), folga = (DESCANSO.test(t) && !sobra) || (CANSACO.test(t) && umDia) || !!retorno;
  // Corrida só quando o texto fala de corrida e não de musculação; "treino" sozinho é musculação, e em falta vale para os dois.
  const Fs = perna && !sup ? ['A','C'] : sup && !perna ? ['B','D','E'] : F, dois = musc && corre, grupo = dois ? [...Fs, ...R] : corre ? R : Fs, todos = corre && !musc ? R : musc && !corre ? Fs : [...F, ...R];

  // Citou um dia, vale só para aquela semana. Lista de dias, quantidade e distância valem para sempre. A tela deixa trocar.
  const ds = [...new Set(G.flat().map(x => x.dow))]; if (fds && (nega || folga) && !ds.length) ds.push(6, 0);
  // "Mais um treino, mas não na sexta", "mais dois dias e domingo livre": o dia recusado vem depois do que ela quer somar.
  const recusa = qt.some(q => q.sinal > 0) && ds.length > 0 && ((DESCANSO.test(t) && !sobra) || /\b(?:treinos?|corridas?|dias?|musculac\w*)\b.*\bnao\b/.test(t));
  const paraDia = x => (MOVER.test(t) ? /\b(?:para|ate) (?:[ao]s? |de )?$/ : /\bpara (?:[ao]s? |de )?$/).test(t.slice(0, x.i)), listaPara = G.find(g => g.length > 1 && paraDia(g[0])); // "trocar os dias de treino para terça e quinta"
  const rotina = recusa || !!listaPara || /\bpor semana\b/.test(t) || qt.some(q => q.sinal ? /dia|vez/.test(q.coisa) : ds.length > 1) || (DIST.test(t) && !ESSE_DIA.test(t) && dia1.every(x => /\bd[aeo] $/.test(t.slice(0, x.i)))) || (G.some(g => g.length > 1) && !TIRAR.test(t) && !MOVER.test(t) && !nega && !folga);
  let seg = alcance === 'sempre' || sempre ? null : prox ? somaDias(seg0, 7) : exata ? segunda(exata.d) : fixa ? fixa : esta || alcance === 'semana' || (ds.length && !rotina) || (EVENTO.test(t) && !qt.length) ? seg0 : null;
  if (seg === seg0 && !exata && !esta) { const l = ds.length ? ds : tipos.map(k => c.dias[k]).filter(x => x !== null); if (l.length && (l.every(x => idx(x) < idx(hj)) || (TROCAR.test(t) && l.length === 2 && l.some(x => idx(x) < idx(hj))))) seg = somaDias(seg0, 7); }
  const base = seg ? P.diasDaSemana(c, seg) : { ...c.dias }, min = seg === seg0 ? idx(hj) : 0, livre = dias07(min), falta = l => l.filter(k => base[k] !== null && idx(base[k]) >= min), em = (l, x) => l.filter(k => base[k] === x), troca = !exata && !esta && !prox && !sempre;
  const quando = seg === seg0 ? 'nesta semana' : seg ? `na semana de ${dataCurta(seg)}` : 'na semana', diaTxt = x => seg ? `${P.DIAS[x]}, ${dataCurta(somaDias(seg, idx(x)))}` : P.DIAS[x];
  const lista = l => P.juntar([...l].sort((a, b) => idx(base[a]) - idx(base[b])).map(k => `${curto(k)} ${base[k] === hj && seg === seg0 ? 'hoje' : `n${[0,6].includes(base[k]) ? 'o' : 'a'} ${P.DIAS[base[k]].toLowerCase()}`}`));
  const passou = x => ({ resposta:`${P.DIAS[x]} já passou nesta semana. Escolha um dia de hoje em diante.` }), jaFoi = k => ({ resposta:`A ${curto(k)} desta semana já passou.` }), atras = x => seg === seg0 && x !== null && idx(x) < min;
  // Nesta semana, nada vai para um dia que já passou, e tirar o que já passou não muda nada.
  const muda = (d, nota) => { const dias = {}; for (const k of [...F, ...R]) if (d[k] !== base[k]) dias[k] = d[k]; const l = Object.keys(dias), v = l.find(k => atras(dias[k])), foi = l.filter(k => dias[k] === null && atras(base[k])); if (v) return passou(dias[v]); for (const k of foi) delete dias[k]; if (foi.length && foi.length === l.length) return jaFoi(foi[0]); nota = [nota, ...foi.map(k => jaFoi(k).resposta)].filter(Boolean).join(' '); return l.length ? { ops:[{ op:'dias', p:{ dias, ...(seg ? { semana:seg } : {}) } }], alcance:seg ? 'semana' : 'sempre', seg, troca, ...(nota ? { nota } : {}) } : null; };
  const ja = x => { const l = x.filter(k => base[k] !== null); return { resposta:l.length ? `Já está assim ${quando}: ${lista(l)}.` : `Não há nada marcado ${quando}.`, ja:true }; }, limpaDe = l => muda(sem(base, l)), DEIXAR = { r:'Deixar como está' };
  const esc = seg === seg0 ? ' essa semana' : seg ? ' semana que vem' : '', chama = k => F.includes(k) ? `treino ${k}` : curto(k); // para montar outra frase que este leitor entende

  if (/\btodos? (?:os )?(?:santos? )?dias?\b/.test(t) && !nega && !folga && (treino || musc) && !corre) return base.D !== null && base.E !== null ? { resposta:'Você já está em cinco dias de musculação, o máximo do plano. A perna precisa de folga para as corridas.' } : (e => e ? { pergunta:`${CINCO} Quer cinco?`, opcoes:[{ r:'Treinar cinco dias', ...muda(e.d) }, DEIXAR] } : { resposta:`Não sobra dia livre ${quando} para isso.` })(encaixar(base, F.filter(k => base[k] === null), livre.filter(x => x > 0 && x < 6)));
  // "Sem tempo essa semana", "está muito puxado", "quero descansar mais": a pessoa escolhe o que sai.
  if (alivio && !ds.length) {
    const S = alcance === 'sempre' || ((/\bmais\b/.test(t) || pedeFolga) && !esta && !prox) ? null : prox ? somaDias(seg0, 7) : fixa || seg0, B = S ? P.diasDaSemana(c, S) : c.dias, m0 = S === seg0 ? idx(hj) : 0, um = l => l.find(k => B[k] !== null && idx(B[k]) >= m0), tira = k => ({ r:`Tirar a ${curto(k)}`, alcance:S ? 'semana' : 'sempre', seg:S, ops:[{ op:'dias', p:{ dias:{ [k]:null }, ...(S ? { semana:S } : {}) } }] });
    const op = [um(SAI_F), um(SAI_R)].filter(Boolean).map(tira); return op.length ? { pergunta:S ? 'O que você quer tirar desta vez?' : 'O que você quer tirar da semana?', opcoes:[...op, DEIXAR] } : { resposta:`Não há mais nada marcado ${S === seg0 ? 'nesta semana' : 'na semana'}.` };
  }
  const por = TROCAR.test(t) && /^(.*?) (?:por|pel[ao]s?) (.*)$/.exec(t), entra = por && itens(por[2], MUSC.test(por[2]))[0];
  if (entra && base[entra] === null) { const s = itens(por[1])[0], v = ds[0] ?? base[s], e1 = CORRE.test(por[1]), sai = s ? [s] : em(e1 ? R : F, v); if (v != null && sai.length && idx(v) >= min) { const o = ocupa(base, entra, v); return o && !sai.includes(o) ? { resposta:`${diaTxt(v)} já tem ${curto(o)}. Escolha outro dia, ou escreva o que sai no lugar.` } : muda({ ...sem(base, sai), [entra]:v }); } }
  // Trocar dois dias, ou dois treinos, de lugar.
  if (TROCAR.test(t) && !vez) {
    const par = [...tipos, ...(sup && !letras.some(k => 'BDE'.includes(k)) && base.B !== null && base.D === null && base.E === null ? ['B'] : [])]; if (par.length === 2 && !ds.length && tipoDe(par[0]) === tipoDe(par[1])) { const [a, b] = par; return base[a] === base[b] ? ja(par) : muda({ ...base, [a]:base[b], [b]:base[a] }); }
    if (ds.length === 2 && !tipos.length && (/\binver\w*/.test(t) || (!fala && /\bcom\b/.test(t)))) { const foi = ds.find(x => idx(x) < min); if (foi !== undefined) return passou(foi); const d = { ...base }; for (const k of [...F, ...R]) d[k] = base[k] === ds[0] ? ds[1] : base[k] === ds[1] ? ds[0] : base[k]; return muda(d) || ja([]); }
  }
  // 1. Pergunta sobre um dia, uma corrida ou a semana.
  const pergunta = ONDE.test(t) || (!nega && !TIRAR.test(t) && !DIST.test(t) && ((inter && !MOVER.test(t) && !dia1.some(paraDia) && (!POR.test(t) || /^(?:eu )?vou\b/.test(t))) || TEM.test(t)));
  if (pergunta && !MOVER.test(t)) {
    if (/\bquant[oa]s? (?:km|quilometro)/.test(t) && !ds.length) return { resposta:kmDaSemana(c, seg || seg0, seg && seg !== seg0 ? quando : 'nesta semana') };
    if (fds && !umDia) return { resposta:[5, 6].map(i => descreve(c, somaDias(seg || seg0, i))).join(' ') };
    const x = dia1[0], d = x && (x.d || somaDias(seg || (idx(x.dow) < idx(hj) ? somaDias(seg0, 7) : seg0), idx(x.dow))), sumida = SUMIU.test(t) && (d ? todos.find(k => P.diasDaSemana(c, segunda(d))[k] !== dow(d) && P.PADRAO.dias[k] === dow(d)) : tipos.find(k => c.dias[k] === null));
    if (sumida && !(d && (d < hoje || todos.some(k => P.diasDaSemana(c, segunda(d))[k] === dow(d))))) { const v = d ? dow(d) : P.PADRAO.dias[sumida], uma = d && c.dias[sumida] === v, s = uma ? segunda(d) : null; if (v !== null && !ocupa(uma ? P.diasDaSemana(c, s) : c.dias, sumida, v)) return { ops:[{ op:'dias', p:{ dias:{ [sumida]:v }, ...(s ? { semana:s } : {}) } }], alcance:s ? 'semana' : 'sempre', seg:s, troca:false, nota:`${nome(sumida)} de volta.` }; }
    if (d) return { resposta:descreve(c, d) };
    if (letras.length && /\bde que\b|\bo que e\b/.test(t)) { const w = { ...TREINOS, ...EXTRAS }[letras[0]]; return { resposta:`${nome(letras[0])}: ${w.foco.toLowerCase()}.${c.dias[letras[0]] === null ? ' Hoje não está na sua semana.' : ''}` }; }
    const alvo = tipos.length ? tipos : sup || perna ? Fs : null, vai = alvo && proximaVez(c, alvo, hoje); if (alvo) return { resposta:vai ? descreve(c, vai) : `${nome(alvo[0])} não está na sua semana.` };
    if (DESCANSO.test(t) && !ds.length) { const l = [1,2,3,4,5,6,0].filter(x => ![...F, ...R].some(k => base[k] === x)); return { resposta:l.length ? `Descanso ${quando}: ${P.juntar(l.map(x => P.DIAS[x].toLowerCase()))}.` : `Não há dia de descanso ${quando}.` }; }
    if (fala && !qt.length) { const l = grupo.filter(k => base[k] !== null); return { resposta:l.length ? `${maiuscula(quando)}: ${lista(l)}.` : `Não há nada marcado ${quando}.` }; }
    if ((prox || esta || /\bsemana\b/.test(t)) && !qt.length) return { abre:'semana', prox };
  }
  // "Segunda só a perna": naquele dia, a outra parte sai.
  const soNome = /\bso (?:a |o |as |os |de |com |fazer |vou fazer |quero |vai ter |ter |tem )*(corridas?|academia|musculacao|pernas?|superior\w*|letra[a-e])\b/.exec(t);
  if (soNome && ds.length === 1 && dia1[0].i < soNome.index && !MOVER.test(t)) { const sai = em(/^corrida/.test(soNome[1]) ? F : R, ds[0]).filter(k => idx(base[k]) >= min); return sai.length ? limpaDe(sai) : ja(em(/^corrida/.test(soNome[1]) ? R : F, ds[0])); }

  // 2. Mudar de dia ou pôr em um dia: "o treino de hoje para amanhã", "o longo no domingo", "hoje faço o E no lugar do B".
  const pares = dia1.length > 1, antesDaVez = vez && dia1.length === 2 && dia1[0].i < vez.index && dia1[1].i > vez.index, ultimo = dia1.at(-1);
  const poeOutro = (nega || folga || TIRAR.test(t)) && pares && / , .*\b(?:coloc|bot|poe|faz|faco|pass|mud|jog|marc|encaix|pode ser)/.test(t.slice(dia1[0].fim)); // "não vou quinta, coloca na sexta"
  const destino = folga && vez ? null : antesDaVez ? dia1[0] : [...dia1].reverse().find(paraDia) || (pares && (MOVER.test(t) || poeOutro || /\bpode ser\b|\bfaz(?:er)?\b/.test(t)) ? ultimo : null) || (tipos.length && dia1.length === 1 && !nega && !folga && !TIRAR.test(t) && !VOLTAR.test(t) && !(tipos.length === 1 && base[tipos[0]] === dia1[0].dow) ? dia1[0] : null);
  if (destino && !listaPara && (!DIST.test(t) || antesDaVez) && !qt.some(q => q.sinal) && !(G.length === 1 && G[0].length > 1 && !paraDia(destino) && !MOVER.test(t))) {
    const origem = dia1.find(x => x !== destino && x.dow !== destino.dow), quem = musc && !corre ? Fs : corre && !musc ? R : [...Fs, ...R], la = origem ? em(quem, origem.dow) : [], v = destino.dow;
    const vao = tipos.length ? tipos : origem ? (treino && la.some(k => F.includes(k)) && !corre ? la.filter(k => F.includes(k)) : la) : sairam.some(k => grupo.includes(k)) ? sairam.filter(k => grupo.includes(k)) : falta(grupo).sort((a, b) => idx(base[a]) - idx(base[b])).slice(0, sup || perna ? 9 : 1);
    if (origem && !vao.length) return { resposta:`${diaTxt(origem.dow)} não tem ${corre ? 'corrida' : fala ? 'treino' : 'nada'} para mudar.` };
    if (vao.length && idx(v) < min) return passou(v);
    const cheio = vao.map(k => (nega || base[k] === null) && ocupa(base, k, v)).find(o => o && o !== 'x' && !trocados.includes(o) && !(vez && !trocados.length)); if (cheio) return { resposta:`${diaTxt(v)} já tem ${curto(cheio)}. Escolha outro dia, ou escreva o que sai no lugar.` };
    // A coringa é opcional: cede o dia e sai, em vez de ir para o dia que ficou livre.
    const mover = l => { const d = { ...base }; for (const k of l) { const o = ocupa(base, k, v); if (o) d[o] = base[k] === null || idx(base[k]) < min || trocados.includes(o) || (o === 'x' && !TROCAR.test(t)) ? null : base[k]; d[k] = v; } for (const k of [...trocados, ...(vez && !trocados.length ? (SUPERIOR.test(depois) || PERNA.test(depois) || MUSC.test(depois) || TREINO.test(depois) ? em(F, v) : CORRE.test(depois) ? em(R, v) : []) : [])]) if (!l.includes(k)) d[k] = null; return d; };
    if (tipos.filter(k => F.includes(k)).length > 1 || tipos.filter(k => R.includes(k)).length > 1) return { resposta:'Cabe uma musculação e uma corrida por dia. Peça um dia para cada treino.' };
    if (vao.length > 1 && !tipos.length) return { pergunta:`O que você quer passar para ${P.DIAS[v].toLowerCase()}?`, opcoes:[...vao.map(k => ({ r:nome(k), ...muda(mover([k])) })), ...(vao.length === 2 && tipoDe(vao[0]) !== tipoDe(vao[1]) ? [{ r:'Os dois', ...muda(mover(vao)) }] : [])] };
    if (vao.length) return muda(mover(vao)) || ja(vao);
  }
  if (vez && trocados.length === 1 && tipos.length === 1 && !ds.length && base[trocados[0]] !== null && tipoDe(tipos[0]) === tipoDe(trocados[0])) return muda({ ...base, [tipos[0]]:base[trocados[0]], [trocados[0]]:null }); // "o D em vez do B"
  if (tipos.length === 1 && dia1.length === 1 && base[tipos[0]] === dia1[0].dow && !nega && !TIRAR.test(t) && /\bn[ao] $/.test(t.slice(0, dia1[0].i))) { if (!DIST.test(t)) return ja(tipos); }
  if (MOVER.test(t) && !destino && !DIST.test(t) && !HORA.test(t)) {
    const l = tipos.length ? tipos : ds.length === 1 ? (treino && !corre ? em(F, ds[0]).concat(em(R, ds[0])).slice(0, 1) : em(fala ? grupo : [...F, ...R], ds[0])) : [], k = l[0], outros = dias07(min);
    if (l.length === 1 && base[k] !== null && ds.length < 2) { const op = (k === 'g' ? [6,0] : outros).filter(x => x !== base[k] && idx(x) >= min && !ocupa(base, k, x)).map(x => ({ x, c:custo({ ...base, [k]:x }) })).sort((a, b) => a.c - b.c).slice(0, 4).sort((a, b) => idx(a.x) - idx(b.x)); if (op.length === 1) return muda({ ...base, [k]:op[0].x }); if (op.length) return { pergunta:`Passar a ${curto(k)} para qual dia?`, opcoes:op.map(({ x }) => ({ r:P.DIAS[x], ...muda({ ...base, [k]:x }) })) }; }
    const quais = l.length > 1 ? l.filter(k => base[k] !== null) : !ds.length && fala && !tipos.length ? falta(grupo.length === 5 && treino ? [...F, ...R] : grupo) : []; if (quais.length) return { pergunta:'Qual você quer mudar de dia?', opcoes:[...quais.sort((a, b) => idx(base[a]) - idx(base[b])).map(k => ({ r:`${nome(k)}, ${P.DIAS[base[k]].toLowerCase()}`, pede:`mudar a ${chama(k)}${esc}` })), DEIXAR] };
  }
  if (tipos.length === 1 && dia1.length === 1 && base[tipos[0]] === dia1[0].dow && !nega && !folga && !TIRAR.test(t) && !MOVER.test(t) && !DIST.test(t)) return ja(tipos);
  // 3. Distância: "aumentar o longo para 10 km", "leve de segunda com 7 km", "longo de 8 a 10 km".
  const n = s => parseFloat(s.replace(',', '.')), km = DIST.test(t);
  if (km && corre) {
    const l = t.split(/ , | e (?=(?:(?:a|o|as|os|quero) )*(?:corrida|long|leve|coringa|tiro|de ))/).filter(x => DIST.test(x)), partes = l.filter(x => !/\bnao\b/.test(x)), ops = [];
    if (!partes.length) return { resposta:'Para limitar a distância, diga de qual corrida, como "leve de 5 km" ou "longo de 8 km".' };
    if (/\bpor semana\b|\bna semana\b|\bsemana(?:l|is)\b/.test(t)) { const X = P.montar(c), s = X.SEMANAS.slice(0, -1).map(P.kmSemana); return { resposta:`Hoje o plano vai de ${num(Math.min(...s))} a ${num(Math.max(...s))} km por semana, sem a coringa. Para mudar, diga a distância de cada corrida, como "longo de 12 km".` }; }
    for (const x of partes) {
      const v = DIST.exec(x), w = FAIXA.exec(x), uma = partes.length === 1, doDia = s => R.find(z => base[z] !== null && citados(s, hoje).some(y => y.dow === base[z])), k = itens(x.slice(0, v.index)).filter(z => R.includes(z)).at(-1) || itens(x).find(z => R.includes(z)) || doDia(x) || (uma ? tipos.find(z => R.includes(z)) || doDia(t) : null);
      if (!k && umDia && uma && seg) break; // "correr 5 km hoje", em dia sem corrida: entra como corrida do dia
      if (!k) return { resposta:'De qual corrida? Escreva, por exemplo, "leve de 7 km" ou "longo de 10 km".' };
      if (k === 'q') { if (!uma) continue; return { resposta:exata && !tipos.length ? descreve(c, exata.d) : `Nos tiros, a distância acompanha o treino de cada semana. ${DISTANCIA_LIVRE}` }; }
      if (base[k] !== null && atras(base[k])) return jaFoi(k);
      // "Tira 2 km do longo", "aumentar a leve em 1 km": é diferença, e o crescimento de semana a semana continua.
      const dif = !w && !/\bpara (?:uns )?\d/.test(x) && (/\b(?:tir\w*|cort\w*|menos|diminu\w*(?: (?:o|a) \w+)? em|reduz\w*(?: (?:o|a) \w+)? em) (?:uns )?\d/.test(x) ? -1 : /\b(?:mais|som\w*|acrescent\w*|aument\w*(?: (?:o|a) \w+)? em|aument\w*|sob(?:e|ir)) (?:uns )?\d/.test(x) ? 1 : 0);
      if (dif) { const de = agenda(somaDias(seg || seg0, idx(base[k] ?? 0)), c.inicio, base).corrida?.km, X = P.montar(c), mx = Math.max(...X.SEMANAS.filter(z => z[k] && !z.g?.teste).map(z => z[k].km)), a = (de || mx) + dif*n(v[1]), z = mx + dif*n(v[1]); ops.push({ op:'distancia', p:seg ? { corrida:k, km:a, semana:seg } : k === 'g' && z > a ? { corrida:k, km:a, ate:z, desde:seg0 } : { corrida:k, km:z } }); continue; }
      ops.push({ op:'distancia', p:w ? { corrida:k, km:n(w[1]), ate:n(w[2]), desde:seg || seg0 } : { corrida:k, km:n(v[1]), ...(seg ? { semana:seg } : {}) } });
    }
    if (ops.length) { const faixa = ops.some(o => o.p.ate); return { ops, alcance:seg && !faixa ? 'semana' : 'sempre', seg:faixa ? null : seg, troca:troca && !faixa }; }
  }
  // "Aumentar o longo", sem dizer quanto: o app mostra as opções.
  const sobe = /\baument\w*|\bsob(?:e|ir)\b|\bmaior\b/.test(t), desce = /\bdiminu\w*|\bbaix(?:a|ar)\b|\breduz\w*|\bencurt\w*|\bmenor\b/.test(t), kd = tipos.find(k => ['l','x','g'].includes(k) && base[k] !== null);
  if (kd && !km && (sobe || desce)) {
    if (atras(base[kd])) return jaFoi(kd);
    const X = P.montar(c), doPlano = [X.ZERO, ...X.SEMANAS].filter(x => x[kd] && !x[kd].teste).map(x => x[kd].km), w = seg ? agenda(somaDias(seg, idx(base[kd])), c.inicio, base).corrida?.km || Math.max(...doPlano) : Math.max(...doPlano), op = [1,2,3].map(i => Math.round(w) + (sobe ? i : -i)).filter(v => v >= (kd === 'g' ? 4 : 2) && v <= { g:25, l:15, x:10 }[kd]);
    return { pergunta:`A ${curto(kd)} hoje vai a ${num(w)} km. Para quanto?`, opcoes:op.map(v => ({ r:`${v} km`, alcance:seg ? 'semana' : 'sempre', seg, ops:[{ op:'distancia', p:{ corrida:kd, km:v, ...(seg ? { semana:seg } : {}) } }] })) };
  }
  // 4. Falta e descanso. Com o dia, o app tenta outro dia bom antes de tirar; sem dia, "não vou treinar" é hoje.
  if ((nega || folga) && !qt.length && !recusa && !(nega && /\bnao (?:\w+ ){0,2}?mais (?:\d|um|uma|dois|duas|tres|quatro)\b/.test(t))) {
    if (tipos.length && !ds.length) { const l = tipos.filter(k => base[k] !== null); return l.length ? limpaDe(l) : { resposta:`${nome(tipos[0])} já não está na semana.` }; }
    // Datas em mais de uma semana, ou "só volto segunda": cada semana recebe a sua parte.
    const quandoE = x => x.d || somaDias(idx(x.dow) < idx(hj) ? somaDias(seg0, 7) : seg0, idx(x.dow)); let datas = dia1.filter(x => x.d).map(x => x.d);
    if (retorno) { const ini = /\b(?:fiz|treinei|corri)\b/.test(t) || !volta ? null : dia1.find(x => x.i < volta.index), a = ini ? quandoE(ini) : hoje; let b = retorno.d || somaDias(segunda(a), idx(retorno.dow)); if (b <= a) b = somaDias(b, 7); datas = Array.from({ length:Math.min(14, diff(a, b)) }, (_, i) => somaDias(a, i)); }
    const semanas = [...new Set(datas.map(segunda))]; if (retorno || semanas.length > 1) {
      const ops = [], notas = []; for (const s of semanas) { const B = P.diasDaSemana(c, s), v = datas.filter(d => segunda(d) === s).map(dow), z = faltar(B, v, tipos.length ? tipos : todos, s === seg0 ? idx(hj) : 0, 4), dias = Object.fromEntries([...F, ...R].filter(k => z.d[k] !== B[k]).map(k => [k, z.d[k]])); if (Object.keys(dias).length) ops.push({ op:'dias', p:{ dias, semana:s } }); if (z.nota) notas.push(z.nota); }
      return ops.length ? { ops, alcance:'semana', seg:semanas[0], troca:false, nota:notas.join(' ') } : { resposta:'Não há nada marcado nesses dias.' };
    }
    if (G.length > 1 && !vez) return null;
    if (!ds.length && (esta || prox)) return limpaDe(falta(todos)) || ja([]);
    if (!ds.length && nega && /\bmais\b/.test(t)) return limpaDe(todos.filter(k => base[k] !== null));
    if (!ds.length) return nega ? ler(`hoje ${t}`, c, hoje, alcance, inter) : null;
    const v = folga && vez && umDia ? [dia1[0].dow] : ds, z = faltar(base, v, tipos.length ? tipos : todos, min, seg ? 4 : 9);
    return z.saem.length ? muda(z.d, z.nota) : { resposta:`${P.juntar(v.map(diaTxt))}: não há ${corre && !musc ? 'corrida' : 'treino'} marcado.` };
  }
  // "Não" que o leitor não reconheceu: melhor dizer que não entendeu do que fazer o contrário.
  if ((nega || /\bnao\b/.test(t)) && !so && !recusa) return null;
  // 5. Só um dos dois: "semana que vem quero só corrida", "essa semana só o treino C".
  const soTipo = /\bso (?:quero |queria |vou |posso |consigo |da para |dar para |de |com |a |o |as |os |fazer |ter |tem |ir |na )*(corr\w*|academia|muscul\w*|malh\w*|trein\w*|pernas?|superior\w*)\b/.exec(t)?.[1], tira = l => { const x = (seg ? falta : z => z.filter(k => base[k] !== null))(l); return x.length ? limpaDe(x) : null; };
  if (so && letras.length && !ds.length && !qt.length && !TIRAR.test(t)) return tira(F.filter(k => !letras.includes(k))) || ja(letras);
  if (soTipo && !qt.length && !ds.length && !tipos.length && !TIRAR.test(t)) { const c1 = /^corr/.test(soTipo); return tira(c1 ? F : R) || ja(falta(c1 ? R : F)); }
  // 6. Dias escolhidos: "treinar segunda, quarta e sexta", "só posso correr no sábado".
  const listaDias = listaPara || G.find(g => g.length > 1) || (so && G[0]) || null;
  if (listaDias && !soma && (so || /\bate\b/.test(t) || !listaDias.some(x => x.d)) && (listaPara || !/\b(?:coloc|bot[ae]|poe|marc)\w*\b/.test(t)) && !TIRAR.test(t) && !dois && !tipos.length && !(qt.length && qt[0].n !== listaDias.length) && fala && !(sup || perna)) {
    const L = [...new Set(listaDias.map(x => x.dow))];
    if (!seg) { const q = Math.min(L.length, corre ? 4 : 5), l = corre ? TOTAL_R[q] : ['A','B','C','D','E'].slice(...(q < 3 ? [3-q, 3] : [0, q])), e = L.length > q ? null : encaixar(sem(base, grupo), l, L); return e ? muda(e.d) || ja(l) : { resposta:corre ? 'O plano vai até quatro corridas por semana.' : CINCO }; }
    const pode = L.filter(x => idx(x) >= min), l = falta(grupo), ordem = corre ? ['g','q','l','x'] : PRIORIDADE, fica = ordem.filter(k => l.includes(k)).slice(0, pode.length), e = fica.length ? encaixar(sem(base, l), fica, pode) : { d:sem(base, l) };
    return muda(e ? e.d : base) || ja(l);
  }
  // 7. Quantidade: "mais um treino", "menos uma corrida", "treinar 4 dias", "3 treinos e 2 corridas".
  const vago = !qt.length && !ds.length && (/\bmais (?:treinos?|corridas?|musculac\w*|dias?)\b|\b(?:treinar|correr|malhar) mais\b(?! longe)|\baument\w* (?:o numero de |os |as )?(?:treinos|corridas)\b/.test(t) ? 1 : /\bmenos (?:treinos?|corridas?|musculac\w*|dias?)\b|\b(?:treinar|correr|malhar) menos\b|\b(?:diminu\w*|reduz\w*|cort\w*) (?:o numero de |os |as )?(?:treinos|corridas)\b/.test(t) ? -1 : 0);
  // "Quero um treino na sexta" é um a mais naquele dia, e não um por semana.
  const nesseDia = qt.length === 1 && qt[0].n === 1 && (!qt[0].sinal || (qt[0].sinal > 0 && corre && !musc)) && ds.length > 0 && !so && !/\b(?:por|na) semana\b/.test(t), pedidos = vago ? [{ n:1, sinal:vago, coisa:corre && !musc ? 'corrida' : 'treino' }] : nesseDia ? [] : qt;
  if (pedidos.length && !km) {
    let d = { ...base }; const veta = [...(recusa ? ds : []), ...vetados], quer = recusa ? [] : ds.filter(x => idx(x) >= min);
    for (const q of pedidos) {
      const r = q.de ? (/^corr/.test(q.de) ? R : F) : /corrida/.test(q.coisa) || (/dia|vez/.test(q.coisa) && corre && !musc && !treino) || (/treino|dia|vez/.test(q.coisa) && corre && !musc && /\b(?:treinos?|dias?|vezes?) (?:\w+ )?(?:de |para )?corr|\btreinar corr|\bcorr\w* (?:\w+ )?\w+ (?:dias?|vezes?)/.test(t)) ? R : sup !== perna ? Fs : F;
      const tem = r.filter(k => d[k] !== null), conta = seg ? tem.filter(k => idx(d[k]) >= min) : tem, alvo = q.sinal ? conta.length + q.sinal*q.n : q.n;
      if (r !== R && perna && !sup && alvo > 2) return { resposta:'A perna já tem dois treinos por semana, a musculação A e a C. Um terceiro atrapalharia a corrida forte e a longa. Posso somar um treino de superiores: escreva "mais um treino".' };
      if (r === R && q.sinal > 0 && !R.some(k => d[k] === null)) return maisCorrida(c);
      if (r === R && alvo > 4) return { resposta:'O plano vai até quatro corridas por semana: a leve, a forte, a coringa e a longa. Para correr mais, aumente a distância: "aumentar o longo para 10 km".' };
      if (r !== R && alvo > r.length) return { resposta:CINCO }; if (alvo < 0 || (alvo === 0 && !q.sinal)) return null;
      const novos = [], entram = r === R ? ['g','q','l','x'] : PRIORIDADE.filter(k => r.includes(k));
      if (alvo < conta.length) d = sem(d, (r === R ? SAI_R : SAI_F).filter(k => conta.includes(k)).sort((a, b) => fica.includes(a) - fica.includes(b)).slice(0, conta.length-alvo));
      else if (r === R && !seg && !q.sinal && !sairam.some(k => R.includes(k))) { const K = TOTAL_R[alvo]; for (const k of R) if (!K.includes(k)) d[k] = null; novos.push(...K.filter(k => d[k] === null)); }
      // "Tira o C, quero só 2 treinos": o C não volta para completar a conta, e "só" é o máximo.
      else if (!(so && sairam.some(k => r.includes(k)))) for (const k of entram) if (conta.length + novos.length < alvo && d[k] === null && !sairam.includes(k)) novos.push(k);
      if (!novos.length) continue; const cabe = l => l.filter(x => !novos.some(k => ocupa(d, k, x))), onde = cabe(quer), uteis = livre.filter(x => ![0,6].includes(x) && !veta.includes(x)), resto = cabe(uteis).length >= novos.length ? uteis : livre.filter(x => !veta.includes(x));
      const e = encaixar(d, novos, onde.length >= novos.length ? onde : [...onde, ...resto]); if (!e) return { resposta:`Não sobra dia livre ${quando} para isso.` };
      // O dia que a pessoa citou entra sempre, mesmo que outro atrapalhe menos.
      const [a, ...mais] = novos, p = onde.length && onde.length < novos.length && !onde.every(x => novos.some(k => e.d[k] === x)) && encaixar({ ...sem(d, novos), [a]:onde[0] }, mais, uteis); d = p ? p.d : e.d;
    }
    const g = pedidos.some(q => /corr/.test(q.de || q.coisa)) || (corre && !musc) ? R : F; return muda(d) || ja(seg ? falta(g) : g.filter(k => base[k] !== null));
  }
  // 8. Tirar o que está em um dia, ou um treino ou corrida pelo nome.
  if (TIRAR.test(t) && (ds.length || fds || tipos.length || /\b(?:toda|todas|tudo|as corridas|a musculacao|os treinos)\b/.test(t))) {
    const v = ds.length ? ds : fds ? [6, 0] : [], l = tipos.length ? tipos : v.length ? /\btudo\b/.test(t) ? v.flatMap(x => em([...F, ...R], x)) : v.flatMap(x => treino && !corre && !musc ? (em(F, x).length ? em(F, x) : em(R, x)) : em(fala ? grupo : [...F, ...R], x)) : /\btudo\b/.test(t) && !fala ? [...F, ...R] : grupo, tem = l.filter(k => base[k] !== null && idx(base[k]) >= min);
    if (tem.length) return limpaDe(tem); const foi = tipos.find(k => base[k] !== null);
    return { resposta:v.length ? `${P.juntar(v.map(diaTxt))}: não há ${corre ? 'corrida' : 'treino'} marcado.` : foi ? `A ${curto(foi)} desta semana já passou.` : `${nome(l[0])} já não está na semana.` };
  }
  // 9. Trazer de volta uma corrida ou um treino do plano, ou pôr um que não está na semana, sem dizer o dia.
  if ((VOLTAR.test(t) && (ds.length || tipos.length)) || ((POR.test(t) || soma) && tipos.length === 1 && base[tipos[0]] === null && !ds.length && !km)) {
    const k = tipos[0] || grupo.find(z => P.PADRAO.dias[z] === ds[0]) || (corre ? R : F).find(z => base[z] === null); if (!k && !(ds.length && POR.test(t))) return null; if (k) {
    const so1 = c.dias[k] !== null && !seg && [seg0, somaDias(seg0, 7)].find(s => P.diasDaSemana(c, s)[k] === null && (s !== seg0 || idx(c.dias[k]) >= idx(hj))); if (so1) return { ops:[{ op:'dias', p:{ dias:{ [k]:c.dias[k] }, semana:so1 } }], alcance:'semana', seg:so1, troca:false }; if (base[k] !== null) return ja([k]);
    // Saiu de toda semana: volta para toda semana. Saiu só daquela: volta só nela.
    const S = c.dias[k] === null && alcance !== 'semana' && !fixa && !esta && !prox ? null : seg, B = S ? base : c.dias, m0 = S === seg0 ? idx(hj) : 0, v = ds.length ? ds.find(x => idx(x) >= m0) : P.PADRAO.dias[k] ?? 5, o = v !== undefined && ocupa(B, k, v), e = v !== undefined && idx(v) >= m0 && !o ? { d:{ ...B, [k]:v } } : encaixar(B, [k], dias07(m0));
    return e ? { ops:[{ op:'dias', p:{ dias:{ [k]:e.d[k] }, ...(S ? { semana:S } : {}) } }], alcance:S ? 'semana' : 'sempre', seg:S, troca, ...(o && ds.length ? { nota:`${P.DIAS[v]} já tem ${curto(o)}, então escolhi outro dia.` } : {}) } : { resposta:`Não sobra dia livre ${quando} para isso.` }; }
  }
  if (/\bmais longe\b|\b(?:aument\w*|mais)\b.*\b(?:distancias?|quilometr\w*|corridas?)\b/.test(t) && !km && !ds.length) return maisCorrida(c, true);
  if (/\b(?:diminu\w*|reduz\w*|menos)\b.*\b(?:distancias?|quilometr\w*|corridas)\b/.test(t) && !km) return { ops:[{ op:'volume_corrida', p:{ porcento:Math.max(60, c.volume-10) } }], alcance:'sempre', seg:null, troca:false };
  if (fds && tipos[0] === 'g') return [0,6].includes(base.g) ? ja(['g']) : (v => muda({ ...base, ...(ocupa(base, 'g', v) ? { [ocupa(base, 'g', v)]:null } : {}), g:v }))(atras(6) ? 0 : 6);
  // 10. Pôr em um dia: "colocar treino na sexta", "quero correr amanhã", "corrida na terça". Só quando a frase pede isso ou é só o nome e o dia.
  const avulsa = () => ![CITA, TREINO, MUSC, SUPERIOR, PERNA, CORRE].reduce((s, re) => s.replace(new RegExp(re.source, 'g'), ' '), t).replace(/\b(?:um|uma|[aoe]|as|os|d[aeo]s?|n[ao]s?|em|para|com|leves?|fortes?|extra|completo|favor|semana|ess[ae]|est[ae]|ness[ae]|nest[ae]|que|vem|proxima|sempre|\d+|km)\b|[,. #]/g, '');
  if (ds.length && !nega && !folga && !TIRAR.test(t) && fala && !dois && (POR.test(t) || soma || avulsa())) {
    let d = { ...base }; const notas = []; if (corre && !tipos.length && ds.length > R.filter(k => d[k] === null).length + 1) return { resposta:'O plano vai até quatro corridas por semana, e você já tem as quatro. Para mudar o dia de uma, escreva "passar a corrida de sexta para terça".' };
    for (const x of ds) {
      if (idx(x) < min) return passou(x); const la = em(corre ? R : F, x); if (la.length) { if (ds.length === 1) return { resposta:seg ? descreve(c, somaDias(seg, idx(x))) : `${P.DIAS[x]} já tem ${curto(la[0])}.` }; continue; }
      if (corre) { const foi = z => seg === seg0 && d[z] !== null && idx(d[z]) < min, k = (tipos[0] && !foi(tipos[0]) ? tipos[0] : null) || ['g','q','l','x'].find(z => d[z] === null) || 'x'; if (foi(k)) return { resposta:'As corridas desta semana já passaram. Para correr mais uma vez, é só registrar em Hoje.' }; if (d[k] !== null) notas.push(`${P.CORRIDAS[k]} sai de ${P.DIAS[d[k]].toLowerCase()} e vai para ${P.DIAS[x].toLowerCase()}.`); d[k] = x; }
      else { if (perna && !sup && d.A !== null && d.C !== null) return { resposta:'A perna já tem dois treinos por semana, a musculação A e a C. Escreva "passar a musculação C para" e o dia, se quiser mudar.' }; const k = letras.find(z => d[z] === null) || (sup ? ['D','E','B'] : perna ? ['C','A'] : PRIORIDADE).find(z => d[z] === null); if (!k) return { resposta:CINCO }; d[k] = x; }
    }
    const feito = muda(d, notas.join(' ')) || ja(em(corre ? R : F, ds[0])), k = km && ds.length === 1 && R.find(z => d[z] === ds[0]); if (feito.ops && k && k !== 'q') feito.ops.push({ op:'distancia', p:{ corrida:k, km:n(DIST.exec(t)[1]), semana:seg } }); return feito;
  }
  return null;
}
const maisCorrida = (c, km) => ({ pergunta:km ? 'Aumentar a distância das corridas?' : 'Você já tem quatro corridas na semana: a leve, a forte, a coringa e a longa. Quer correr mais longe?', opcoes:[...(c.volume < 120 ? [{ r:'Aumentar 10% as distâncias', alcance:'sempre', ops:[{ op:'volume_corrida', p:{ porcento:Math.min(120, c.volume+10) } }] }] : []), { r:'Deixar como está' }] });

// Não entendeu, mas a frase cita um dia ou um treino: mostra o que há ali e o que dá para fazer, em vez de só dizer que não entendeu.
export function ajudar(texto, c, hoje) {
  const t = normal(texto); if (FORA.test(t) || falaDeAlergia(t)) return null;
  const x = citados(t, hoje).find(z => z.dow != null), k = itens(t, MUSC.test(t))[0], seg0 = segunda(hoje), d = x ? x.d || somaDias(PROX.test(t) || idx(x.dow) < idx(dow(hoje)) ? somaDias(seg0, 7) : seg0, idx(x.dow)) : k && proximaVez(c, [k], hoje); if (!x && !k) return null;
  const DEIXAR = { r:'Deixar como está' }, tira = (r, l, s) => ({ r, alcance:s ? 'semana' : 'sempre', seg:s, ops:[{ op:'dias', p:{ dias:Object.fromEntries(l.map(z => [z, null])), ...(s ? { semana:s } : {}) } }] });
  if (!d) return { pergunta:`A ${curto(k)} não está na sua semana. Quer pôr?`, opcoes:[{ r:'Só nesta semana', pede:`voltar ${F.includes(k) ? `treino ${k}` : curto(k)} essa semana` }, { r:'Toda semana', pede:`voltar ${F.includes(k) ? `treino ${k}` : curto(k)}` }, DEIXAR] };
  const s = segunda(d), B = P.diasDaSemana(c, s), l = x ? [...F, ...R].filter(z => B[z] === dow(d)) : [k], quando = s === seg0 ? 'essa semana' : 'semana que vem', dia = `dia ${dataCurta(d)}`;
  if (!l.length) return { pergunta:'O que você quer fazer?', nota:descreve(c, d), opcoes:[{ r:'Pôr musculação nesse dia', pede:`colocar musculação ${dia}` }, { r:'Pôr corrida nesse dia', pede:`colocar corrida ${dia}` }, DEIXAR] };
  return { pergunta:'O que você quer fazer?', nota:descreve(c, d), opcoes:[...l.map(z => ({ r:`Mudar a ${curto(z)} de dia`, pede:`mudar a ${F.includes(z) ? `treino ${z}` : curto(z)} ${quando}` })), tira(l.length > 1 ? 'Tirar as duas só desta vez' : 'Tirar só desta vez', l, s), ...(l.every(z => c.dias[z] !== null) ? [tira(l.length > 1 ? 'Tirar as duas de toda semana' : 'Tirar de toda semana', l, null)] : []), DEIXAR] };
}

// ---------- a frase inteira ----------
// O que a tela mostra para uma frase. Uma destas formas, quase sempre com "fala", o recado que vem antes: dor, alergia, o que ficou de fora.
//   { urgente } | { ops, pedido } | { pergunta, opcoes, nota } | { resposta, recusa } | { abre } | { desfazer }
//   { refeicao:'jantar' } | { alergia }: alimento que o app não conhece | { dor }: parte do corpo que ele não adapta | null: não entendeu
const RECADO = {
  dor:'Sobre a dor: pare o que causa a dor. Se for forte, inchar ou durar mais de uma semana, procure um médico ou fisioterapeuta.',
  poupa:'O plano já evita os exercícios que forçam essa parte. Se a dor continua, piora ou incha, pare e procure um médico ou fisioterapeuta.',
  melhora:'Que bom. Volte aos poucos: comece com menos carga e pare se a dor voltar.',
  casa:'Vale desde já. Quando voltar, escreva "voltei para a academia".',
  alergia:'Não reconheci o alimento da alergia, então o cardápio não mudou por causa dela. Marque em Ajustar, O que você não come.',
};
// O que pode ir na mesma prévia que uma mudança da semana. Dor e alergia ficam por último, para nada passar por cima delas.
const JUNTO = ['nao_como','poupar','tempo','trocar_exercicio','suplemento','foco'], DA_SAUDE = ['poupar','nao_como'];
const QUER = /\b(?:quer\w*|gostaria|preciso|pode|coloc\w*|bot(?:a|ar)|poe|tir(?:a|ar|e)|troc\w*|mud(?:a|ar|e)|aument\w*|diminu\w*|mais|menos|sem|nao (?:quero|gosto|como|posso|tomo))\b/, MOTIVO = /^(?:(?:e|so|mais|nada|isso|sem|problemas?|pode|ser|por|enquanto|ok|valeu|tudo|bem|certo|assim|bom|agora|nao|que) ?)+$|\b(?:emagre\w*|gordura|barriga|perder|ganhar|ficar|saude|evolu\w*|resultado|meta|objetivo|verao|praia)\b/;
const GOSTA = /\b(?:troc\w*|mud\w*|substitu\w*|quer\w*|gost\w*|prefir\w*|coloc\w*|bot(?:a|ar)|poe|mais)\b/;
// "Não gosto de atum e só tenho 30 minutos": o leitor de ajustes acha um assunto por vez, então os pedaços que sobraram são lidos também.
function lerOutros(texto, l, c) { const r = entender(texto, c, plano(c)); for (const p of l.length > 1 ? l : []) for (const o of entender(p, c, plano(c))) if (JUNTO.includes(o.op) && !r.some(x => x.op === o.op)) r.push(o); return r; }
export function lerPedido(texto, c, hoje, alcance = null) {
  if (urgente(texto)) return { urgente:true };
  let l = lerSemana(texto, c, hoje, alcance); const X = plano(c), outros = l ? l.outros || [] : dividir(normal(texto), c), junto = z => z.map(x => x.p).join(' , ');
  // "Não posso comer amendoim, tenho alergia" e "dor no ombro, joelho e punho": os pedaços vizinhos completam o da saúde. "Quero mais frango" e "tira a creatina", não.
  const comAlergia = falaDeAlergia(texto), vizinho = x => x.saude || !GOSTA.test(x.p) || /\bnao\b/.test(x.p), cuidado = outros.some(x => x.saude) ? outros.filter(x => x.saude || (vizinho(x) && entender(x.p, c, plano(c)).every(o => o.op === 'nao_como' && comAlergia))) : [], demais = outros.filter(x => !cuidado.includes(x));
  let dito = !l && !demais.length ? texto : junto(cuidado), z = lerSaude(simples(dito), X); const resto = !l && !cuidado.length ? texto : junto(demais);
  if (z.alergia && !z.alimentos.length) { const tudo = junto(dividir(normal(texto), c).filter(vizinho)), y = lerSaude(tudo, X); if (y.alimentos.length) { dito = tudo; z = y; } } // o alimento ficou no pedaço do treino
  // normal() tira da frase o que é para ficar como está, e "sem mexer na perna porque meu joelho dói" levava a dor junto. O que a frase escrita diz de dor
  // e alergia, e a arrumada não diz mais, volta pelo trecho entre vírgulas em que estava.
  const escrita = simples(texto), S = lerSaude(escrita, X), L = lerSaude(normal(texto), X), voltou = (S.alergia && !L.alergia) || (S.semParte && !L.semParte && !L.dor.length) || ['dor','alimentos'].some(k => S[k].some(x => !L[k].includes(x)));
  if (voltou) { dito = [dito, ...escrita.split(/[,.:]/).flatMap(p => partir(p.trim(), X)).filter(x => x.saude).map(x => x.p)].filter(Boolean).join(' , '); z = lerSaude(simples(dito), X); }
  const melhora = soMelhora(dito), cuida = cuidado.length || (l && voltou) ? entender(dito, c, plano(c)).filter(o => DA_SAUDE.includes(o.op)) : [], lidos = resto ? lerOutros(resto, demais.map(x => x.p), c) : [], cabe = lidos.filter(o => l ? JUNTO.includes(o.op) : o.op !== 'equipamento' || !VIAGEM.test(resto) || !ESCOPO(resto)), come = [...cabe, ...cuida].filter(o => o.op === 'nao_como');
  const ops = [...cabe.filter(o => o.op !== 'nao_como'), ...cuida.filter(o => o.op !== 'nao_como'), ...(come.length ? [{ op:'nao_como', p:{ alimentos:[...new Set(come.flatMap(o => o.p.alimentos))] } }] : [])], poupa = ops.find(o => o.op === 'poupar');
  if (l?.ops) try { executar(c, l.ops, hoje); } catch (e) { if (!(e instanceof Recusa)) throw e; l = { resposta:e.message, recusa:true }; }
  // Ficou um pedido sem ler: de outro assunto, de um que não cabe junto (viagem de uma semana não troca o equipamento para sempre), de treino em um pedaço que fala de outra coisa, ou preso no meio da frase da dor.
  const perdeu = lidos.length > cabe.length || outros.some(x => x.sobra || (!x.saude && ((QUER.test(x.p) && !MOTIVO.test(x.p) && !entender(x.p, c, plano(c)).length) || ((CORRE.test(x.p) || MUSC.test(x.p) || TREINO.test(x.p)) && PEDE(x.p) && !CONTEXTO.test(x.p)))));
  const novos = z.alimentos.filter(a => !c.fora.includes(a)), marcada = poupa && !melhora && poupa.p.partes.every(x => c.poupar.includes(x)), leu = l || ops.length;
  const fala = [z.semParte && RECADO.dor, poupa && melhora && RECADO.melhora, marcada && (l || ops.length > 1) && RECADO.poupa,
    z.alergia && (z.alimentos.length ? `Entendi: ${P.juntar(novos.map(a => X.ALIMENTOS[a].n.toLowerCase())) || 'o que já estava marcado'}. Faltou algum? Marque em Ajustar, O que você não come. Em caso de alergia, confira sempre o rótulo.` : leu && RECADO.alergia),
    ops.some(o => o.op === 'equipamento' && o.p.modo !== 'completa') && RECADO.casa, perdeu && (leu || z.alergia || z.semParte) && !l?.nota?.includes(PARTE) && PARTE].filter(Boolean).join(' ');
  if (l?.ops) return { ops:[...l.ops, ...ops], fala:[fala, l.nota].filter(Boolean).join(' '), pedido:{ texto, alcance:l.alcance, seg:l.seg, troca:l.troca, varias:l.varias } };
  if (ops.length) return { ops, fala:[fala, l && (l.resposta || 'Depois, peça a mudança da semana em outra frase.')].filter(Boolean).join(' ') };
  if (l) return { ...l, fala }; if (z.alergia) return { alergia:true, fala };
  // Trocar uma refeição vem por último: alergia, alimento recusado e dor passam na frente.
  const t = simples(texto), r = { c:'cafe', a:'almoco', l:'lanche', j:'jantar' }[/\b(cafe|almoco|lanche|janta)/.exec(t)?.[1][0]]; if (r && X.REFS.includes(r) && !z.semParte && /troc|mud|outr|vari|enjo/.test(t)) return { refeicao:r };
  if (z.semParte) return { dor:true, fala:perdeu ? PARTE : '' }; return ajudar(texto, c, hoje);
}
