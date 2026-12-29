// Telas de ajuste: pedido em texto livre, botões, prévia com antes e depois, histórico. E a entrada de dados do iPhone.
import { C, EX, TREINOS, ALIMENTOS, CARDAPIO, GRUPOA, SUPLEMENTOS, REFS_DIA, SEMCONTA, MUSCULOS, FOCOS, EQUIP, PARTE_CORPO, GRUPOS, DIAS, NIVEIS, ESTILOS, CORRIDAS, semTempos, arrumar, montar, aplicar, series, opcoesTroca, faixaTxt, nomeTreino, juntar } from './plano.js';
import * as R from './regras.js';
import { propor, entender, urgente, semParteDolorida, soMelhora, falaDeAlergia, onde, hora, relogio, comparar, avisos as verAvisos, perfilTexto, Recusa, LETRAS } from './ajustes.js';
import { lerTexto, lerArquivo, cruzar, marcas } from './saude.js';
import { lerGarmin, juntarSinais } from './garmin.js';
import { faixaProt } from './perfil.js';
import { TEMPOS } from './montador.js';
import { semCoracao, semPerfil } from './copia.js';
import { M, ui, tendencia, $, esc, salvar, hoje, dataCurta, ag, letraPara, avisar, folha, fechar, ajustar, voltar, segmentos, quandoGarmin, corpo, temChave, estragada, ilegivel, CURTO, REF, ABAS, ANTIGA, ESTRAGADA } from './telas.js';

const A = {}; // desenhar, ir, erroFolha e guardar chegam de app.js
let previa = null, lido = null, conversa = [], vez = 0;
const DOW = [1,2,3,4,5,6,0];
const ia = () => import('./assistente.js');
const min = s => s ? relogio(s) : 'sem registro', sinal = n => `${n > 0 ? '+' : '−'}${R.num(Math.abs(n),0)} kcal`;

// ---------- tela ajustar ----------
const PARTES = { treino:'Treino', corrida:'Corrida', comida:'Comida', rotina:'Rotina' }, TELA = { ...Object.fromEntries(Object.entries(ABAS).map(([k, x]) => [k, x[0]])), treino:'Musculação', corrida:'Corrida', garmin:'Garmin', iphone:'App Saúde', estudos:'Estudos' };
const diasDe = l => l.filter(k => C.dias[k] !== null).sort((a, b) => (C.dias[a]+6)%7 - (C.dias[b]+6)%7).map(k => `${k.length && LETRAS.includes(k) ? k+' ' : ''}${CURTO[C.dias[k]]}`).join(', ');
const trocados = () => Object.keys(C.slots).filter(k => TREINOS[k[0]]).length;
const diasCorrida = () => `${diasDe(['l','q','g'])}${C.dias.x === null ? '' : `, coringa ${CURTO[C.dias.x]}`}`;
const LINHAS = {
  treino:() => [
    ['montar', 'Montar meu treino', C.prog ? `${ESTILOS[C.prog.estilo]}, ${Object.keys(C.prog.T).length} dias, ${C.prog.min} min. Toque para refazer` : 'Questionário: objetivo, dias, tempo e formato'],
    ['semana', 'Dias de musculação', diasDe(LETRAS)],
    ['exercicios', 'Exercícios', trocados() ? `${trocados()} ${trocados() > 1 ? 'trocados' : 'trocado'} por você` : 'Trocar, incluir um seu, mudar repetições'],
    ['carga', 'Anotar o peso dos exercícios', C.carga ? 'Ligado' : 'Desligado: o treino pede só as repetições'],
    ['tempo', 'Tempo por treino', C.tempo ? `Até ${C.tempo} minutos` : `Cerca de ${C.prog?.min || 45} minutos`],
    ['poupar', 'Dor ou lesão', C.poupar.length ? `Poupando ${C.poupar.map(k => PARTE_CORPO[k].toLowerCase()).join(', ')}` : 'Nada para poupar'],
    ['foco', 'Músculo em foco', C.foco ? FOCOS[C.foco][0] : 'Equilibrado'],
    ['equipamento', 'Equipamento', EQUIP[C.equip]],
    ['descanso', 'Descanso', 'Segundos em cada bloco']],
  corrida:() => [
    ['inicio', 'Começo do bloco', `${dataCurta(C.inicio)} de ${C.inicio.slice(0,4)}, 6 semanas`],
    ['marca', 'Seus tempos', semTempos(C) ? 'De exemplo. Toque para colocar os seus' : `5 km: ${min(C.marca[5])}. 10 km: ${min(C.marca[10])}`],
    ['volume', 'Volume', C.volume === 100 ? 'Como no plano' : `${C.volume}% do plano`],
    ['semana', 'Dias de corrida', diasCorrida()]],
  comida:() => [
    ['perfil', 'Seus dados', C.perfil ? perfilTexto(C.perfil) : 'Preencha para calcular a sua dieta'],
    ['fora', 'O que você não come', C.fora.length ? C.fora.map(a => ALIMENTOS[a].n).join(', ') : 'Come de tudo'],
    ['prato', 'Criar um prato', SEMCONTA ? 'Você escolhe os alimentos' : 'Você escolhe os alimentos, eu calculo as gramas'],
    ['alimento_novo', 'Cadastrar alimento', 'Com os números do rótulo'],
    ['refeicoes', 'Refeições por dia', `${C.refs}`],
    ['calorias', 'Calorias', C.kcal ? `${sinal(C.kcal)} por dia` : 'Como na dieta'],
    ['proteina', 'Proteína', `${C.prot || R.meta(C.plano === 'ideal' ? 'treino' : C.plano).p} g por dia`],
    ['suplementos', 'Suplementos', SUPLEMENTOS.map(s => s.n).join(', ') || 'Nenhum']].filter(([k]) => !SEMCONTA || !['calorias','proteina','suplementos'].includes(k)),
  rotina:() => [
    ['perfil', 'Seus dados', C.perfil ? perfilTexto(C.perfil) : 'Preencha para calcular a sua dieta'],
    ['semana', 'Dias da semana', `Musculação: ${diasDe(LETRAS)}. Corrida: ${diasCorrida()}`],
    ['horarios', 'Horários', `Treino ${hora(C.horas.treino)}, corrida ${hora(C.horas.corrida)}, café ${hora(C.horas.cafe)}`],
    ['assistente', 'Assistente com IA', temChave() ? 'Ligado' : 'Desligado'],
    ['original', 'Voltar ao plano original', 'Seus treinos registrados ficam']],
};
const EXEMPLOS = { treino:'Ex.: troca o agachamento livre por leg press', corrida:'Ex.: passar a corrida longa para domingo', comida:'Ex.: não gosto de atum', rotina:'Ex.: só consigo treinar terça e quinta' };
export function telaAjustar() {
  const p = ui.parte, S = M.S, s = p === 'treino' ? series({ EX, TREINOS }, C) : null, mx = s && Math.max(22, ...Object.values(s));
  return `${voltar('sairajuste', TELA[ui.volta] || 'Voltar')}<div class="m bl"><h1>Ajustar</h1>${segmentos('O que ajustar', Object.entries(PARTES).map(([k, n]) => [k, n, k === p]), 'parte')}</div>
  <form class="m bl" data-f="pedido"><label for="ped"><h2>O que você quer mudar?</h2></label><textarea id="ped" name="t" rows="2" maxlength="600" placeholder="${EXEMPLOS[p]}" enterkeyhint="send"></textarea>
  <button class="bt">Ver como fica</button><p class="peq">${temChave() ? 'O assistente com IA responde. Nada muda antes de você conferir.' : 'Entendo pedidos curtos, sem internet. Nada muda antes de você conferir.'} <button type="button" class="lk" data-a="aj" data-v="assistente">${temChave() ? 'Configurar' : 'Ligar a IA'}</button></p></form>
  <div class="m"><div class="ls">${LINHAS[p]().map(([k, n, v]) => `<button class="ln" data-a="aj" data-v="${k}"><span><b>${n}</b><small class="corta">${esc(v)}</small></span>${SETA}</button>`).join('')}</div></div>
  ${s ? `<section class="m bl"><h2>Séries por semana</h2><p>Entre 10 e 20 é a faixa boa para crescer. Músculo que ajuda em outro exercício conta meia série.${C.prog || C.dias.D !== null ? '' : ' Aqui a maioria fica um pouco abaixo de propósito: o treino cabe em 45 minutos e a corrida também cansa a perna.'}</p><div>${Object.entries(s).filter(([k, v]) => v || !C.prog && k !== 'ombrot').map(([k, v]) => `<div class="ser"><span>${MUSCULOS[k]}</span><i style="--v:${v/mx}"></i><b>${R.num(v)}</b></div>`).join('')}</div></section>` : ''}
  ${S.hist.length ? `<section class="m bl"><h2>Mudanças feitas</h2><div class="ls">${S.hist.slice(0, 8).map((h, i) => `<div class="ln"><span><b>${esc(h.txt)}</b><small>${dataCurta(h.d)}</small></span>${i ? '' : '<button class="lk" data-a="desfazerajuste">Desfazer</button>'}</div>`).join('')}</div></section>` : ''}`;
}
const SETA = '<svg class="st" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

// ---------- peças de formulário ----------
// Valor atual fora da lista entra nela: sem isso, nada viria marcado e enviar mudaria o ajuste.
const comAtual = (l, v, n) => l.some(([k]) => +k === +v) ? l : [...l, [String(v), n]].sort((a, b) => a[0] - b[0]);
const opcoes = (nome, l, sel, tipo = 'checkbox') => `<div class="mq">${l.map(([v, n]) => `<label><input type="${tipo}" name="${nome}" value="${v}" ${sel.includes(v) ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>`;
const campo = (n, nome, v = '', x = '') => `<label class="campo">${n}<input name="${nome}" value="${esc(v)}" autocomplete="off" ${x}></label>`;
const NUM = 'inputmode="decimal"', sel = (n, nome, l, v, x = '') => `<label class="campo">${n}<select name="${nome}" ${x}>${l.map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const form = (op, tit, txt, corpo, bot = 'Ver como fica') => folha(`<h2>${tit}</h2>${txt ? `<p>${txt}</p>` : ''}<form data-f="op" data-op="${op}" class="fo">${corpo}<button class="bt">${bot}</button></form>`);
const grupos = () => { const g = {}; for (const [k, a] of Object.entries(ALIMENTOS)) (g[GRUPOA[k]] ||= []).push([k, a.n]); return Object.entries(g); };
const alimentos = (nome, sel) => grupos().map(([g, l]) => `<fieldset><legend>${GRUPOS[g].n}</legend>${opcoes(nome, l.map(([k, n]) => [k, esc(n)]), sel)}</fieldset>`).join('');
const mmss = s => s ? [Math.floor(s/60), s%60] : ['', ''], hhmm = m => `${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
// Mesmos campos na primeira abertura e na edição. A pergunta sobre gravidez só aparece quando o sexo é feminino (app.css).
const camposPerfil = () => { const p = C.perfil, u = R.mediaMovel(M.S.pesos).at(-1); return `<div class="dupla">${campo('Peso (kg)', 'kg', p ? R.num(p.kg) : u ? R.num(u.kg) : '', NUM)}${campo('Altura (cm)', 'cm', p ? p.cm : '', NUM)}</div>${campo('Idade', 'idade', p ? p.idade : '', 'inputmode="numeric"')}<fieldset><legend>Sexo, que a fórmula usa na conta</legend>${opcoes('sexo', [['f','Feminino'],['m','Masculino']], [p?.sexo], 'radio')}</fieldset><div class="gest">${opcoes('gestante', [['1','Grávida ou amamentando']], [p?.gestante ? '1' : ''])}</div>`; };
const CUIDADO_PERFIL = '<p class="peq">Seus dados ficam só neste aparelho e na sua cópia de segurança. Tem diabetes, doença nos rins ou já teve transtorno alimentar? Monte a dieta com um profissional.</p>';
// Tela inteira, e não folha: no iPhone o teclado cobria a folha e empurrava a página.
// Sem ui.antes é a primeira abertura; com ele, a pessoa veio de outra tela e volta para lá.
export const telaPerfil = () => `<div class="entrada">${ui.antes ? `${voltar('sairperfil', 'Voltar')}<div class="m bl"><h1>Seus dados</h1><p>Calculo calorias, proteína e as gramas de cada prato. Você confere antes de mudar.</p></div>` : '<div class="m bl"><h1>Antes de começar</h1><p>Com quatro dados, calculo calorias, proteína e as gramas de cada prato para o seu corpo.</p></div>'}
  <div class="m bl"><form data-f="op" data-op="perfil" class="fo">${camposPerfil()}<button class="bt">Ver como fica</button></form>${CUIDADO_PERFIL}
  ${ui.antes ? (C.perfil ? '<button class="lk" data-a="apagarperfil">Apagar meus dados</button>' : '') : '<button class="bt vaz" data-a="pularperfil">Pular por agora</button><p class="peq">Sem isso, a dieta aparece com quantidades de exemplo.</p>'}</div></div>`;
// ---------- montar meu treino: questionário em tela inteira, uma pergunta por vez ----------
const OBJ_TXT = { gordura:['Perder gordura sem perder músculo', 'De 6 a 15 repetições e descanso mais curto. A dieta faz o resto.'], massa:['Ganhar massa muscular', 'De 6 a 15 repetições, perto de 10 a 20 séries por músculo na semana.'], forca:['Ficar mais forte', 'Cargas altas: de 4 a 6 repetições nos exercícios principais e descanso longo.'], condic:['Condicionamento e resistência', 'Mais repetições e pouco descanso. Combina com a corrida.'] };
const linhaQ = (nome, v, t, sub, on) => `<label class="traz"><input type="radio" name="${nome}" value="${v}" ${on ? 'checked' : ''}><span><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span></label>`;
const perguntas = () => {
  const p = C.prog, semana = DOW.map(d => [String(d), CURTO[d]]), forca = Object.keys(TREINOS).filter(t => C.dias[t] !== null).map(t => String(C.dias[t]));
  return [
    ['Qual é o seu objetivo agora?', '', Object.entries(OBJ_TXT).map(([k, [t, x]]) => linhaQ('obj', k, t, x, p?.obj === k)).join('')],
    ['Em quais dias dá para fazer musculação?', 'De 2 a 6 dias. Com 2 ou 3, cada treino pega o corpo inteiro. Com 4 ou mais, alterna superior e inferior; em séries tradicionais, 5 ou 6 dias dividem por grupos musculares.', opcoes('forca', semana, forca)],
    ['E em quais dias você corre?', 'De 1 a 3 dias, sem contar a coringa. O bloco de corrida continua, e a perna pesada não cai na véspera da corrida forte nem da longa.', opcoes('corrida', semana, ['l','q','g'].filter(k => C.dias[k] !== null).map(k => String(C.dias[k])))],
    ['Quanto tempo você tem por treino?', 'Contando o aquecimento.', opcoes('min', TEMPOS.map(m => [String(m), `${m} min`]), [String(p?.min || (TEMPOS.includes(C.tempo) ? C.tempo : 45))], 'radio')],
    ['Como prefere fazer os exercícios?', '', linhaQ('estilo', 'dupla', 'Pares na mesma seção', `Dois exercícios lado a lado e descanso depois do segundo. Rende mais em pouco tempo.${p ? '' : ' É o formato de hoje.'}`, !p || p.estilo === 'dupla') + linhaQ('estilo', 'serie', 'Séries tradicionais', 'Um exercício por vez, com descanso entre as séries. Bom para cargas altas, mas pede mais tempo.', p?.estilo === 'serie') + linhaQ('estilo', 'trinca', 'Trincas', 'Três exercícios em sequência. Só funciona se os três aparelhos ficarem perto um do outro.', p?.estilo === 'trinca')],
    ['Há quanto tempo você faz musculação?', 'Para quem está começando, escolho mais máquinas e menos exercícios.', Object.entries(NIVEIS).map(([k, t]) => linhaQ('nivel', k, t, '', p?.nivel === k)).join('')],
    ['Últimos detalhes', '', `<fieldset><legend>Equipamento</legend>${opcoes('equip', Object.entries(EQUIP), [C.equip], 'radio')}</fieldset><fieldset><legend>Alguma parte do corpo dói?</legend>${opcoes('poupar', Object.entries(PARTE_CORPO), C.poupar)}</fieldset><fieldset><legend>Músculo em foco</legend>${opcoes('foco', [['nenhum','Equilibrado'], ...Object.entries(FOCOS).map(([k, x]) => [k, x[0]])], [C.foco || 'nenhum'], 'radio')}</fieldset>`],
  ];
};
export const telaMontar = () => { const q = perguntas(); return `<div class="entrada">${voltar('sairmontar', 'Voltar')}<div class="m bl"><h1>Montar meu treino</h1><p>${q.length} perguntas. No fim você vê o treino novo e decide se troca. Os treinos que você já fez continuam guardados.</p></div>
  <div class="m"><form data-f="op" data-op="montar_treino" class="fo">${q.map(([t, x, corpo], i) => `<fieldset class="qp" ${i ? 'hidden' : ''}><legend><span class="peq">Pergunta ${i+1} de ${q.length}</span><h2>${t}</h2></legend>${x ? `<p class="peq">${x}</p>` : ''}${corpo}</fieldset>`).join('')}
  <button type="button" class="bt" data-a="qpasso" data-v="1">Próxima</button><button class="bt" hidden>Ver como fica</button><button type="button" class="lk" data-a="qpasso" data-v="-1" hidden>Voltar à pergunta anterior</button></form></div></div>`; };
const FALTA = [f => !f.get('obj') && 'Escolha um objetivo.', f => (f.getAll('forca').length < 2 || f.getAll('forca').length > 6) && 'Marque de 2 a 6 dias de musculação.', f => (f.getAll('corrida').length < 1 || f.getAll('corrida').length > 3) && 'Marque de 1 a 3 dias de corrida.', () => false, () => false, f => !f.get('nivel') && 'Diga há quanto tempo você treina.'];
function passoQ(v) {
  const f = $('#tela form'), ps = [...f.querySelectorAll('.qp')], i = ps.findIndex(x => !x.hidden), j = Math.max(0, Math.min(ps.length-1, i + v));
  if (v > 0) { const e = FALTA[i]?.(new FormData(f)); if (e) return A.erroFolha(e); }
  f.querySelector('.erro')?.remove(); ps[i].hidden = true; ps[j].hidden = false;
  f.querySelector('[data-v="1"]').hidden = j === ps.length-1; f.querySelector('button:not([type])').hidden = j < ps.length-1; f.querySelector('[data-v="-1"]').hidden = j === 0;
  scrollTo(0, 0); const h = ps[j].querySelector('h2'); h.tabIndex = -1; h.focus({ preventScroll:true });
}
const ABRE = {
  montar:() => { if (ui.aba !== 'montar') ui.antes = ui.aba; fechar(); A.ir('montar'); },
  perfil:() => { if (ui.aba !== 'perfil') ui.antes = ui.aba; fechar(); A.ir('perfil'); },
  exercicios:() => folha(`<h2>Exercícios</h2><p>Toque no que quer trocar. Ele muda no plano, em toda semana.</p>${Object.keys(TREINOS).filter(t => C.dias[t] !== null).map(t => `<div><h3>${nomeTreino(t)}</h3>${TREINOS[t].tri.map(x => x.ex.map(e => `<button class="op" data-a="trocarplano" data-v="${t}:${e}"><b>${EX[e].n}</b><small>${MUSCULOS[EX[e].m]}, ${faixaTxt(EX[e])}${EX[e].u === 's' ? ' s' : ' repetições'}</small></button>`).join('')).join('')}</div>`).join('')}<button class="bt vaz" data-a="aj" data-v="exercicio_novo">Cadastrar um exercício</button>`),
  exercicio_novo:(v = '') => form('novo_exercicio', 'Novo exercício', v ? `Entra no lugar de ${EX[v.split(':')[1]].n.toLowerCase()}.` : 'Depois ele aparece nas trocas do mesmo músculo.', `${v ? `<input type="hidden" name="treino" value="${v.split(':')[0]}"><input type="hidden" name="sai" value="${v.split(':')[1]}">` : ''}${campo('Nome', 'nome', '', 'maxlength="44" required')}${sel('Músculo principal', 'musculo', Object.entries(MUSCULOS), v ? EX[v.split(':')[1]].m : 'peito')}${sel('Equipamento', 'equipamento', [['maq','Máquina'],['polia','Polia'],['hal','Halteres'],['barra','Barra'],['corpo','Peso do corpo']], 'maq')}<div class="dupla">${campo('De (repetições)', 'de', 8, NUM)}${campo('Até', 'ate', 12, NUM)}</div><fieldset><legend>Costuma incomodar alguma articulação?</legend>${opcoes('forca', Object.entries(PARTE_CORPO), [])}</fieldset>`),
  carga:() => form('anotar_carga', 'Anotar o peso dos exercícios', 'Ligado, cada série pede também o peso; o app diz quando subir e mostra a sua força em Evolução. O que você já anotou continua guardado nos dois casos.', opcoes('anotar', [['0','Não anotar'],['1','Anotar']], [C.carga ? '1' : '0'], 'radio')),
  tempo:() => form('tempo', 'Tempo por treino', 'Com menos tempo, corto descanso e depois séries do fim. Com mais, somo séries nos primeiros blocos.', opcoes('minutos', comAtual([['0',`Padrão, ${C.prog?.min || 45}`],['25','25'],['30','30'],['35','35'],['40','40'],['50','50'],['60','60']], C.tempo || 0, C.tempo), [String(C.tempo || 0)], 'radio')),
  poupar:() => form('poupar', 'Dor ou lesão', 'Marque o que incomoda. Troco todo exercício que força essa parte. Dor forte, inchaço ou que piora a cada treino: pare e procure um médico ou fisioterapeuta.', opcoes('partes', Object.entries(PARTE_CORPO), C.poupar)),
  foco:() => form('foco', 'Músculo em foco', 'Em cada treino, troco um exercício pequeno por séries do músculo escolhido, sem alongar o tempo. A D e a E, se você usa, continuam sem perna.', opcoes('grupo', [['nenhum','Equilibrado'], ...Object.entries(FOCOS).map(([k, x]) => [k, x[0]])], [C.foco || 'nenhum'], 'radio')),
  equipamento:() => form('equipamento', 'Equipamento', 'Bom para viagem ou academia fechada. Para voltar, é só escolher de novo.', opcoes('modo', Object.entries(EQUIP), [C.equip], 'radio')),
  descanso:() => form('descanso', 'Descanso', 'Vale para o fim de cada bloco. Mais descanso no exercício mais pesado ajuda a manter a carga.', `${sel('Bloco', 'alvo', Object.keys(TREINOS).flatMap(t => TREINOS[t].tri.map((x, i) => [`${t}-${i+1}`, `${t}: ${x.ex.map(e => EX[e].n.toLowerCase()).join(' e ')}, ${x.desc} s`])), 'A-1')}${campo('Segundos', 'segundos', TREINOS.A.tri[0].desc, NUM)}`),
  inicio:() => form('inicio', 'Começo do bloco', `São 6 semanas, sempre a partir de uma segunda. Use para adiar ou, depois do teste de 5 km, para fazer o bloco de novo.`, campo('Segunda-feira', 'data', C.inicio >= R.segunda(hoje()) ? C.inicio : R.somaDias(R.segunda(hoje()), 7), 'type="date" required')),
  marca:() => { const [a, b] = [5, 10].map(k => mmss(semTempos(C) ? null : C.marca[k])); form('marca', 'Seus tempos', 'Recalculo todos os ritmos. Pode deixar um dos dois em branco.', `<fieldset><legend>5 km</legend><div class="dupla">${campo('Minutos', 'm5', a[0], NUM)}${campo('Segundos', 's5', a[1], NUM)}</div></fieldset><fieldset><legend>10 km</legend><div class="dupla">${campo('Minutos', 'm10', b[0], NUM)}${campo('Segundos', 's10', b[1], NUM)}</div></fieldset>`); },
  volume:() => form('volume_corrida', 'Volume de corrida', 'Muda a corrida leve, a coringa e a longa. A corrida forte e o teste ficam iguais.', opcoes('porcento', comAtual([['70','70%'],['80','80%'],['90','90%'],['100','Plano'],['110','110%'],['120','120%']], C.volume, `${C.volume}%`), [String(C.volume)], 'radio')),
  semana:() => form('semana', 'Dias da semana', 'Marque quando você pode. Eu distribuo os treinos para a perna pesada não cair antes da corrida forte nem da longa.' + (C.prog ? '' : ' Com 4 ou 5 dias entram treinos de 30 minutos, só de superiores: a perna não ganha carga.'), `<fieldset><legend>${C.prog ? `Musculação, ${Object.keys(C.prog.T).length} dias` : 'Musculação, de 2 a 5 dias'}</legend>${opcoes('forca', DOW.map(d => [String(d), CURTO[d]]), Object.keys(TREINOS).filter(t => C.dias[t] !== null).map(t => String(C.dias[t])))}</fieldset><fieldset><legend>Corrida, de 1 a 3 dias</legend>${opcoes('corrida', DOW.map(d => [String(d), CURTO[d]]), ['l','q','g'].filter(k => C.dias[k] !== null).map(k => String(C.dias[k])))}</fieldset><fieldset><legend>Corrida coringa, leve e opcional</legend>${opcoes('coringa', [['1','Quero'],['0','Sem coringa']], [C.dias.x === null ? '0' : '1'], 'radio')}</fieldset><button type="button" class="lk" data-a="aj" data-v="mover">Prefiro mover um só</button>`),
  mover:() => form('mover', 'Mover um dia', 'Se já houver outro do mesmo tipo no dia, eles trocam de lugar.', `${sel('O quê', 'item', [...LETRAS.filter(t => C.dias[t] !== null).map(t => [t, `${nomeTreino(t)}, ${DIAS[C.dias[t]].toLowerCase()}`]), ...Object.entries(CORRIDAS).filter(([k]) => C.dias[k] !== null).map(([k, n]) => [k, `${n}, ${DIAS[C.dias[k]].toLowerCase()}`])])}${sel('Para', 'dia', DOW.map(d => [String(d), DIAS[d]]), '1')}`),
  fora:() => form('nao_como', 'O que você não come', 'Troco por um equivalente e refaço as gramas. Se o prato não fechar a proteína sem ele, o prato sai.', alimentos('alimentos', C.fora)),
  prato:() => form('novo_prato', 'Criar um prato', 'Marque uma proteína, um carboidrato e o que mais quiser.' + (SEMCONTA ? '' : ' As gramas saem certas para cada tipo de dia.'), `${campo('Nome do prato', 'nome', '', 'maxlength="44" required')}${sel('Refeição', 'refeicao', REFS_DIA.map(r => [r, REF[r]]), 'almoco')}${alimentos('alimentos', [])}`),
  alimento_novo:() => form('novo_alimento', 'Cadastrar alimento', 'Use a coluna de 100 g do rótulo.', `${campo('Nome', 'nome', '', 'maxlength="44" required')}${sel('Grupo', 'grupo', Object.entries(GRUPOS).map(([k, g]) => [k, g.n]), 'carne')}<div class="dupla">${campo('Calorias (kcal)', 'kcal', '', NUM)}${campo('Proteína (g)', 'proteina', '', NUM)}</div><div class="dupla">${campo('Gordura (g)', 'gordura', '', NUM)}${campo('Carboidrato (g)', 'carboidrato', '', NUM)}</div>`),
  refeicoes:() => form('refeicoes', 'Refeições por dia', 'Com 3, o lanche sai e as outras crescem. O total do dia é o mesmo.', opcoes('quantas', [['3','3'],['4','4']], [String(C.refs)], 'radio')),
  calorias:() => form('calorias', 'Calorias', 'Soma ou tira da dieta escolhida. A maior parte sai do carboidrato; a proteína não muda.', opcoes('delta', comAtual([-300,-200,-100,0,100,200,300].map(n => [String(n), n ? sinal(n) : 'Como na dieta']), C.kcal, sinal(C.kcal)), [String(C.kcal)], 'radio')),
  proteina:() => { const u = M.S.pesos.at(-1); form('proteina', 'Proteína', `${C.perfil ? `Para o seu perfil, vai de ${faixaProt(C.perfil).join(' a ')} g. Escreva 0 para voltar ao padrão. ` : u ? `Pelo seu último peso, 2 g por quilo dão ${Math.round(u.kg*2/5)*5} g. ` : ''}As calorias do dia não mudam.`, campo('Gramas por dia', 'gramas', C.prot || R.meta(C.plano === 'ideal' ? 'treino' : C.plano).p, NUM)); },
  suplementos:() => folha(`<h2>Suplementos</h2><div>${SUPLEMENTOS.map(s => `<div class="feita"><span>${s.n}<small>${s.q}</small></span><button class="lk" data-a="tirasup" data-v="${s.id}">Tirar</button></div>`).join('')}</div><form data-f="op" data-op="suplemento" class="fo"><h3>Incluir outro</h3><input type="hidden" name="acao" value="adicionar">${campo('Nome', 'nome', '', 'maxlength="44" required')}${campo('Dose', 'dose', '', 'maxlength="80" placeholder="Ex.: 1 cápsula no almoço"')}<button class="bt">Incluir</button></form>`),
  horarios:() => form('horarios', 'Horários', 'A tela Hoje segue esta ordem.', Object.entries({ cafe:'Café da manhã', treino:'Musculação', almoco:'Almoço', ...(C.refs === 4 ? { lanche:'Lanche' } : {}), corrida:'Corrida', jantar:'Jantar', longao:'Corrida longa' }).map(([k, n]) => campo(n, k, hhmm(C.horas[k]), 'type="time" required')).join('')),
  original:() => form('original', 'Voltar ao original', 'Seus dados, tempos de 5 e 10 km, treinos feitos, corridas, peso e pratos que você criou continuam guardados.', opcoes('parte', [['treino','Treino'],['corrida','Corrida'],['comida','Comida'],['tudo','Tudo']], ['tudo'], 'radio')),
  assistente:async () => { const m = await ia(); folha(`<h2>Assistente com IA</h2><p>Com ele você escreve do seu jeito, pede várias mudanças juntas e tira dúvidas sobre o plano. Sem ele, os botões e os pedidos curtos continuam funcionando.</p><p>Precisa de uma chave da API da Anthropic, que você cria em <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener">platform.claude.com</a>. É paga por uso e separada da assinatura do Claude. Ponha um limite de gasto baixo na conta.</p><p>Ao usar, vão para a Anthropic seu pedido, a tendência do peso e o plano atual, com dias, tempos de corrida, dores marcadas e o que você não come. Peso, altura, idade e as metas de calorias e proteína ficam aqui, a não ser que você escreva no pedido.</p><p>A chave fica só neste aparelho e não entra na cópia de segurança.</p><form data-f="chave" class="fo">${campo(temChave() ? 'Trocar a chave' : 'Chave da API', 'chave', '', `type="password" autocapitalize="off" spellcheck="false" placeholder="${temChave() ? 'Deixe vazio para manter' : 'sk-ant-...'}"`)}${sel('Modelo', 'modelo', Object.entries(m.MODELOS), m.modelo.ler())}<button class="bt">Salvar</button>${temChave() ? '<button type="button" class="lk" data-a="tirachave">Desligar e apagar a chave</button>' : ''}</form>`); },
};
// Lê o formulário e devolve os parâmetros da operação.
const LER = {
  montar_treino:f => ({ objetivo:f.get('obj'), forca:f.getAll('forca').map(Number), corrida:f.getAll('corrida').map(Number), minutos:+f.get('min'), estilo:f.get('estilo'), nivel:f.get('nivel'), equipamento:f.get('equip'), poupar:f.getAll('poupar'), foco:f.get('foco') }),
  perfil:f => ({ ...Object.fromEntries(['kg','cm','idade'].map(k => [k, R.lerNum(f.get(k)) ?? NaN])), sexo:f.get('sexo'), gestante:f.get('sexo') === 'f' && !!f.get('gestante') }),
  anotar_carga:f => ({ anotar:f.get('anotar') === '1' }), tempo:f => ({ minutos:+f.get('minutos') }), poupar:f => ({ partes:f.getAll('partes') }), foco:f => ({ grupo:f.get('grupo') }), equipamento:f => ({ modo:f.get('modo') }),
  novo_exercicio:f => { const q = f.get('equipamento'); return { nome:f.get('nome'), musculo:f.get('musculo'), equipamento:q, unidade:q === 'hal' ? 'hal' : q === 'corpo' ? 'corpo' : 'kg', de:R.lerNum(f.get('de')), ate:R.lerNum(f.get('ate')), forca:f.getAll('forca'), composto:false, treino:f.get('treino') || undefined, sai:f.get('sai') || undefined }; },
  repeticoes:f => ({ exercicio:f.get('exercicio'), de:R.lerNum(f.get('de')), ate:R.lerNum(f.get('ate')), salto_kg:f.get('salto') ? R.lerNum(f.get('salto')) : undefined }),
  descanso:f => { const [t, i] = f.get('alvo').split('-'); return { treino:t, bloco:+i, segundos:R.lerNum(f.get('segundos')) }; },
  inicio:f => ({ data:f.get('data') }), volume_corrida:f => ({ porcento:+f.get('porcento') }),
  marca:f => { const t = k => (R.lerNum(f.get('m'+k)) || 0)*60 + (R.lerNum(f.get('s'+k)) || 0); return { cinco:t(5), dez:t(10) }; },
  semana:f => ({ forca:f.getAll('forca').map(Number), corrida:f.getAll('corrida').map(Number), coringa:f.get('coringa') === '1' }), mover:f => ({ item:f.get('item'), dia:+f.get('dia') }),
  nao_como:f => ({ alimentos:f.getAll('alimentos') }), novo_prato:f => ({ nome:f.get('nome'), refeicao:f.get('refeicao'), alimentos:f.getAll('alimentos') }),
  novo_alimento:f => ({ nome:f.get('nome'), grupo:f.get('grupo'), ...Object.fromEntries(['kcal','proteina','gordura','carboidrato'].map(k => [k, R.lerNum(f.get(k)) ?? 0])) }),
  refeicoes:f => ({ quantas:+f.get('quantas') }), calorias:f => ({ delta:+f.get('delta') }), proteina:f => ({ gramas:R.lerNum(f.get('gramas')) }),
  suplemento:f => ({ acao:f.get('acao'), nome:f.get('nome'), dose:f.get('dose') }), horarios:f => Object.fromEntries([...f.entries()]), original:f => ({ parte:f.get('parte') }),
};

// ---------- prévia ----------
const TITULO = { montar_treino:'Treino novo', trocar_exercicio:'Troca de exercício', poupar:'Dor ou lesão', equipamento:'Equipamento', anotar_carga:'Anotar o peso', tempo:'Tempo por treino', foco:'Músculo em foco', repeticoes:'Repetições', descanso:'Descanso', novo_exercicio:'Novo exercício', semana:'Dias da semana', mover:'Dia movido', inicio:'Começo do bloco', marca:'Seus tempos', volume_corrida:'Volume de corrida', perfil:'Seus dados', dieta:'Dieta', calorias:'Calorias', proteina:'Proteína', refeicoes:'Refeições', horarios:'Horários', nao_como:'O que você não come', trocar_alimento:'Troca de alimento', novo_alimento:'Novo alimento', novo_prato:'Prato novo', suplemento:'Suplementos', original:'Volta ao original' };
const resumo = (ops, m) => { const u = ops.some(o => o.op === 'perfil') ? null : m.length === 1 || ops[0]?.op === 'trocar_exercicio' ? m[0] : null, t = [...new Set(ops.map(o => TITULO[o.op]))].join(', '); return u && u.de !== 'não existia' ? `${t}: ${u.de} por ${u.para}` : t; };
const linhas = m => m.map(x => `<li><small>${esc(x.onde)}</small><span><s>${esc(x.de)}</s><b>${esc(x.para)}</b></span></li>`).join('');
function mostrar(ops, r, fala = '') {
  if (!r.mudou.length && !fala && ops.some(o => o.op === 'poupar' && o.p.partes?.length)) return folha('<h2>Já está marcado</h2><p>O plano já evita os exercícios que forçam essa parte. Se a dor continua, piora ou incha, pare e procure um médico ou fisioterapeuta.</p><button class="bt" data-a="fechar">Fechar</button>');
  if (!r.mudou.length) return folha(`<h2>Nada para mudar</h2><p>${fala ? esc(fala) : 'Seu plano já está assim.'}</p>${recusado(r.recusas)}<button class="bt" data-a="fechar">Fechar</button>`);
  const apagar = ops.some(o => o.op === 'perfil' && o.p.apagar); previa = { c:r.c, txt:resumo(ops, r.mudou), apagar }; const m = r.mudou, n = 10;
  folha(`<h2>Como fica</h2>${fala ? `<p>${esc(fala)}</p>` : ''}<ul class="muda">${linhas(m.slice(0, n))}</ul>${m.length > n ? `<details><summary>Ver mais ${m.length-n}</summary><ul class="muda">${linhas(m.slice(n))}</ul></details>` : ''}${apagar ? '<div class="cuidado"><h3>Não dá para desfazer</h3><p>Peso, altura, idade e sexo saem deste aparelho e do histórico de mudanças, junto com o sono, o coração e os batimentos trazidos do relógio. Treinos, corridas e pesagens ficam. Cópias de segurança já salvas não mudam.</p></div>' : ''}${recusado(r.recusas)}${r.avisos.length ? `<div class="cuidado"><h3>Antes de aplicar</h3>${r.avisos.slice(0, 6).map(a => `<p>${esc(a)}</p>`).join('')}</div>` : ''}<button class="bt" data-a="aplicarajuste">${apagar ? 'Apagar' : 'Aplicar'}</button><button class="bt vaz" data-a="fechar">Deixar como está</button>`);
}
// O que o app recusou de um pedido à IA, com os números que ela não recebe.
const recusado = l => l?.length ? `<div class="cuidado"><h3>O app não aceitou</h3>${l.slice(0, 3).map(t => `<p>${esc(t)}</p>`).join('')}</div>` : '';
const formAberto = () => $('#folha').open ? $('#folha form') : ['perfil','montar'].includes(ui.aba) && $('#tela form');
// Roda as operações e mostra a prévia; recusa vira mensagem dentro da folha ou aviso.
function tentar(ops, fala) {
  $('#tela .erro')?.remove();
  try { mostrar(ops, propor(C, ops, hoje()), fala); return true; }
  catch (e) { if (!(e instanceof Recusa)) throw e; if (formAberto()) A.erroFolha(e.message); else folha(`<h2>Não dá desse jeito</h2><p>${esc(e.message)}</p><button class="bt" data-a="fechar">Entendi</button>`); return false; }
}
async function pedir(txt) {
  if (!txt.trim()) return; const t = tendencia();
  // Sinal de alerta vem antes de qualquer ajuste de plano, com ou sem a IA.
  if (urgente(txt)) return folha('<h2>Pare o treino agora</h2><p>Dor no peito, falta de ar fora do normal, tontura ou desmaio podem ser algo sério. Se for forte ou não passar em poucos minutos, ligue 192 (SAMU) ou vá a um pronto-socorro.</p><p>Se já passou, fale com um médico antes de voltar a treinar.</p><a class="bt" href="tel:192">Ligar 192</a><button class="bt vaz" data-a="fechar">Fechar</button>');
  // Treino novo precisa das respostas do questionário; nem a IA nem as frases curtas montam um sem elas.
  if (/montar (um |outro |meu |o )?treino|(treino|ficha) nov|outr[oa] (treino|ficha)|nov[oa] (treino|ficha)|mudar o formato|questionario/.test(txt.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''))) return ABRE.montar();
  if (!temChave()) {
    const ops = entender(txt, C), alergia = falaDeAlergia(txt), come = ops.find(o => o.op === 'nao_como');
    if (ops.length) return tentar(ops, ops[0].op === 'poupar' && soMelhora(txt) ? 'Que bom. Volte aos poucos: comece com menos carga e pare se a dor voltar.' : alergia && come ? `Entendi: ${juntar(come.p.alimentos.filter(a => !C.fora.includes(a)).map(a => ALIMENTOS[a].n.toLowerCase())) || 'o que já estava marcado'}. Faltou algum? Marque em Comida, O que você não come. Em caso de alergia, confira sempre o rótulo.` : alergia ? 'Não reconheci o alimento da alergia, então o cardápio não mudou por causa dela. Marque em Comida, O que você não come.' : undefined);
    if (alergia) return folha('<h2>Não reconheci esse alimento</h2><p>Nada mudou no cardápio. Confira os pratos em Comida e marque o que você não pode comer.</p><button class="bt" data-a="aj" data-v="fora">Marcar o que não como</button><button class="bt vaz" data-a="fechar">Fechar</button>');
    if (semParteDolorida(txt)) return folha('<h2>Sobre essa dor</h2><p>Eu só sei adaptar o treino para joelho, ombro, lombar e punho. Em outra parte, pare o exercício ou a corrida que causa a dor. Se for forte, inchar ou durar mais de uma semana, procure um médico ou fisioterapeuta.</p><p><strong>Se a dor for no peito, pare e ligue 192.</strong></p><button class="bt" data-a="aj" data-v="poupar">Abrir Dor ou lesão</button><button class="bt vaz" data-a="fechar">Fechar</button>');
    return folha(`<h2>Não entendi esse pedido</h2><p>Sem a IA, entendo frases curtas como estas:</p><ul class="simples"><li>mais dois dias de musculação</li><li>troca o supino reto por supino na máquina</li><li>estou com dor no joelho</li><li>só tenho 30 minutos</li><li>passar a corrida longa para domingo</li><li>corri 5 km em 26:30</li><li>não gosto de atum</li></ul><button class="bt" data-a="fechar">Tentar de novo</button><button class="bt vaz" data-a="aj" data-v="assistente">Ligar a IA</button>`);
  }
  // Fechou a folha ou pediu outra coisa: a resposta antiga não aparece nem trava o pedido seguinte.
  const eu = ++vez, velho = () => eu !== vez || !$('#folha').open || !$('#pensando'); folha('<h2>Pensando no seu pedido</h2><p role="status" id="pensando">Costuma levar alguns segundos.</p>');
  try {
    const m = await ia(), base = C, r = await m.perguntar(txt, C, { hoje:hoje(), semana:ag(hoje()).semana.rotulo, tendencia:t }, conversa);
    if (velho()) return; if (C !== base) return folha('<h2>O plano mudou enquanto eu pensava</h2><p>Peça de novo, por favor.</p><button class="bt" data-a="fechar">Fechar</button>');
    if (r.ops.length) { conversa = []; mostrar(r.ops, { c:r.c, mudou:comparar(C, r.c), avisos:verAvisos(r.c, C, hoje()), recusas:r.recusas }, r.texto); }
    else { conversa = r.conversa; folha(`<h2>Resposta</h2><p>${esc(r.texto || 'Não consegui montar uma mudança com esse pedido.')}</p>${recusado(r.recusas)}<form data-f="pedido" class="fo"><label class="campo">Responder<textarea name="t" rows="2" maxlength="600"></textarea></label><button class="bt">Enviar</button></form><button class="bt vaz" data-a="fechar">Fechar</button>`); }
  } catch (e) { if (!velho()) folha(`<h2>Não deu certo</h2><p>${esc(e.message)}</p><button class="bt" data-a="fechar">Fechar</button>`); }
}

// ---------- iPhone ----------
export function telaIphone() {
  const S = M.S;
  return `${voltar('sairajuste', TELA[ui.volta] || 'Voltar')}<div class="m bl"><h1>App Saúde</h1><p>Traga do iPhone as corridas e os batimentos que o Exercício gravou. ${S.saude ? `Última vez: ${dataCurta(S.saude)}.` : ''} Se você corre com o relógio da Garmin, use a tela Garmin.</p>
  <a class="bt" href="shortcuts://run-shortcut?name=Buscar%20Sa%C3%BAde" data-a="rodou">1. Rodar o atalho</a><button class="bt vaz" data-a="colar">2. Colar aqui</button><button class="lk" data-a="colarmao">Colar à mão</button></div>
  <section class="m bl"><h2>Montar o atalho</h2><p>Uma vez só, uns 5 minutos no app Atalhos. Os nomes das ações podem variar um pouco conforme o iOS.</p>${passos(PASSOS)}</section>
  <section class="m bl"><h2>Trazer o histórico</h2><p>No app Saúde, toque na sua foto e em Exportar Todos os Dados de Saúde. Salve em Arquivos e escolha o arquivo aqui. Vêm todas as corridas e treinos de força antigos. O arquivo é lido no aparelho e não vai para lugar nenhum.</p><button class="bt" data-a="escolhersaude">Escolher o arquivo</button><input type="file" id="arqsaude" accept=".zip,.xml,application/zip,text/xml" hidden></section>
  <section class="m bl"><h2>Por que não é automático</h2><p>A Apple só deixa ler o Saúde quem é app da App Store, e o Atalhos não lê o treino pronto. Ele lê a distância e os batimentos de cada momento. Com isso eu acho a corrida sozinho: são os trechos seguidos em ritmo de corrida, sem contar a caminhada do dia.</p></section>`;
}
const passos = l => `<ol class="passos">${l.map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol>`;

// ---------- Garmin ----------
// O navegador não consegue falar com a Garmin: ela recusa. O atalho busca, copia, e a pessoa cola. A chave fica só no atalho.
const API = 'https://personal.connectapi.garmin.com', cod = t => `<code>${t}</code>`;
export function telaGarmin() {
  const S = M.S, g = quandoGarmin(), z = corpo(), comFc = S.corridas.filter(c => c.fc).length, forca = S.treinos.filter(t => t.fc).length, sinal = S.sinais.at(-1);
  const fontes = [['Corridas', 'Distância, tempo, ritmo e batimentos', comFc ? `${comFc}` : 'nada ainda'], ['Musculação', 'Dia, tempo e batimentos', forca ? `${forca}` : 'nada ainda'], ['Sono e coração', 'Sono, repouso e variação, para ajustar o dia', z ? 'hoje' : sinal ? dataCurta(sinal.d) : 'nada ainda'], ['Histórico', 'As atividades dos últimos 30 dias', '']];
  return `${voltar()}<div class="m bl"><h1>Garmin Connect</h1><p>${g ? `Última busca ${/h/.test(g) ? `hoje, às ${g}` : `em ${g}`}. ` : ''}Os dados vão da Garmin direto para o seu iPhone, sem servidor.</p>
  ${ui.busca === 2 ? '<button class="bt" disabled>Tudo em dia</button><button class="lk" data-a="denovo">Buscar de novo</button>' : ui.busca === 1 ? '<button class="bt" data-a="colargarmin">Colar o que chegou</button><button class="lk" data-a="denovo">O atalho não abriu</button>' : '<a class="bt" href="shortcuts://run-shortcut?name=Buscar%20Garmin" data-a="buscou">Buscar agora</a>'}
  <p class="peq">São dois toques: o app Atalhos busca e copia; você volta e cola.</p>${ui.busca === 1 ? '' : '<div class="linkis"><button class="lk" data-a="colargarmin">Já copiei, colar</button><button class="lk" data-a="colarmaogarmin">Colar à mão</button></div>'}
  ${g ? '' : '<div class="nota"><strong>Primeira vez?</strong> Monte o atalho, mais abaixo. Se algo vier diferente do esperado, o app avisa e nada do que você tem é trocado.</div>'}</div>
  <section class="m bl"><h2>O que vem da Garmin</h2><div class="ls">${fontes.map(([n, s, q]) => `<div class="ln"><span><b>${n}</b><small>${s}</small></span><small>${q}</small></div>`).join('')}</div>${sinal ? '' : '<p class="peq">Sono e coração ainda não chegaram. Até lá, a tela Hoje segue o plano sem ajustar o treino pelo cansaço.</p>'}${sinal || comFc || forca ? '<button class="lk" data-a="apagarsinais">Apagar sono e coração</button>' : ''}</section>
  <section class="m bl"><h2>Os treinos no relógio</h2><p>As corridas do bloco de 4 de janeiro a 13 de fevereiro de 2027 estão no calendário do Garmin Connect, como foram aprovadas. Na hora, é só escolher a do dia no relógio. Se você mudar dias, volume ou começo aqui, lá não muda sozinho. A musculação fica só aqui no app.</p></section>
  <section class="m bl"><h2>O que você continua marcando</h2><p>${C.carga ? 'Carga e repetições' : 'Repetições'} da musculação, refeições e cintura.</p></section>
  <section class="m bl"><h2>Montar o atalho</h2><p>Uma vez só, uns 10 minutos no app Atalhos. Os nomes das ações podem variar um pouco conforme o iOS.</p>${passos(PASSOS_GARMIN())}</section>
  <section class="m bl"><h2>Sem a Garmin</h2><p>Dá para trazer corridas do app Saúde ou registrar à mão na tela Corrida.</p><button class="bt vaz" data-a="iphone">Trazer do app Saúde</button></section>`;
}
const v = t => `<span class="var">${t}</span>`;
const PASSOS_GARMIN = () => [
  ['Crie a chave', 'Entre em <a href="https://connect.garmin.com/app/settings/personalApiToken" target="_blank" rel="noopener">connect.garmin.com</a> e gere uma chave pessoal. Ela aparece uma vez só e tem prazo de validade. Cole a chave só no atalho: nunca aqui no app nem em conversa.'],
  ['Crie o atalho', 'Abra Atalhos, toque em + e dê o nome Buscar Garmin, exatamente assim.'],
  ['Guarde a chave', `Adicione uma ação Texto e cole a chave nela. Depois, Definir Variável com o nome ${v('Chave')}.`],
  ['Prepare as datas', `Adicione Data (atual), Formatar Data no formato personalizado ${cod('yyyy-MM-dd')} e guarde como ${v('Hoje')}. Repita com Ajustar Data, tirando 30 dias, e guarde como ${v('De')}.`],
  ['Peça o acesso', `Adicione Obter Conteúdo de URL, com o método POST e um cabeçalho Authorization com o valor ApiKey, um espaço e ${v('Chave')}:${cod(`${API}/personalapitoken-service/personal-api/personal-api-key/token`)}Guarde o resultado como ${v('Acesso')}. Ele vale 24 horas.`],
  ['Busque os dados', `São quatro ações Obter Conteúdo de URL, com o método GET e o cabeçalho Authorization com o valor Bearer, um espaço e ${v('Acesso')}:${[`/activitylist-service/activities/search/activities?start=0&amp;limit=40&amp;startDate=${v('De')}`, `/sleep-service/sleep/dailySleepSummariesByDate?startDate=${v('De')}&amp;endDate=${v('Hoje')}`, `/hrv-service/hrv/daily/${v('De')}/${v('Hoje')}`, `/usersummary-service/v2/dailysummaries?startDate=${v('De')}&amp;endDate=${v('Hoje')}`].map(u => cod(API + u)).join('')}`],
  ['Copie', 'Adicione um Texto com os quatro resultados, um embaixo do outro, e Copiar para a Área de Transferência.'],
  ['Teste', 'Rode uma vez e permita o acesso. Depois volte aqui e toque em Já copiei, colar.'],
];
const PASSOS = [
  ['Crie o atalho', 'Abra Atalhos, toque em + e dê o nome Buscar Saúde, exatamente assim.'],
  ['Busque a distância', `Adicione a ação que busca amostras do Saúde. Em Tipo, escolha Distância de Caminhada + Corrida. No filtro, deixe ${v('Data de Início')} é hoje.`],
  ['Repita com cada amostra', `Adicione Repetir com Cada. Dentro dela, uma ação Texto com:<br><code>D|${v('Data de Início')}|${v('Data de Término')}|${v('Valor')} ${v('Unidade')}|${v('Fonte')}</code>Cada etiqueta é a variável Item Repetido com esse detalhe. Nas duas datas, toque na variável e escolha o formato ISO 8601 com a hora.`],
  ['Junte as linhas', 'Depois do Fim da Repetição, adicione Combinar Texto com Novas Linhas.'],
  ['Com Apple Watch, some os batimentos', `Repita os três passos com o tipo Frequência Cardíaca e o texto:<br><code>F|${v('Data de Início')}|${v('Valor')}</code>Sem relógio, pule: sem batimentos gravados, o atalho para no meio.`],
  ['Copie', 'Adicione um Texto com os dois textos combinados, um embaixo do outro, e Copiar para a Área de Transferência.'],
  ['Teste', 'Rode uma vez e permita o acesso ao Saúde. Depois volte aqui e toque em Colar aqui.'],
  ['Opcional: rodar sozinho', 'Com Apple Watch, em Automação, escolha Exercício do Apple Watch, ao terminar, Executar Imediatamente, e o atalho Buscar Saúde. Aí só falta colar.'],
];
const corrida = (c, i) => `<label class="traz"><input type="checkbox" name="c" value="${i}" ${c.marcar ? 'checked' : ''}><span><b>${R.num(c.km,2)} km em ${R.tempo(c.seg)}</b><small>${dataCurta(c.d)}, ${R.ritmo(c.seg/c.km)} por km${c.fc ? `, ${c.fc} bpm em média` : ''}${c.ja ? `. Troca o registro de ${R.num(c.ja.km,2)} km em ${R.tempo(c.ja.seg)}` : ''}</small></span></label>`;
const treino = (t, i) => `<div class="trazt"><label class="traz"><input type="checkbox" name="t" value="${i}" ${!t.novo || lido.origem === 'garmin' || ag(t.d).treino ? 'checked' : ''}><span><b>${nomeTreino(t.t)}${t.novo ? '' : ', batimentos'}</b><small>${dataCurta(t.d)}${t.novo ? `, ${Math.round((t.fim-t.ini)/6e4)} min, sem as séries` : ''}${t.fc ? `, ${t.fc} bpm em média` : ''}</small></span></label>${t.novo ? `<label class="campo">Qual foi?<select name="l${i}">${Object.keys(TREINOS).map(k => `<option value="${k}" ${k === t.t ? 'selected' : ''}>${nomeTreino(k)}, ${TREINOS[k].foco.toLowerCase()}</option>`).join('')}</select></label>` : ''}</div>`;
// Treinos de força que não entram, com o motivo, para a pessoa não achar que já estão no app.
const MOTIVO = { curto:'durou 10 minutos ou menos', dia:'já entra outro treino nesse dia', semana:'a semana já tem todos os treinos do plano' };
const ficaram = l => l.length > 3 ? `Não entraram ${l.length} treinos de força: curtos demais, no mesmo dia de outro ou em semana já completa. ` : l.length ? `Não entrou: ${l.map(x => `musculação de ${dataCurta(x.d)}, porque ${MOTIVO[x.por]}`).join('; ')}. ` : '';
// extra: aviso do que já entrou sem precisar de confirmação, como sono e coração.
function chegou(dados, origem, extra = '') {
  const r = cruzar(dados, M.S, letraPara); lido = { ...r, origem }; extra += ficaram(r.fora);
  if (!r.corridas.length && !r.treinos.length) return folha(`<h2>${extra ? 'Busca recebida' : 'Nada novo'}</h2><p>${extra}${r.fora.length ? (r.fora.length < dados.corridas.length + (dados.forca?.length || 0) ? 'O resto do que veio já está no app.' : '') : origem === 'garmin' ? (dados.corridas.length || dados.forca.length ? 'As corridas e os treinos que vieram já estão no app.' : 'Não veio nenhuma corrida de pelo menos 900 metros nem treino de força.') : dados.corridas.length ? 'O que veio já está no app.' : origem === 'texto' ? 'Li os dados, mas não achei corrida de pelo menos 1 km nem batimentos de um treino registrado aqui. Caminhada não conta.' : 'Não achei corridas nem treinos de força nesse arquivo.'}</p><button class="bt" data-a="fechar">Fechar</button>`);
  folha(`<h2>Trazer para o app</h2>${extra ? `<p>${extra}</p>` : ''}<form data-f="trazer" class="fo">${r.corridas.length ? `<fieldset><legend>Corridas</legend>${r.corridas.map(corrida).join('')}</fieldset>` : ''}${r.treinos.length ? `<fieldset><legend>Musculação</legend>${r.treinos.map(treino).join('')}</fieldset>` : ''}<button class="bt">Trazer o que está marcado</button></form>`);
}
// Bem mais do que o atalho gera: é outra coisa copiada por engano, e ler deixaria a tela lenta.
const GRANDE = 1e7, demais = t => t.length > GRANDE && !folha('<h2>Veio texto demais</h2><p>O que está copiado é muito maior do que o atalho gera, então não li. Rode o atalho e cole de novo.</p><button class="bt" data-a="fechar">Fechar</button>');
function receber(txt) {
  if (demais(txt)) return;
  const l = lerTexto(txt); if (!l.linhas) return folha(`<h2>Não é o texto do atalho</h2><p>${txt.trim() ? 'O que está copiado não tem as linhas que o atalho Buscar Saúde gera.' : 'A área de transferência está vazia.'} Rode o atalho e cole de novo.</p><button class="bt" data-a="fechar">Fechar</button>`);
  if (!l.corridas.length && !l.fc.length && l.ruins >= l.linhas*.5) return folha(`<h2>As linhas vieram incompletas</h2><p>Quase sempre é a data sem a hora. No atalho, toque em cada data, escolha ISO 8601 e ligue a opção de incluir a hora.</p><p>Primeira linha que chegou:</p><code class="amostra">${esc(txt.trim().split('\n')[0].slice(0, 140))}</code><button class="bt" data-a="fechar">Fechar</button>`);
  chegou(l, 'texto');
}
// Sono e coração entram direto, porque não trocam nada que a pessoa digitou. Corridas e treinos passam pela conferência.
function receberGarmin(txt) {
  if (demais(txt)) return;
  const g = lerGarmin(txt), S = M.S; if (!g.atividades && !g.sinais.length) {
    const [t, x] = !txt.trim() ? ['Nada para colar', 'A área de transferência está vazia. Rode o atalho Buscar Garmin e cole de novo.'] : g.erro === 'chave' ? ['A Garmin recusou a chave', 'Ela pode ter vencido ou estar incompleta. Crie outra no Garmin Connect e troque só no atalho.'] : g.erro === 'limite' ? ['A Garmin pediu uma pausa', 'Foram muitas buscas seguidas. Espere alguns minutos e tente de novo.']
      : g.blocos ? ['A Garmin respondeu sem dados', 'Não veio nenhuma atividade, sono nem coração. Confira as datas e os endereços no atalho e sincronize o relógio com o celular.'] : ['Não é a resposta da Garmin', 'O que está copiado não tem os dados que o atalho Buscar Garmin traz. Rode o atalho e cole de novo.'];
    return folha(`<h2>${t}</h2><p>${x}</p><button class="bt" data-a="fechar">Fechar</button>`);
  }
  S.sinais = juntarSinais(S.sinais, g.sinais); S.garmin = Date.now(); salvar();
  chegou(g, 'garmin', [g.sinais.length && `Entraram sono e coração de ${g.sinais.length} ${g.sinais.length > 1 ? 'dias' : 'dia'}. `, g.falhas && 'A busca veio incompleta: a Garmin recusou uma parte. Tente de novo mais tarde. '].filter(Boolean).join(''));
  // "Tudo em dia" só quando não sobrou nada para a pessoa confirmar.
  lido.falhas = g.falhas; ui.busca = g.falhas || lido.corridas.length || lido.treinos.length ? 0 : 2; A.desenhar();
}
function trazer(f) {
  const S = M.S, cs = f.getAll('c').map(i => lido.corridas[i]), ts = f.getAll('t').map(i => { const t = lido.treinos[i], l = f.get(`l${i}`); return t.novo && TREINOS[l] ? { ...t, t:l } : t; }); if (!cs.length && !ts.length) return A.erroFolha('Marque pelo menos um.');
  for (const c of cs) A.guardar(S.corridas, { d:c.d, km:c.km, seg:c.seg, ini:c.ini, ...(c.fc ? { fc:c.fc, fcmax:c.fcmax } : {}) });
  for (const t of ts) { if (t.novo) { S.treinos.push({ id:t.ini, d:t.d, t:t.t, ini:t.ini, fim:t.fim, log:[], saude:1, ...(t.fc ? { fc:t.fc, fcmax:t.fcmax } : {}) }); S.treinos.sort((a, b) => a.ini-b.ini); } else Object.assign(S.treinos.find(x => x.id === t.id), { fc:t.fc, fcmax:t.fcmax }); }
  if (lido.origem !== 'garmin') S.saude = hoje(); else if (!lido.falhas) ui.busca = 2; lido = null; salvar(); fechar(); A.desenhar(); const n = cs.length+ts.length;
  // Correu mais rápido que o tempo cadastrado? Oferece ritmos novos.
  const m = marcas(S.corridas, hoje()), ex = semTempos(C), p = { cinco:C.marca[5], dez:C.marca[10] }; let melhor = false; if (m.cinco && (!p.cinco || m.cinco < p.cinco-10)) { p.cinco = m.cinco; melhor = true; } if (m.dez && (!p.dez || m.dez < p.dez-20)) { p.dez = m.dez; melhor = true; }
  // O exemplo só serve de comparação: vai para a proposta apenas o tempo que veio de uma corrida.
  if (ex) { if (p.cinco !== m.cinco) delete p.cinco; if (p.dez !== m.dez) delete p.dez; }
  if (melhor && p.cinco && p.dez && p.dez < p.cinco*2) { if (m.dez === p.dez) delete p.cinco; else delete p.dez; }
  if (melhor && tentar([{ op:'marca', p }], `${n > 1 ? `${n} registros entraram` : 'Registro salvo'}. Você correu mais rápido que o tempo ${ex ? 'de exemplo, então dá para calcular os seus ritmos' : 'cadastrado, então dá para atualizar os ritmos'}.`)) return;
  avisar(n > 1 ? `${n} registros entraram.` : 'Registro salvo.');
}
let rodou = false;
export const colarDepois = () => { if (rodou && ['iphone','garmin'].includes(ui.aba)) { rodou = false; avisar(`Atalho pronto? Toque em ${ui.aba === 'garmin' ? 'Colar o que chegou' : 'Colar aqui'}.`); } };

// ---------- ações ----------
export const acoesAjuste = {
  iniciar:x => Object.assign(A, x),
  abrirajuste:p => { if (ui.aba !== 'ajustar') ui.volta = ui.aba; ui.parte = p; conversa = []; A.ir('ajustar'); },
  parte:p => { ui.parte = p; A.desenhar(); },
  sairajuste:() => A.ir(ui.volta || 'hoje'),
  aj:k => { const [n, ...r] = k.split('|'); ABRE[n]?.(r.join('|') || undefined); },
  aplicarajuste:() => {
    if (!previa) return; const S = M.S, { c, txt, apagar } = previa, entrada = ui.aba === 'perfil', novo = ui.aba === 'montar', plano = c.carga === C.carga; previa = null; conversa = []; if (c.perfil) S.visto = hoje();
    if (apagar) { S.hist = semPerfil(S.hist, TITULO.perfil); S.cfg = arrumar(c); aplicar(S.cfg); S.visto = hoje(); semCoracao(S); S.garmin = null; if (ilegivel) ilegivel.cru = null; try { localStorage.removeItem(ANTIGA); localStorage.removeItem(ESTRAGADA); } catch {} salvar(); fechar(); entrada ? A.ir(ui.antes || 'hoje') : A.desenhar(); return avisar('Dados apagados deste aparelho.'); }
    ajustar(c, txt); fechar(); if (novo) { ui.treino = null; ui.de = 'semana'; A.ir('treino'); } else entrada ? A.ir(ui.antes || 'comida') : A.desenhar(); avisar(M.S.sessao && plano ? 'Plano atualizado. O treino aberto continua como começou.' : 'Plano atualizado. Dá para desfazer em Ajustar.'); },
  sairperfil:() => A.ir(ui.antes || 'hoje'),
  sairmontar:() => A.ir(ui.antes || 'semana'),
  qpasso:v => passoQ(+v),
  adiar:() => { M.S.adiado = hoje(); salvar(); A.desenhar(); avisar('Volto a avisar daqui a 2 semanas, se ainda fizer sentido.'); },
  pularperfil:() => { M.S.visto = hoje(); salvar(); A.ir('hoje'); avisar('Para preencher depois: Evolução, Ajustar plano, Seus dados.'); },
  apagarperfil:() => tentar([{ op:'perfil', p:{ apagar:true } }]),
  repesar:kg => tentar([{ op:'perfil', p:{ kg:+kg } }], 'Calculado com a média das suas pesagens desta semana.'),
  desfazerajuste:() => { const h = M.S.hist.shift(); if (!h) return; const a = structuredClone(h.antes); a.ex = { ...C.ex, ...a.ex }; a.alim = { ...C.alim, ...a.alim }; a.inicio ||= C.inicio; M.S.cfg = arrumar(a); aplicar(M.S.cfg); salvar(); A.desenhar(); avisar(`Desfeito: ${h.txt}.`); },
  trocarplano:x => {
    const [t, e] = x.split(':'), k = onde(TREINOS, t, e); if (!k) return; const [, i] = k.split('-'), tri = TREINOS[t].tri[i].ex.filter(z => z !== e), l = opcoesTroca(EX, e, C, { tri, treino:TREINOS[t].tri.flatMap(z => z.ex) });
    folha(`<h2>Trocar ${EX[e].n.toLowerCase()}</h2><p>${l.length ? 'Em ordem, do mais parecido ao menos.' : 'Não há outro exercício desse músculo com suas restrições atuais.'}</p><div>${l.map((z, n) => `<button class="op" data-a="proporex" data-v="${t}:${e}:${z.e}"><b>${EX[z.e].n}</b><small>${n ? '' : 'Minha sugestão. '}${z.pq[0].toUpperCase()+z.pq.slice(1)}.</small></button>`).join('')}</div><button class="bt vaz" data-a="aj" data-v="exercicio_novo|${t}:${e}">Colocar um que não está aqui</button>`);
  },
  proporex:x => { const [treino, sai, entra] = x.split(':'); tentar([{ op:'trocar_exercicio', p:{ treino, sai, entra } }]); },
  faixa:e => { const E = EX[e]; form('repeticoes', E.n, C.carga ? 'Bateu o topo da faixa em todas as séries, a carga sobe.' : '', `<input type="hidden" name="exercicio" value="${e}"><div class="dupla">${campo(E.u === 's' ? 'De (segundos)' : 'De', 'de', E.r[0], NUM)}${campo('Até', 'ate', E.r[1], NUM)}</div>${C.carga && (E.u === 'kg' || E.u === 'hal') ? campo('Quanto a carga sobe (kg)', 'salto', R.num(E.p, 2), NUM) : ''}`); },
  alimento:x => {
    const [p, a] = x.split(':'), r = REFS_DIA.find(z => CARDAPIO[z].some(o => o.id === p)), o = CARDAPIO[r].find(z => z.id === p), pf = R.perfilDieta(C.plano, ag(ui.dia)), l = [];
    for (const [k, y] of Object.entries(ALIMENTOS)) { if (k === a || GRUPOA[k] !== GRUPOA[a] || o.i.includes(k) || C.fora.includes(k)) continue; try { const z = montar(propor(C, [{ op:'trocar_alimento', p:{ prato:p, sai:a, entra:k } }]).c).CARDAPIO[r].find(q => q.id === p); if (z && (SEMCONTA || !z.fraca)) l.push([k, y.n, z.q[pf][z.i.indexOf(k)]]); } catch (e) { if (!(e instanceof Recusa)) throw e; } }
    folha(`<h2>${ALIMENTOS[a].n}</h2><p>${l.length ? `Trocar em "${o.n}" por:` : 'Não achei troca do mesmo grupo para este prato.'}</p><div>${l.map(([k, n, g]) => `<button class="op" data-a="poralimento" data-v="${p}:${a}:${k}"><b>${n}</b><small>${SEMCONTA ? '' : ALIMENTOS[k].livre ? 'à vontade' : `${R.num(g)} g${R.medida(k, g) ? `, ${R.medida(k, g)}` : ''}`}</small></button>`).join('')}</div><button class="bt vaz" data-a="naocomo" data-v="${a}">Não como isso em nenhum prato</button>`);
  },
  poralimento:x => { const [prato, sai, entra] = x.split(':'); tentar([{ op:'trocar_alimento', p:{ prato, sai, entra } }]); },
  naocomo:a => tentar([{ op:'nao_como', p:{ alimentos:[...C.fora, a] } }]),
  tirasup:id => tentar([{ op:'suplemento', p:{ acao:'remover', id } }]),
  calibrar:n => tentar([{ op:'calorias', p:{ delta:+n } }], 'Calculado pela diferença entre a queda do seu peso e a esperada na dieta.'),
  apagarsinais:() => folha(`<h2>Apagar sono e coração?</h2><p>Saem deste aparelho o sono, o coração e os batimentos de cada corrida e treino. As corridas e os treinos ficam, e o gráfico Fôlego recomeça do zero.</p><p class="peq">Cópias de segurança já salvas não mudam.${estragada() ? ' Os registros antigos com defeito também não: apague em Evolução.' : ''} Se você buscar de novo na Garmin, os dados dos últimos dias voltam.</p><button class="bt" data-a="apagarsinaisja">Apagar</button><button class="bt vaz" data-a="fechar">Manter</button>`),
  // A cópia que o app guardou da versão antiga também tem batimentos.
  apagarsinaisja:() => { semCoracao(M.S); try { const v = localStorage.getItem(ANTIGA); if (v) localStorage.setItem(ANTIGA, JSON.stringify(semCoracao(JSON.parse(v)))); } catch {} salvar(); fechar(); A.desenhar(); avisar('Sono, coração e batimentos apagados.'); },
  tirachave:async () => { (await ia()).chave.por(''); fechar(); A.desenhar(); avisar('Chave apagada deste aparelho.'); },
  iphone:() => { if (ui.aba !== 'iphone') ui.volta = ui.aba; A.ir('iphone'); },
  // O link abre o app Atalhos; a tela só troca de botão depois, para o toque não se perder no iPhone.
  buscou:() => { rodou = true; setTimeout(() => { ui.busca = 1; A.desenhar(); }, 600); },
  denovo:() => { ui.busca = 0; A.desenhar(); },
  colargarmin:async () => { let t; try { t = await navigator.clipboard.readText(); } catch { return acoesAjuste.colarmaogarmin(); } receberGarmin(t); },
  colarmaogarmin:() => folha('<h2>Colar à mão</h2><p>Toque no campo, segure e escolha Colar.</p><form data-f="colargarmin" class="fo"><label class="campo">Resposta da Garmin<textarea name="t" rows="5" required></textarea></label><button class="bt">Ler</button></form>'),
  rodou:() => { rodou = true; },
  colar:async () => { let t; try { t = await navigator.clipboard.readText(); } catch { return acoesAjuste.colarmao(); } receber(t); },
  colarmao:() => folha('<h2>Colar à mão</h2><p>Toque no campo, segure e escolha Colar.</p><form data-f="colar" class="fo"><label class="campo">Texto do atalho<textarea name="t" rows="5" required></textarea></label><button class="bt">Ler</button></form>'),
  escolhersaude:() => $('#arqsaude').click(),
  lerSaude:async f => {
    folha('<h2>Lendo o arquivo</h2><p id="leu" role="status">Começando...</p><p class="peq">Arquivos grandes levam alguns minutos. Deixe esta tela aberta.</p>');
    try { const r = await lerArquivo(f, p => { const e = $('#leu'); if (e) e.textContent = `${Math.round(p*100)}% lido`; }); if ($('#folha').open) chegou(r, 'arquivo'); }
    catch { folha('<h2>Não consegui ler</h2><p>Escolha o arquivo exportar.zip que o app Saúde gera, sem mudar nada nele.</p><button class="bt" data-a="fechar">Fechar</button>'); }
  },
};
export function enviarAjuste(el) {
  const k = el.dataset.f, f = new FormData(el); if (!['op','pedido','chave','colar','colargarmin','trazer'].includes(k)) return false;
  if (k === 'pedido') { document.activeElement?.blur(); pedir(f.get('t') || ''); }
  if (k === 'op') tentar([{ op:el.dataset.op, p:LER[el.dataset.op](f) }]);
  if (k === 'colar') receber(f.get('t') || ''); if (k === 'colargarmin') receberGarmin(f.get('t') || ''); if (k === 'trazer') trazer(f);
  if (k === 'chave') ia().then(m => { const c = String(f.get('chave') || '').trim(); if (c && !/^sk-ant-[\w-]{20,}$/.test(c)) return A.erroFolha('Isso não parece uma chave da Anthropic. Ela começa com sk-ant-.'); if (!c && !temChave()) return A.erroFolha('Cole a chave para ligar.'); if (c) m.chave.por(c); m.modelo.por(f.get('modelo')); fechar(); A.desenhar(); avisar('Assistente ligado.'); });
  return true;
}
