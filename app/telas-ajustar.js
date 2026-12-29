// Telas de ajuste: pedido em texto livre, formulários, prévia com antes e depois, histórico. E a entrada de dados da Garmin.
import { C, EX, TREINOS, ALIMENTOS, CARDAPIO, GRUPOA, SUPLEMENTOS, REFS_DIA, SEMCONTA, MUSCULOS, FOCOS, EQUIP, PARTE_CORPO, GRUPOS, DIAS, CORRIDAS, semTempos, arrumar, montar, aplicar, opcoesTroca, faixaTxt, nomeTreino, juntar } from './plano.js';
import * as R from './regras.js';
import { propor, onde, hora, relogio, comparar, perfilTexto, Recusa, LETRAS } from './ajustes.js';
import { lerPedido } from './semana.js';
import { lerGarmin, juntarSinais, cruzar, marcas, buscar, chaveCerta, separar, semLimpos, tirar, ateAgora, HORA } from './garmin.js';
import { faixaProt } from './perfil.js';
import { semCoracao, semPerfil } from './copia.js';
import { M, ui, tendencia, $, esc, salvar, hoje, dataCurta, ag, letraPara, avisar, folha, fechar, ajustar, voltar, segmentos, quandoGarmin, liga, ligada, porLiga, duvidas, certo, corpo, estragada, ilegivel, formPedido, CURTO, REF, ABAS, ANTIGA, ESTRAGADA } from './telas.js';

const A = {}; // desenhar, ir, erroFolha, guardar e quandoLivre chegam de app.js
let previa = null, lido = null, escolhas = [];
const DOW = [1,2,3,4,5,6,0];
const min = s => s ? relogio(s) : 'sem registro', sinal = n => `${n > 0 ? '+' : '−'}${R.num(Math.abs(n),0)} kcal`;

// ---------- tela ajustar ----------
const TELA = { ...Object.fromEntries(Object.entries(ABAS).map(([k, x]) => [k, x[0]])), treino:'Musculação', corrida:'Corrida', garmin:'Garmin' };
const diasDe = l => l.filter(k => C.dias[k] !== null).sort((a, b) => (C.dias[a]+6)%7 - (C.dias[b]+6)%7).map(k => `${k.length && LETRAS.includes(k) ? k+' ' : ''}${CURTO[C.dias[k]]}`).join(', ');
const trocados = () => Object.keys(C.slots).filter(k => TREINOS[k[0]]).length;
const diasCorrida = () => `${diasDe(['l','q','g'])}${C.dias.x === null ? '' : `, coringa ${CURTO[C.dias.x]}`}`;
// O que mais se usa fica à vista; o resto, em "Mais opções". Quase tudo também sai pelo campo de pedido.
const LINHAS = () => [
  ['semana', 'Dias da semana', `Musculação: ${diasDe(LETRAS) || 'nenhum'}. Corrida: ${diasCorrida()}`],
  ['exercicios', 'Exercícios', trocados() ? `${trocados()} ${trocados() > 1 ? 'trocados' : 'trocado'} por você` : 'Trocar, incluir um seu, mudar repetições'],
  ['poupar', 'Dor ou lesão', C.poupar.length ? `Poupando ${C.poupar.map(k => PARTE_CORPO[k].toLowerCase()).join(', ')}` : 'Nada para poupar'],
  ['marca', 'Seus tempos de corrida', semTempos(C) ? 'De exemplo. Toque para colocar os seus' : `5 km: ${min(C.marca[5])}. 10 km: ${min(C.marca[10])}`],
  ['perfil', 'Seus dados', C.perfil ? perfilTexto(C.perfil) : 'Preencha para calcular a sua dieta'],
  ['fora', 'O que você não come', C.fora.length ? C.fora.map(a => ALIMENTOS[a].n).join(', ') : 'Come de tudo'],
  ['horarios', 'Horários', `Treino ${hora(C.horas.treino)}, corrida ${hora(C.horas.corrida)}, café ${hora(C.horas.cafe)}`]];
const MAIS = () => [
  ['tempo', 'Tempo por treino', C.tempo ? `Até ${C.tempo} minutos` : 'Cerca de 45 minutos'],
  ['equipamento', 'Equipamento', EQUIP[C.equip]],
  ['foco', 'Músculo em foco', C.foco ? FOCOS[C.foco][0] : 'Equilibrado'],
  ['descanso', 'Descanso', 'Segundos em cada bloco'],
  ['carga', 'Anotar o peso dos exercícios', C.carga ? 'Ligado' : 'Desligado: o treino pede só as repetições'],
  ['volume', 'Volume de corrida', C.volume === 100 ? 'Como no plano' : `${C.volume}% do plano`],
  ['inicio', 'Começo do bloco', `${dataCurta(C.inicio)} de ${C.inicio.slice(0,4)}, 6 semanas`],
  ['refeicoes', 'Refeições por dia', `${C.refs}`],
  ...(SEMCONTA ? [] : [['calorias', 'Calorias', C.kcal ? `${sinal(C.kcal)} por dia` : 'Como na dieta'], ['proteina', 'Proteína', `${C.prot || R.meta(C.plano === 'ideal' ? 'treino' : C.plano).p} g por dia`], ['suplementos', 'Suplementos', SUPLEMENTOS.map(s => s.n).join(', ') || 'Nenhum']]),
  ['prato', 'Criar um prato', SEMCONTA ? 'Você escolhe os alimentos' : 'Você escolhe os alimentos, eu calculo as gramas'],
  ['alimento_novo', 'Cadastrar alimento', 'Com os números do rótulo'],
  ['original', 'Voltar ao plano original', 'Seus treinos registrados ficam']];
const linhasAj = l => `<div class="ls">${l.map(([k, n, v]) => `<button class="ln" data-a="aj" data-v="${k}"><span><b>${n}</b><small class="corta">${esc(v)}</small></span>${SETA}</button>`).join('')}</div>`;
export function telaAjustar() {
  const S = M.S;
  return `${voltar('sairajuste', TELA[ui.volta] || 'Voltar')}<div class="m bl"><h1>Ajustar</h1>${formPedido()}</div>
  <div class="m">${linhasAj(LINHAS())}</div>
  <div class="m bl"><details><summary>Mais opções</summary>${linhasAj(MAIS())}<button class="lk" data-a="estudos">Estudos do plano</button></details></div>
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
const ABRE = {
  perfil:() => { if (ui.aba !== 'perfil') ui.antes = ui.aba; fechar(); A.ir('perfil'); },
  exercicios:() => folha(`<h2>Exercícios</h2><p>Toque no que quer trocar. Ele muda no plano, em toda semana.</p>${Object.keys(TREINOS).filter(t => C.dias[t] !== null).map(t => `<div><h3>${nomeTreino(t)}</h3>${TREINOS[t].tri.map(x => x.ex.map(e => `<button class="op" data-a="trocarplano" data-v="${t}:${e}"><b>${EX[e].n}</b><small>${MUSCULOS[EX[e].m]}, ${faixaTxt(EX[e])}${EX[e].u === 's' ? ' s' : ' repetições'}</small></button>`).join('')).join('')}</div>`).join('')}<button class="bt vaz" data-a="aj" data-v="exercicio_novo">Cadastrar um exercício</button>`),
  exercicio_novo:(v = '') => form('novo_exercicio', 'Novo exercício', v ? `Entra no lugar de ${EX[v.split(':')[1]].n.toLowerCase()}.` : 'Depois ele aparece nas trocas do mesmo músculo.', `${v ? `<input type="hidden" name="treino" value="${v.split(':')[0]}"><input type="hidden" name="sai" value="${v.split(':')[1]}">` : ''}${campo('Nome', 'nome', '', 'maxlength="44" required')}${sel('Músculo principal', 'musculo', Object.entries(MUSCULOS), v ? EX[v.split(':')[1]].m : 'peito')}${sel('Equipamento', 'equipamento', [['maq','Máquina'],['polia','Polia'],['hal','Halteres'],['barra','Barra'],['corpo','Peso do corpo']], 'maq')}<div class="dupla">${campo('De (repetições)', 'de', 8, NUM)}${campo('Até', 'ate', 12, NUM)}</div><fieldset><legend>Costuma incomodar alguma articulação?</legend>${opcoes('forca', Object.entries(PARTE_CORPO), [])}</fieldset>`),
  carga:() => form('anotar_carga', 'Anotar o peso dos exercícios', 'Ligado, cada série pede também o peso; o app diz quando subir e mostra a sua força em Evolução. O que você já anotou continua guardado nos dois casos.', opcoes('anotar', [['0','Não anotar'],['1','Anotar']], [C.carga ? '1' : '0'], 'radio')),
  tempo:() => form('tempo', 'Tempo por treino', 'Com menos tempo, corto descanso e depois séries do fim. Com mais, somo séries nos primeiros blocos.', opcoes('minutos', comAtual([['0','Padrão, 45'],['25','25'],['30','30'],['35','35'],['40','40'],['50','50'],['60','60']], C.tempo || 0, C.tempo), [String(C.tempo || 0)], 'radio')),
  poupar:() => form('poupar', 'Dor ou lesão', 'Marque o que incomoda. Troco todo exercício que força essa parte. Dor forte, inchaço ou que piora a cada treino: pare e procure um médico ou fisioterapeuta.', opcoes('partes', Object.entries(PARTE_CORPO), C.poupar)),
  foco:() => form('foco', 'Músculo em foco', 'Em cada treino, troco um exercício pequeno por séries do músculo escolhido, sem alongar o tempo. A D e a E, se você usa, continuam sem perna.', opcoes('grupo', [['nenhum','Equilibrado'], ...Object.entries(FOCOS).map(([k, x]) => [k, x[0]])], [C.foco || 'nenhum'], 'radio')),
  equipamento:() => form('equipamento', 'Equipamento', 'Bom para viagem ou academia fechada. Para voltar, é só escolher de novo.', opcoes('modo', Object.entries(EQUIP), [C.equip], 'radio')),
  descanso:() => form('descanso', 'Descanso', 'Vale para o fim de cada bloco. Mais descanso no exercício mais pesado ajuda a manter a carga.', `${sel('Bloco', 'alvo', Object.keys(TREINOS).flatMap(t => TREINOS[t].tri.map((x, i) => [`${t}-${i+1}`, `${t}: ${x.ex.map(e => EX[e].n.toLowerCase()).join(' e ')}, ${x.desc} s`])), 'A-1')}${campo('Segundos', 'segundos', TREINOS.A.tri[0].desc, NUM)}`),
  inicio:() => form('inicio', 'Começo do bloco', `São 6 semanas, sempre a partir de uma segunda. Use para adiar ou, depois do teste de 5 km, para fazer o bloco de novo.`, campo('Segunda-feira', 'data', C.inicio >= R.segunda(hoje()) ? C.inicio : R.somaDias(R.segunda(hoje()), 7), 'type="date" required')),
  marca:() => { const [a, b] = [5, 10].map(k => mmss(semTempos(C) ? null : C.marca[k])); form('marca', 'Seus tempos', 'Recalculo todos os ritmos. Pode deixar um dos dois em branco.', `<fieldset><legend>5 km</legend><div class="dupla">${campo('Minutos', 'm5', a[0], NUM)}${campo('Segundos', 's5', a[1], NUM)}</div></fieldset><fieldset><legend>10 km</legend><div class="dupla">${campo('Minutos', 'm10', b[0], NUM)}${campo('Segundos', 's10', b[1], NUM)}</div></fieldset>`); },
  volume:() => form('volume_corrida', 'Volume de corrida', 'Muda a corrida leve, a coringa e a longa. A corrida forte e o teste ficam iguais.', opcoes('porcento', comAtual([['70','70%'],['80','80%'],['90','90%'],['100','Plano'],['110','110%'],['120','120%']], C.volume, `${C.volume}%`), [String(C.volume)], 'radio')),
  semana:() => form('semana', 'Dias da semana', 'Marque quando você pode. Eu distribuo os treinos para a perna pesada não cair antes da corrida forte nem da longa.' + ' Com 4 ou 5 dias entram treinos de 30 minutos, só de superiores: a perna não ganha carga.', `<fieldset><legend>Musculação, de 2 a 5 dias</legend>${opcoes('forca', DOW.map(d => [String(d), CURTO[d]]), Object.keys(TREINOS).filter(t => C.dias[t] !== null).map(t => String(C.dias[t])))}</fieldset><fieldset><legend>Corrida, de 1 a 3 dias</legend>${opcoes('corrida', DOW.map(d => [String(d), CURTO[d]]), ['l','q','g'].filter(k => C.dias[k] !== null).map(k => String(C.dias[k])))}</fieldset><fieldset><legend>Corrida coringa, leve e opcional</legend>${opcoes('coringa', [['1','Quero'],['0','Sem coringa']], [C.dias.x === null ? '0' : '1'], 'radio')}</fieldset><button type="button" class="lk" data-a="aj" data-v="mover">Prefiro mover um só</button>`),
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
};
// Lê o formulário e devolve os parâmetros da operação.
const LER = {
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
const TITULO = { dias:'Semana', distancia:'Distância das corridas', trocar_exercicio:'Troca de exercício', poupar:'Dor ou lesão', equipamento:'Equipamento', anotar_carga:'Anotar o peso', tempo:'Tempo por treino', foco:'Músculo em foco', repeticoes:'Repetições', descanso:'Descanso', novo_exercicio:'Novo exercício', semana:'Dias da semana', mover:'Dia movido', inicio:'Começo do bloco', marca:'Seus tempos', volume_corrida:'Volume de corrida', perfil:'Seus dados', dieta:'Dieta', calorias:'Calorias', proteina:'Proteína', refeicoes:'Refeições', horarios:'Horários', nao_como:'O que você não come', trocar_alimento:'Troca de alimento', novo_alimento:'Novo alimento', novo_prato:'Prato novo', suplemento:'Suplementos', original:'Volta ao original' };
const resumo = (ops, m) => { const u = ops.some(o => o.op === 'perfil') ? null : m.length === 1 || ops[0]?.op === 'trocar_exercicio' ? m[0] : null, t = [...new Set(ops.map(o => TITULO[o.op]))].join(', '); return u && u.de !== 'não existia' ? `${t}: ${u.de} por ${u.para}` : t; };
const linhas = m => m.map(x => `<li><small>${esc(x.onde)}</small><span><s>${esc(x.de)}</s><b>${esc(x.para)}</b></span></li>`).join('');
// Dor, alergia e os dias da semana vêm primeiro: o resto pode ficar em "Ver mais".
const ordem = x => /^(?:Partes a poupar|O que você não come)$/.test(x.onde) ? 0 : DIAS.some(d => x.onde === d || x.onde.startsWith(d+', ')) ? 1 : 2;
// pedido: { texto, alcance, seg, troca, varias, antes } quando veio de uma frase sobre a semana.
function mostrar(ops, r, fala = '', pedido = null) {
  if (!r.mudou.length && !fala && ops.some(o => o.op === 'poupar' && o.p.partes?.length)) return folha('<h2>Já está marcado</h2><p>O plano já evita os exercícios que forçam essa parte. Se a dor continua, piora ou incha, pare e procure um médico ou fisioterapeuta.</p><button class="bt" data-a="fechar">Fechar</button>');
  if (!r.mudou.length) return folha(`<h2>Nada para mudar</h2><p>${fala ? esc(fala) : 'Seu plano já está assim.'}</p><button class="bt" data-a="fechar">Fechar</button>`);
  const apagar = ops.some(o => o.op === 'perfil' && o.p.apagar), m = pedido ? [...r.mudou].sort((a, b) => ordem(a) - ordem(b)) : r.mudou, n = 10, corre = pedido && m.some(x => /corrida/i.test(x.onde+x.de+x.para)); previa = { c:r.c, txt:resumo(ops, r.mudou), apagar, pedido };
  const so = pedido?.seg && pedido.seg !== R.segunda(hoje()) ? `Só na semana de ${dataCurta(pedido.seg)}` : 'Só nesta semana';
  folha(`<h2>Como fica</h2>${fala ? `<p>${esc(fala)}</p>` : ''}${!pedido ? '' : pedido.troca ? segmentos('Vale para', [['semana', so, pedido.alcance === 'semana'], ['sempre', 'Toda semana', pedido.alcance === 'sempre']], 'alcance') : `<p><strong>${pedido.varias === 'misto' ? 'Com data, vale só naquele dia. Sem data, vale para toda semana' : pedido.varias ? 'Vale só nas datas abaixo' : pedido.alcance === 'semana' ? so : 'Vale para toda semana'}.</strong></p>`}<ul class="muda">${linhas(m.slice(0, n))}</ul>${m.length > n ? `<details><summary>Ver mais ${m.length-n}</summary><ul class="muda">${linhas(m.slice(n))}</ul></details>` : ''}${apagar ? `<div class="cuidado"><h3>Não dá para desfazer</h3><p>Peso, altura, idade e sexo saem deste aparelho e do histórico de mudanças, junto com o sono, o coração e os batimentos trazidos do relógio${liga() ? ', e a chave da Garmin' : ''}. Treinos, corridas e pesagens ficam. Cópias de segurança já salvas não mudam.</p></div>` : ''}${r.avisos.length ? `<div class="cuidado"><h3>Antes de aplicar</h3>${r.avisos.slice(0, 6).map(a => `<p>${esc(a)}</p>`).join('')}</div>` : ''}<button class="bt" data-a="aplicarajuste">${apagar ? 'Apagar' : 'Aplicar'}</button><button class="bt vaz" data-a="fechar">Deixar como está</button>${corre ? '<p class="peq">Muda aqui no app. No calendário da Garmin, a corrida antiga continua até ser atualizada lá.</p>' : ''}`);
}
const formAberto = () => $('#folha').open ? $('#folha form') : ui.aba === 'perfil' && $('#tela form');
// Roda as operações e mostra a prévia; recusa vira mensagem dentro da folha ou aviso.
function tentar(ops, fala, pedido) {
  $('#tela .erro')?.remove();
  try { mostrar(ops, propor(C, ops, hoje()), fala, pedido); return true; }
  catch (e) { if (!(e instanceof Recusa)) throw e; if (formAberto() && !pedido) A.erroFolha(e.message); else dizer('Não dá desse jeito', [fala, e.message].filter(Boolean).join(' ')); return false; }
}
const dizer = (titulo, texto) => folha(`<h2>${titulo}</h2><p>${esc(texto)}</p><button class="bt" data-a="fechar">Entendi</button><button class="lk" data-a="pedir">Pedir outra coisa</button>`);
const EXEMPLOS = ['mais um treino', 'tirar a corrida de sexta', 'não vou treinar amanhã', 'passar o treino de hoje para amanhã', 'essa semana só posso treinar terça e quinta', 'longo de 10 km', 'estou com dor no joelho', 'não gosto de atum'];
const frases = (...l) => l.filter(Boolean).join(' ');
const perguntar = (l, txt, fala) => { escolhas = l.opcoes.map(o => ({ ...o, texto:txt, fala })); return folha(`<h2>${esc(l.pergunta)}</h2>${frases(fala, l.nota) ? `<p>${esc(frases(fala, l.nota))}</p>` : ''}<div>${l.opcoes.map((o, i) => `<button class="op" data-a="escolha" data-v="${i}"><b>${esc(o.r)}</b></button>`).join('')}</div>`); };
// O que lerPedido entendeu vira tela. alcance: a pessoa trocou, na prévia, entre "só nesta semana" e "toda semana".
// antes: recado da pergunta anterior, que continua valendo depois da escolha.
function pedir(txt, alcance, antes = '') {
  if (!txt.trim()) return; const r = lerPedido(txt, C, hoje(), alcance) || {}, fala = frases(antes, r.fala), recado = fala ? `<p>${esc(fala)}</p>` : '';
  if (r.urgente) return folha('<h2>Pare o treino agora</h2><p>Dor no peito, falta de ar fora do normal, tontura ou desmaio podem ser algo sério. Se for forte ou não passar em poucos minutos, ligue 192 (SAMU) ou vá a um pronto-socorro.</p><p>Se já passou, fale com um médico antes de voltar a treinar.</p><a class="bt" href="tel:192">Ligar 192</a><button class="bt vaz" data-a="fechar">Fechar</button>');
  if (r.ops) return tentar(r.ops, fala, r.pedido && { ...r.pedido, antes });
  if (r.pergunta) return perguntar(r, txt, fala);
  if (r.resposta) return dizer(r.recusa ? 'Não dá desse jeito' : 'Sua semana', frases(fala, r.resposta));
  if ((r.abre || r.desfazer) && fala) return dizer('Antes de mudar', frases(fala, 'Depois, peça o resto em outra frase.'));
  if (r.abre === 'semana') { ui.prox = r.prox; fechar(); return A.ir('semana'); }
  if (r.abre) return ABRE[r.abre]();
  if (r.desfazer) { const h = M.S.hist[0]; return h ? folha(`<h2>Desfazer a última mudança?</h2><p>${esc(h.txt)}, de ${dataCurta(h.d)}.</p><button class="bt" data-a="desfazerpedido">Desfazer</button><button class="bt vaz" data-a="fechar">Deixar como está</button>`) : dizer('Nada para desfazer', 'O plano está como veio.'); }
  if (r.refeicao) { ui.dia = hoje(); A.ir('comida'); return A.opcoes(r.refeicao); }
  if (r.alergia) return folha(`<h2>Não reconheci esse alimento</h2>${recado}<p>Nada mudou no cardápio. Confira os pratos em Comida e marque o que você não pode comer.</p><button class="bt" data-a="aj" data-v="fora">Marcar o que não como</button><button class="bt vaz" data-a="fechar">Fechar</button>`);
  if (r.dor) return folha(`<h2>Sobre essa dor</h2><p>Eu só sei adaptar o treino para joelho, ombro, lombar e punho. Em outra parte, pare o exercício ou a corrida que causa a dor. Se for forte, inchar ou durar mais de uma semana, procure um médico ou fisioterapeuta.</p><p><strong>Se a dor for no peito, pare e ligue 192.</strong></p>${recado}<button class="bt" data-a="aj" data-v="poupar">Abrir Dor ou lesão</button><button class="bt vaz" data-a="fechar">Fechar</button>`);
  return folha(`<h2>Não entendi esse pedido</h2>${recado}<p>Tente uma coisa de cada vez, como nestes exemplos. Toque em um para usar.</p><div>${EXEMPLOS.map(x => `<button class="op" data-a="exemplo" data-v="${x}"><b>${x}</b></button>`).join('')}</div><button class="bt vaz" data-a="fechar">Fechar</button>`);
}

// ---------- Garmin ----------
// Com a chave ligada, a ponte busca sozinha ao abrir o app. Sem ela, ou quando a busca falha, vale o atalho do iPhone: ele busca e copia, e a pessoa cola.
let buscando = null, falhou = '', tentou = 0; // falhou: motivo da última busca que não deu certo
const CRIAR = '<a href="https://connect.garmin.com/app/settings/personalApiToken" target="_blank" rel="noopener">connect.garmin.com</a>';
// nova: a que estava aqui não serve mais, então a do atalho também não.
const formChave = (bot, nova) => `<form data-f="ligar" class="fo"><label class="campo">Chave da Garmin<input name="chave" class="oculta" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" required></label><button class="bt">${bot}</button></form><p class="peq">${nova ? `Crie a chave nova em ${CRIAR}. Ela aparece uma vez só: copie antes de fechar a página.` : `Ela está no atalho Buscar Garmin, na primeira caixa de texto. Se não achar, crie outra em ${CRIAR}.`}</p><p class="peq">A chave fica só neste aparelho, fora da cópia de segurança. Na busca, passa pela ponte do app na Vercel, que repassa à Garmin e não guarda nada.</p>`;
export function telaGarmin() {
  const S = M.S, g = quandoGarmin(), l = liga(), on = ligada(), d = duvidas().n, z = corpo(), comFc = S.corridas.filter(c => c.fc).length, forca = S.treinos.filter(t => t.fc).length, sinal = S.sinais.at(-1);
  const fontes = [['Corridas', 'Distância, tempo, ritmo e batimentos', comFc ? `${comFc}` : 'nada ainda'], ['Musculação', 'Dia, tempo e batimentos', forca ? `${forca}` : 'nada ainda'], ...(sinal ? [['Sono e coração', 'Sono, repouso e variação, para ajustar o dia', z ? 'hoje' : dataCurta(sinal.d)]] : [])];
  return `${voltar()}<div class="m bl"><h1>Garmin Connect</h1>${on ? `<p>${g ? `Última busca ${/h/.test(g) ? `hoje, às ${g}` : `em ${g}`}. ` : ''}As corridas e a musculação do relógio entram sozinhas quando você abre o app.</p>
  ${d ? `<button class="bt" data-a="conferirgarmin">Conferir ${d} ${d > 1 ? 'registros' : 'registro'}</button>` : ''}<button class="bt ${d ? 'vaz' : ''}" data-a="buscargarmin" ${buscando ? 'disabled' : ''}>${buscando ? 'Buscando…' : 'Buscar agora'}</button>${falhou && !buscando ? `<p class="peq"><strong>A última tentativa não deu certo.</strong> ${FALHA[falhou][1]}</p>` : ''}<button class="lk" data-a="trocarchave">Trocar a chave</button>`
    : `${l ? '<div class="nota"><strong>A Garmin recusou a sua chave.</strong> Ela pode ter vencido. Crie outra e cole aqui.</div>' : '<p>Cole a sua chave da Garmin uma vez só. Depois, as corridas e a musculação do relógio entram sozinhas quando você abre o app.</p>'}${formChave('Ligar', l)}`}</div>
  ${on && !falhou && !ui.atalho ? '' : `<div class="m bl"><details ${ui.atalho ? 'open' : ''}><summary>Buscar pelo atalho do iPhone</summary><p>O app Atalhos busca e copia; você volta e cola.</p><div class="bl"><a class="bt vaz" href="shortcuts://run-shortcut?name=Buscar%20Garmin" data-a="buscou">Rodar o atalho</a><button class="bt vaz" data-a="colargarmin">Colar o que chegou</button><button class="lk" data-a="colarmaogarmin">Colar à mão</button></div></details></div>`}
  <section class="m bl"><h2>O que vem da Garmin</h2><div class="ls">${fontes.map(([n, s, q]) => `<div class="ln"><span><b>${n}</b><small>${s}</small></span><small>${q}</small></div>`).join('')}</div>${sinal || comFc || forca ? '<button class="lk" data-a="apagarsinais">Apagar sono e coração</button>' : ''}</section>
  <section class="m bl"><h2>Os treinos no relógio</h2><p>As corridas até 13 de fevereiro de 2027 estão no calendário do Garmin Connect, iguais às do plano. Na hora, é só escolher a do dia no relógio. Se você mudar dias ou distâncias aqui, lá ainda não muda sozinho. A musculação fica só aqui no app.</p></section>
  <section class="m bl"><h2>O que você continua marcando</h2><p>${C.carga ? 'Carga e repetições' : 'Repetições'} da musculação, refeições e cintura.</p></section>
  <section class="m bl"><h2>Sem a Garmin</h2><p>Dá para registrar a corrida à mão, na tela Corrida.</p></section>`;
}
const corrida = (c, i) => `<label class="traz"><input type="checkbox" name="c" value="${i}" ${c.marcar ? 'checked' : ''}><span><b>${R.num(c.km,2)} km em ${R.tempo(c.seg)}</b><small>${dataCurta(c.d)}, ${R.ritmo(c.seg/c.km)} por km${c.fc ? `, ${c.fc} bpm em média` : ''}${c.ja ? `. Troca o registro de ${R.num(c.ja.km,2)} km em ${R.tempo(c.ja.seg)}` : ''}</small></span></label>`;
const treino = (t, i) => `<div class="trazt"><label class="traz"><input type="checkbox" name="t" value="${i}" ${t.tirada || t.pede ? '' : 'checked'}><span><b>${nomeTreino(t.t)}${t.novo ? '' : ', batimentos'}</b><small>${dataCurta(t.d)}${t.novo ? `, ${Math.round((t.fim-t.ini)/6e4)} min, sem as séries` : ''}${t.fc ? `, ${t.fc} bpm em média` : ''}</small></span></label>${t.novo ? `<label class="campo">Qual foi?<select name="l${i}">${Object.keys(TREINOS).map(k => `<option value="${k}" ${k === t.t ? 'selected' : ''}>${nomeTreino(k)}, ${TREINOS[k].foco.toLowerCase()}</option>`).join('')}</select></label>` : ''}</div>`;
// Treinos de força que não entram, com o motivo, para a pessoa não achar que já estão no app.
const MOTIVO = { curto:'durou 10 minutos ou menos', dia:'já entra outro treino nesse dia', semana:'a semana já tem todos os treinos do plano', aberto:'o treino desse dia ainda está aberto no app' };
const ficaram = l => l.length > 3 ? `Não entraram ${l.length} treinos de força: curtos demais, no mesmo dia de outro ou em semana já completa. ` : l.length ? `Não entrou: ${l.map(x => `musculação de ${dataCurta(x.d)}, porque ${MOTIVO[x.por]}`).join('; ')}. ` : '';
// O que a pessoa escolhe trazer. O que ela deixa desmarcado, a busca automática não traz.
const escolher = (r, titulo, topo, fim = '') => { lido = { corridas:r.corridas, treinos:r.treinos }; folha(`<h2>${titulo}</h2>${topo ? `<p>${topo}</p>` : ''}<form data-f="trazer" class="fo">${r.corridas.length ? `<fieldset><legend>Corridas</legend>${r.corridas.map(corrida).join('')}</fieldset>` : ''}${r.treinos.length ? `<fieldset><legend>Musculação</legend>${r.treinos.map(treino).join('')}</fieldset>` : ''}<button class="bt">Trazer o que está marcado</button>${fim}</form>`); };
const nada = (titulo, texto) => folha(`<h2>${titulo}</h2><p>${texto}</p><button class="bt" data-a="fechar">Fechar</button>`);
// extra: aviso do que já entrou sem precisar de confirmação, como sono e coração.
function chegou(dados, extra = '') {
  const r = cruzar(dados, M.S, letraPara), veio = dados.corridas.length + dados.forca.length; extra += ficaram(r.fora);
  if (r.corridas.length || r.treinos.length) return escolher(r, 'Trazer para o app', extra);
  nada(extra ? 'Busca recebida' : 'Nada novo', `${extra}${r.fora.length ? (r.fora.length < veio ? 'O resto do que veio já está no app.' : '') : veio ? 'As corridas e os treinos que vieram já estão no app.' : 'Não veio nenhuma corrida de pelo menos 900 metros nem treino de força.'}`);
}
// Bem mais do que o atalho gera: é outra coisa copiada por engano, e ler deixaria a tela lenta.
const GRANDE = 1e7, demais = t => t.length > GRANDE && !nada('Veio texto demais', 'O que está copiado é muito maior do que o atalho gera, então não li. Rode o atalho e cole de novo.');
// Sono e coração entram direto, porque não trocam nada que a pessoa digitou. Corridas e treinos passam pela conferência.
function receberGarmin(txt) {
  if (demais(txt)) return;
  const S = M.S, g = semLimpos(lerGarmin(txt), S.limpo); if (!g.atividades && !g.sinais.length) return nada(...(!txt.trim() ? ['Nada para colar', 'A área de transferência está vazia. Rode o atalho Buscar Garmin e cole de novo.'] : g.erro === 'chave' ? ['A Garmin recusou a chave', 'Ela pode ter vencido ou estar incompleta. Crie outra no Garmin Connect e troque no atalho.'] : g.erro === 'limite' ? ['A Garmin pediu uma pausa', 'Foram muitas buscas seguidas. Espere alguns minutos e tente de novo.']
    : g.blocos ? ['A Garmin respondeu sem dados', 'Não veio nenhuma atividade, sono nem coração. Confira as datas e os endereços no atalho e sincronize o relógio com o celular.'] : ['Não é a resposta da Garmin', 'O que está copiado não tem os dados que o atalho Buscar Garmin traz. Rode o atalho e cole de novo.']));
  S.sinais = juntarSinais(S.sinais, g.sinais); S.garmin = Date.now(); salvar(); A.desenhar();
  chegou(g, [g.sinais.length && `Entraram sono e coração de ${g.sinais.length} ${g.sinais.length > 1 ? 'dias' : 'dia'}. `, g.falhas && 'A busca veio incompleta: a Garmin recusou uma parte. Tente de novo mais tarde. '].filter(Boolean).join(''));
}
// Grava corridas e treinos que vieram do relógio.
function gravar(cs, ts) {
  const S = M.S; for (const c of cs) A.guardar(S.corridas, { d:c.d, km:c.km, seg:c.seg, ini:c.ini, ...(c.fc ? { fc:c.fc, fcmax:c.fcmax } : {}) });
  for (const t of ts) { const ja = S.treinos.find(x => x.id === (t.novo ? t.ini : t.id)); if (ja) Object.assign(ja, t.novo ? { t:t.t } : { fc:t.fc, fcmax:t.fcmax }); else if (t.novo) { S.treinos.push({ id:t.ini, d:t.d, t:t.t, ini:t.ini, fim:t.fim, log:[], saude:1, ...(t.fc ? { fc:t.fc, fcmax:t.fcmax } : {}) }); S.treinos.sort((a, b) => a.ini-b.ini); } }
}
// A pessoa não quis: vale para o dia todo, e não só para esta atividade. Senão, outra menor do mesmo dia apareceria no lugar.
const recusar = (tipo, x) => tirar(M.S, tipo, ateAgora(x.d));
// Uma das corridas que acabaram de entrar foi mais rápida que o tempo cadastrado? Oferece ritmos novos. As de antes já tiveram a vez delas.
function melhorou(cs, fala) {
  const m = marcas(cs, hoje()), ex = semTempos(C), p = { cinco:C.marca[5], dez:C.marca[10] }; let melhor = false; if (m.cinco && (!p.cinco || m.cinco < p.cinco-10)) { p.cinco = m.cinco; melhor = true; } if (m.dez && (!p.dez || m.dez < p.dez-20)) { p.dez = m.dez; melhor = true; }
  // O exemplo só serve de comparação: vai para a proposta apenas o tempo que veio de uma corrida.
  if (ex) { if (p.cinco !== m.cinco) delete p.cinco; if (p.dez !== m.dez) delete p.dez; }
  if (melhor && p.cinco && p.dez && p.dez < p.cinco*2) { if (m.dez === p.dez) delete p.cinco; else delete p.dez; }
  // Tempo impossível, como o de um GPS que falhou, não vira proposta nem mensagem de recusa.
  try { if (melhor) propor(C, [{ op:'marca', p }], hoje()); } catch (e) { if (!(e instanceof Recusa)) throw e; return false; }
  return melhor && tentar([{ op:'marca', p }], `${fala} Você correu mais rápido que o tempo ${ex ? 'de exemplo, então dá para calcular os seus ritmos' : 'cadastrado, então dá para atualizar os ritmos'}.`);
}
function trazer(f) {
  const S = M.S, cs = f.getAll('c').map(i => lido.corridas[i]), ts = f.getAll('t').map(i => { const t = lido.treinos[i], l = f.get(`l${i}`); return t.novo && TREINOS[l] ? { ...t, t:l } : t; }); if (!cs.length && !ts.length) return A.erroFolha('Marque pelo menos um.');
  gravar(cs, ts); lido.corridas.forEach((c, i) => { if (!f.getAll('c').includes(`${i}`)) recusar('c', c); }); lido.treinos.forEach((t, i) => { if (!f.getAll('t').includes(`${i}`)) recusar('t', t); });
  lido = null; salvar(); fechar(); A.desenhar(); const n = cs.length+ts.length, fala = n > 1 ? `${n} registros entraram.` : 'Registro salvo.'; if (!melhorou(cs, fala)) avisar(fala);
}
export const colarDepois = () => { if (rodou && ui.aba === 'garmin') { rodou = false; avisar('Atalho pronto? Toque em Colar o que chegou.'); } };
let rodou = false;

// ---------- a busca pela ponte ----------
const inicioBusca = () => R.somaDias(hoje(), -30), minuscula = s => s[0].toLowerCase()+s.slice(1);
const FALHA = { chave:['A Garmin recusou a chave', 'Ela pode ter vencido, sido apagada ou vindo incompleta. Crie outra no Garmin Connect e cole aqui.'], limite:['A Garmin pediu uma pausa', 'Foram muitas buscas seguidas. Espere uma hora e tente de novo.'], rede:['Sem resposta', 'Não consegui falar com a ponte do app. Veja se o iPhone está com internet e tente de novo.'], garmin:['A Garmin não respondeu', 'Tente de novo daqui a alguns minutos. Se continuar assim, use o atalho do iPhone.'] };
FALHA.barrada = ['A Garmin não aceitou a busca', 'Pode ser passageiro: tente mais tarde. Se continuar assim, a chave pode ter vencido. Crie outra no Garmin Connect e toque em Trocar a chave.'];
// O que fica guardado depois de cada busca. O acesso novo vem até junto de um erro, e aproveitá-lo poupa a chave. espera: ficou algo para conferir.
const lembrar = (l, r) => porLiga({ chave:l.chave, desde:l.desde, espera:l.espera, acesso:r.acesso || (['chave','barrada'].includes(r.erro) ? undefined : l.acesso), vence:r.acesso ? Date.now() + 23*HORA : l.vence, recusada:r.erro === 'chave' || undefined, pausa:r.erro === 'limite' ? Date.now() + HORA : undefined });
let naFila = false;
// sozinho: foi o app que buscou, ao abrir. Aí ele só fala se entrou alguma coisa ou se a chave foi recusada.
async function buscarNaPonte(sozinho) {
  const l = liga(); if (!l) return A.desenhar(); if (buscando) { buscando.sozinho &&= sozinho; return A.desenhar(); }
  const b = buscando = { sozinho }; tentou = Date.now(); if (ui.aba === 'garmin') A.quandoLivre(A.desenhar);
  let r = await buscar(l, inicioBusca()); if (r.erro === 'rede' && b.sozinho) { await new Promise(ok => setTimeout(ok, 4000)); r = await buscar(l, inicioBusca()); } // o iPhone pode ainda estar voltando para a rede
  buscando = null; r.quando = Date.now(); naFila = true; const mesma = () => liga()?.chave === l.chave; if (mesma()) lembrar(l, r);
  // Os registros só mudam quando a pessoa termina o que está fazendo: ela pode estar conferindo justamente esses.
  A.quandoLivre(() => {
    naFila = false; const vale = mesma(); if (vale && !r.erro) return receberBusca(r, b.sozinho); // se não vale, ela desligou ou trocou a chave no meio
    if (vale) falhou = FALHA[r.erro] ? r.erro : 'garmin'; if (['hoje','garmin'].includes(ui.aba)) A.desenhar(); if (vale && !b.sozinho) nada(...FALHA[falhou]);
  });
}
// titulo: a chave acabou de ser ligada.
function receberBusca(r, sozinho, titulo = '') {
  const S = M.S, g = semLimpos(lerGarmin(JSON.stringify(r.atividades)), S.limpo), c = cruzar(g, S, letraPara, false), { corridas, treinos } = separar(c, certo, liga()?.desde).entra, n = corridas.length + treinos.length;
  gravar(corridas, treinos); S.garmin = r.quando; ui.lido = g; falhou = ''; salvar(); const d = duvidas().n; porLiga({ ...liga(), espera:d > 0 || undefined });
  const entrou = n > 3 ? `Da Garmin: ${n} registros.` : n ? `Da Garmin: ${juntar([...corridas, ...treinos].sort((x, y) => x.ini - y.ini).map(x => x.km ? `corrida de ${R.num(x.km,2)}\u00a0km` : `${x.novo ? '' : 'batimentos da '}${minuscula(nomeTreino(x.t))}`))}.` : '', fala = [titulo && 'Daqui para a frente, os treinos do relógio entram sozinhos.', entrou].filter(Boolean).join(' ');
  if (titulo || ['hoje','garmin'].includes(ui.aba) || (n && !['ajustar','perfil','estudos'].includes(ui.aba))) A.desenhar(); if (n && melhorou(corridas, entrou)) return; if (sozinho) return entrou && avisar(entrou);
  if (d) return conferir(fala, titulo || undefined); const fora = ficaram(c.fora); fora || titulo ? nada(titulo || 'Busca recebida', [fala, fora, titulo && !n && 'O que está na Garmin já está aqui.'].filter(Boolean).join(' ')) : avisar(entrou || 'Nada novo na Garmin.');
}
// O que espera conferência fica só na memória: se o app foi fechado, busca de novo sem contar os 5 minutos. Durante o treino, não busca.
export function buscarSozinho() {
  const l = liga(), t = Date.now(), perto = (x, ms) => Math.abs(t - (x || 0)) < ms; if (!l || l.recusada || l.pausa > t || navigator.onLine === false || naFila || ui.aba === 'sessao' || perto(tentou, 6e4) || (perto(M.S.garmin, 3e5) && !(l.espera && !ui.lido))) return;
  buscarNaPonte(true);
}
function conferir(antes = '', titulo = 'Conferir') {
  const d = duvidas(), desde = liga()?.desde || 0, l = [...d.corridas, ...d.treinos]; if (!d.n) return A.desenhar();
  const porque = [antes, l.some(x => x.ini < desde) && 'O que é de antes de ligar a Garmin só entra com o seu sim.', l.some(x => x.ini >= desde && x.pede && !x.ja) && 'Você apagou um registro nesse dia: marque se este deve entrar.', d.corridas.some(c => c.ja) && 'Onde já há uma corrida sua, marque para trocar pela do relógio.', d.treinos.some(t => t.novo) && 'Confira também qual foi cada treino.'];
  escolher(d, titulo, porque.filter(Boolean).join(' '), '<button type="button" class="bt vaz" data-a="deixargarmin">Deixar como está</button>');
}
// A chave só fica guardada depois que a Garmin aceita. O que é de antes de ligar passa pela conferência; dali em diante, entra sozinho.
async function ligarGarmin(el, chave) {
  const bot = $('.bt', el), rotulo = bot.textContent, erro = t => { bot.disabled = false; bot.textContent = rotulo; el.isConnected && (!$('#folha').open || el.closest('#folha')) ? A.erroFolha(t) : avisar(t); };
  if (bot.disabled) return; if (!chaveCerta(chave)) return erro('Isso não parece uma chave inteira. Copie de novo, sem espaços.');
  document.activeElement?.blur(); bot.disabled = true; bot.textContent = 'Conferindo…'; $('.erro', el)?.remove();
  const r = await buscar({ chave }, inicioBusca()); if (r.erro) return erro((FALHA[r.erro] || FALHA.garmin).join('. '));
  r.quando = Date.now(); if (!lembrar({ chave, desde:liga()?.desde || r.quando }, r)) return erro('Não consegui guardar a chave neste aparelho. Veja se há espaço livre.');
  if (el.isConnected) { el.reset(); if (el.closest('#folha')) fechar(); } A.quandoLivre(() => liga()?.chave === chave && receberBusca(r, false, 'Garmin ligada'));
}

// ---------- ações ----------
export const acoesAjuste = {
  iniciar:x => Object.assign(A, x),
  abrirajuste:() => { if (!['ajustar','estudos'].includes(ui.aba)) ui.volta = ui.aba; A.ir('ajustar'); },
  pedir:() => folha(`<h2>O que você quer mudar?</h2>${formPedido('pedf')}`),
  exemplo:x => pedir(x),
  alcance:v => { const p = previa?.pedido; if (p) pedir(p.texto, v, p.antes); },
  escolha:i => { const o = escolhas[+i]; if (o?.pede) return pedir(o.pede, undefined, o.fala); if (!o?.ops) return fechar(); tentar(o.ops, frases(o.fala, o.nota), { texto:o.texto, alcance:o.alcance || 'sempre', seg:o.seg, troca:false }); },
  sairajuste:() => ui.aba === 'estudos' ? A.ir('ajustar') : A.ir(ui.volta || 'hoje'),
  aj:k => { const [n, ...r] = k.split('|'); ABRE[n]?.(r.join('|') || undefined); },
  aplicarajuste:() => {
    if (!previa) return; const S = M.S, { c, txt, apagar, pedido } = previa, entrada = ui.aba === 'perfil', plano = c.carga === C.carga; previa = null; if (c.perfil) S.visto = hoje();
    if (apagar) { S.hist = semPerfil(S.hist, TITULO.perfil); S.cfg = arrumar(c); aplicar(S.cfg); S.visto = hoje(); semCoracao(S); S.garmin = null; S.limpo = Date.now(); porLiga(null); ui.lido = null; if (ilegivel) ilegivel.cru = null; try { localStorage.removeItem(ANTIGA); localStorage.removeItem(ESTRAGADA); } catch {} salvar(); fechar(); entrada ? A.ir(ui.antes || 'hoje') : A.desenhar(); return avisar('Dados apagados deste aparelho.'); }
    ajustar(c, txt); fechar(); if (pedido) { ui.prox = pedido.alcance === 'semana' && pedido.seg > R.segunda(hoje()); A.ir('semana'); } else entrada ? A.ir(ui.antes || 'comida') : A.desenhar(); avisar(M.S.sessao && plano ? 'Plano atualizado. O treino aberto continua como começou.' : 'Plano atualizado. Dá para desfazer em Ajustar.'); },
  sairperfil:() => A.ir(ui.antes || 'hoje'),
  pularperfil:() => { M.S.visto = hoje(); salvar(); A.ir('hoje'); avisar('Para preencher depois: Evolução, Ajustar plano, Seus dados.'); },
  apagarperfil:() => tentar([{ op:'perfil', p:{ apagar:true } }]),
  repesar:kg => tentar([{ op:'perfil', p:{ kg:+kg } }], 'Calculado com a média das suas pesagens desta semana.'),
  desfazerpedido:() => { fechar(); acoesAjuste.desfazerajuste(); },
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
  apagarsinais:() => folha(`<h2>Apagar sono e coração?</h2><p>Saem deste aparelho o sono, o coração e os batimentos de cada corrida e treino. As corridas e os treinos ficam, e o gráfico Fôlego recomeça do zero.</p><p class="peq">Cópias de segurança já salvas não mudam.${estragada() ? ' Os registros antigos com defeito também não: apague em Evolução.' : ''} O que já está aqui não ganha batimentos de novo; os próximos treinos, sim.</p><button class="bt" data-a="apagarsinaisja">Apagar</button><button class="bt vaz" data-a="fechar">Manter</button>`),
  // A cópia que o app guardou da versão antiga também tem batimentos.
  apagarsinaisja:() => { semCoracao(M.S); M.S.limpo = Date.now(); if (ui.lido) ui.lido = semLimpos(ui.lido, M.S.limpo); try { const v = localStorage.getItem(ANTIGA); if (v) localStorage.setItem(ANTIGA, JSON.stringify(semCoracao(JSON.parse(v)))); } catch {} salvar(); fechar(); A.desenhar(); avisar('Sono, coração e batimentos apagados.'); },
  buscou:() => { rodou = ui.atalho = true; },
  buscargarmin:() => buscarNaPonte(false), conferirgarmin:() => conferir(),
  deixargarmin:() => { if (!lido) return fechar(); for (const c of lido.corridas) recusar('c', c); for (const t of lido.treinos) recusar('t', t); lido = null; salvar(); fechar(); A.desenhar(); },
  trocarchave:() => folha(`<h2>Trocar a chave</h2>${formChave('Trocar', true)}<button class="lk" data-a="desligargarmin">Desligar a Garmin neste aparelho</button>`),
  desligargarmin:() => { porLiga(null); ui.lido = null; falhou = ''; fechar(); A.desenhar(); avisar('Garmin desligada. A chave saiu deste aparelho.'); },
  colargarmin:async () => { let t; try { t = await navigator.clipboard.readText(); } catch { return acoesAjuste.colarmaogarmin(); } receberGarmin(t); },
  colarmaogarmin:() => folha('<h2>Colar à mão</h2><p>Toque no campo, segure e escolha Colar.</p><form data-f="colargarmin" class="fo"><label class="campo">Resposta da Garmin<textarea name="t" rows="5" required></textarea></label><button class="bt">Ler</button></form>'),
};
export function enviarAjuste(el) {
  const k = el.dataset.f, f = new FormData(el); if (!['op','pedido','colargarmin','trazer','ligar'].includes(k)) return false;
  if (k === 'pedido') { document.activeElement?.blur(); pedir(f.get('t') || ''); }
  if (k === 'op') tentar([{ op:el.dataset.op, p:LER[el.dataset.op](f) }]);
  if (k === 'colargarmin') receberGarmin(f.get('t') || ''); if (k === 'trazer') trazer(f); if (k === 'ligar') ligarGarmin(el, String(f.get('chave') || '').trim());
  return true;
}
