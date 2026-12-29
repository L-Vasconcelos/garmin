// Estado e telas. As ações ficam em app.js.
import { C, EX, TREINOS, AQUECER, RITMOS, SEMANAS, PLANOS, SUPLEMENTOS, BASE, ESTUDOS, BLOCOS, CORRIDAS, REFS_DIA, SEMCONTA, DIAS, PADRAO, PARTE_CORPO, semTempos, aplicar, arrumar, eAntigo, voltas, kmSemana, faixaTxt, nomeTreino, pernaDe, juntar } from './plano.js';
import * as R from './regras.js';
import { hora, relogio, calibrar, SEM_CONTA } from './ajustes.js';
import { VAZIO, migrar, inteiro } from './copia.js';

// ---------- estado ----------
// As chaves raia.* são do nome antigo do app. Elas não mudam, para ninguém perder os registros.
const CHAVE = 'raia.v1';
// Texto que não dá para ler: o app abre vazio, e o original fica guardado à parte antes de qualquer gravação.
export const ESTRAGADA = 'raia.v1.estragada'; export let ilegivel = null;
const ler = () => { let cru = null; try { cru = localStorage.getItem(CHAVE); return inteiro(JSON.parse(cru || '{}')); } catch { if (cru) { ilegivel = { cru, guardada:false }; try { localStorage.setItem(ESTRAGADA, cru); ilegivel.guardada = true; } catch {} } return structuredClone(VAZIO); } };
export const M = { S:migrar(ler(), R.iso(new Date())) };
aplicar(M.S.cfg);
// O começo do bloco precisa ficar gravado já na primeira abertura; senão ele andaria junto com os dias.
// Antes de gravar por cima de dados da versão antiga, o texto original fica guardado à parte, como rede de segurança.
export const ANTIGA = 'raia.v1.antiga';
try {
  const cru = localStorage.getItem(CHAVE), c = JSON.parse(cru || '{}').cfg;
  if (cru && (eAntigo(c) || (!c && JSON.parse(cru).prova))) try { localStorage.setItem(ANTIGA, cru); } catch {}
  if (!c?.inicio || eAntigo(c)) localStorage.setItem(CHAVE, JSON.stringify(M.S));
} catch {}
export const estragada = () => { try { return localStorage.getItem(ESTRAGADA) || ilegivel?.cru || null; } catch { return ilegivel?.cru || null; } };
// Outra aba gravou: esta passa a usar os mesmos dados, para não apagar o que a outra registrou.
export function recarregar() { M.S = migrar(ler(), hoje()); aplicar(M.S.cfg); }
// Grava ajustes novos e guarda os antigos para desfazer.
export function ajustar(c, txt) { const S = M.S; S.hist = [{ d:hoje(), txt, antes:S.cfg }, ...S.hist].slice(0, 15); S.cfg = arrumar(c); aplicar(S.cfg); salvar(); }
let falhou = 0;
export const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(M.S)); falhou = 0; return true; } catch { falhou = 0; avisar('Não foi salvo: ao fechar o app, isso se perde. Veja se o iPhone está sem espaço ou se a aba é privada.', 12000); falhou = Date.now(); return false; } };
export const hoje = () => R.iso(new Date());
export const temChave = () => { try { return !!localStorage.getItem('raia.chave'); } catch { return false; } };
// Primeira abertura: ninguém usou nada ainda. Só aí a tela de perfil aparece sozinha.
export const estreia = S => !S.visto && !S.cfg.perfil && !S.sessao && ['treinos','corridas','pesos','cinturas','hist'].every(k => !S[k].length) && !Object.keys(S.dias).length;
// de: aba de onde a pessoa abriu uma tela de dentro · prox: semana que vem na aba Semana · ponto: ponto escolhido em cada gráfico
export const ui = { aba:estreia(M.S) ? 'perfil' : 'hoje', de:'hoje', dia:hoje(), treino:null, corrida:null, prox:null, ex:null, parte:'treino', volta:'hoje', antes:null, busca:0, ponto:{} };

export const $ = (s, r = document) => r.querySelector(s);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
export const CURTO = ['dom','seg','ter','qua','qui','sex','sáb'];
const MES = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
export const dataCurta = s => { const d = R.data(s); return `${d.getDate()} ${MES[d.getMonth()]}`; };
const dow = d => R.data(d).getDay(), maiuscula = s => s[0].toUpperCase() + s.slice(1);
export const ic = (p, x = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${x}>${p}</svg>`;
const CHECK = ic('<path d="M5 12l5 5 9-10"/>', 'style="stroke-width:4"'), FECHA = ic('<path d="M5 5l14 14M19 5L5 19"/>'), VOLTA = ic('<path d="M15 5l-7 7 7 7"/>');
const RELOGIO = ic('<circle cx="12" cy="12" r="6"/><path d="M9 6.5L9.7 2h4.6l.7 4.5M9 17.5l.7 4.5h4.6l.7-4.5"/>');
export const ABAS = {
  hoje:    ['Hoje', '<path d="M3 12h18M7 6v12M17 6v12"/>'],
  semana:  ['Semana', '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'],
  comida:  ['Comida', '<path d="M7 3v18M4 3v5a3 3 0 006 0V3M17 21V3c-3 1-4 5-4 9h4"/>'],
  evolucao:['Evolução', '<path d="M4 18l5-6 4 3 7-9"/>'],
};
export const REF = { cafe:'Café da manhã', almoco:'Almoço', lanche:'Lanche', jantar:'Jantar' };
export const doDia = d => M.S.dias[d] ||= { ref:{}, sup:{}, opc:{} };
const verDia = d => M.S.dias[d] || { ref:{}, sup:{}, opc:{} };
export const ag = d => R.agenda(d, C.inicio, C.dias);
export const corridaFeita = d => M.S.corridas.find(x => x.d === d);
export const perfil = d => R.perfilDieta(C.plano, ag(d), !!corridaFeita(d));
export const prato = (d, ref) => R.refeicao(ref, verDia(d).opc[ref] || M.S.opc[ref], perfil(d));
// Um treino vale pela semana: o A de segunda feito na terça conta como feito.
export const treinoFeito = (d, t) => { const s = R.segunda(d), f = R.somaDias(s, 6); return M.S.treinos.some(x => x.t === t && x.d >= s && x.d <= f); };
const faixaRitmo = r => `${RITMOS[r].f.map(R.ritmo).join(' a ')} por km${semTempos(C) ? ' (exemplo)' : ''}`;
export const unidade = e => ({ kg:'kg', hal:'kg cada', corpo:'', s:'' }[e.u]);
const minutos = x => Math.max(1, Math.round((x.fim - x.ini)/6e4));
const TIPO = { l:'leve', q:'forte', x:'coringa', g:'longa', t:'teste' };
export const horaCorrida = c => ['g','t'].includes(c.tipo) ? C.horas.longao : C.horas.corrida;

// Tudo o que cai em uma semana, com o que já foi feito. ok: a corrida registrada que cumpre a sessão, ou se o treino foi feito.
export function semana(seg) {
  const ds = [0,1,2,3,4,5,6].map(i => R.somaDias(seg, i)), as = ds.map(d => ({ d, ...ag(d) }));
  const treinos = as.filter(a => a.treino).map(a => ({ d:a.d, t:a.treino, ok:treinoFeito(a.d, a.treino) })), corridas = as.filter(a => a.corrida).map(a => ({ d:a.d, ...corridaDo(a.d) }));
  const m = R.casar(corridas, M.S.corridas.filter(c => c.d >= seg && c.d <= ds[6])); for (const c of corridas) c.ok = m.get(c) || null;
  return { ds, treinos, corridas, s:as[0].semana };
}
// Corpo cansado, pelos dados do relógio: dois sinais ou mais aliviam só o dia de hoje.
export const corpo = () => R.sinais(M.S.sinais, hoje());
const cansado = () => (corpo()?.n || 0) >= 2;
// Letra provável de um treino de força que veio do relógio: a do dia, se falta; senão, a que falta na semana com o dia mais perto.
export function letraPara(d, novos = []) {
  const s = R.segunda(d), f = R.somaDias(s, 6), feito = t => [...M.S.treinos, ...novos].some(x => x.t === t && x.d >= s && x.d <= f), n = x => (x+6)%7, p = ag(d).treino;
  if (p && !feito(p)) return p;
  return Object.keys(TREINOS).filter(t => C.dias[t] !== null && !feito(t)).sort((x, y) => Math.abs(n(C.dias[x]) - n(dow(d))) - Math.abs(n(C.dias[y]) - n(dow(d))))[0] || p || null;
}
export const corridaDo = d => { const c = ag(d).corrida; return d === hoje() && cansado() ? R.aliviar(c) : c; };
export const seriesHoje = () => { const v = ag(hoje()).semana.v; return cansado() ? Math.max(2, v-1) : v; };

let tAviso;
// Logo depois de uma falha ao gravar, a mensagem de sucesso de quem chamou não aparece por cima.
// Com a folha aberta, o aviso entra nela: fora, ele ficaria atrás e o leitor de tela não o leria.
const casaAviso = () => { const a = $('#aviso'), f = $('#folha'), casa = f.open ? f : document.body; if (a.parentNode !== casa) casa.append(a); return a; };
export function avisar(t, ms = 4200) { if (Date.now() - falhou < 1500) return; const a = casaAviso(); a.textContent = t; a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('on'), ms); }
// O título dá nome à folha e recebe o foco, também quando o conteúdo troca com ela aberta. O X fica preso no alto ao rolar.
export function folha(html) {
  const f = $('#folha'), a = $('#aviso'); if (f.contains(a)) document.body.append(a);
  f.innerHTML = `<div class="fx"><button class="fecha" data-a="fechar" aria-label="Fechar">${FECHA}</button></div><div class="fl">${html}</div>`;
  const h = $('h2', f); h.id = 'nomefolha'; h.tabIndex = -1; h.autofocus = true; if (!f.open) f.showModal(); if (a.classList.contains('on')) f.append(a); f.scrollTop = 0; h.focus({ preventScroll:true });
}
export const fechar = () => { const f = $('#folha'); if (f.open) f.close(); };
export const voltar = (a = 'voltaraba', t = ABAS[ui.de][0]) => `<div class="m"><button class="lk volta" data-a="${a}">${VOLTA}${t}</button></div>`;
const linha = (a, b, c = '') => `<span><b>${a}</b>${b ? `<small>${b}</small>` : ''}</span>${c}`;
const marcar = (on, a, v, rot) => `<button class="ck" role="checkbox" aria-checked="${!!on}" aria-label="${esc(rot)}" data-a="${a}" data-v="${v}"><span>${CHECK}</span></button>`;
export const segmentos = (rot, l, a) => `<div class="seg" role="group" aria-label="${rot}" style="--n:${l.length}">${l.map(([v, n, on]) => `<button data-a="${a}" data-v="${v}" aria-pressed="${!!on}">${n}</button>`).join('')}</div>`;

// ---------- a semana como uma barra com anilhas ----------
// Musculação à esquerda, em azul; corrida à direita, em amarelo. Preenchida é feita, e o tamanho mostra o peso da sessão.
function barra(w) {
  const h = hoje(), max = Math.max(5, ...w.corridas.map(c => c.km)), P = pernaDe(TREINOS, EX), q = d => d === h ? 'hoje' : CURTO[dow(d)];
  const anilha = (cor, t, d, alt, ok, rot, a, v, x = '') => `<button class="an ${cor} ${ok ? 'ok' : ''} ${d === h ? 'hj' : ''} ${x}" style="height:${alt}px" data-a="${a}" data-v="${v}" aria-label="${rot}, ${DIAS[dow(d)].toLowerCase()}${ok ? ', feito' : d === h ? ', hoje' : ', a fazer'}"><b>${t}</b><span>${q(d)}</span></button>`;
  const forca = [...w.treinos].reverse().map(x => anilha('az', x.t, x.d, TREINOS[x.t].h || 92 + P[x.t]*13, x.ok, nomeTreino(x.t), 'vertreino', x.t));
  const corre = [...w.corridas].sort((a, b) => (a.tipo === 'x') - (b.tipo === 'x')).map(c => anilha('am', c.tipo === 'x' && !c.ok ? '+' : R.num(c.ok?.km ?? c.km), c.d, c.tipo === 'x' ? 72 : Math.round(80 + Math.max(0, c.km-4)/(max-4)*66), c.ok, c.tipo === 'x' ? 'Corrida coringa, opcional' : `${c.n}, ${R.num(c.km)} km`, 'vercorrida', c.d, c.tipo === 'x' ? 'op' : ''));
  return `<div class="barra" data-n="${forca.length + corre.length > 8 ? 'muitas' : ''}"><div>${forca.join('')}</div><i></i><div>${corre.join('')}</div></div>`;
}
const legenda = w => { const f = w.treinos.filter(x => x.ok).length, c = w.corridas.filter(x => x.tipo !== 'x'), x = w.corridas.some(y => y.tipo === 'x' && y.ok); return `<div class="leg"><span class="az"><strong>Musculação</strong> ${f} de ${w.treinos.length}</span><span class="am"><strong>Corrida</strong> ${c.filter(y => y.ok).length} de ${c.length}${x ? ' e a coringa' : ''}</span></div>`; };

// ---------- hoje ----------
const horaDe = t => { const d = new Date(t); return `${d.getHours()}h${String(d.getMinutes()).padStart(2,'0')}`; };
export const quandoGarmin = () => { const t = M.S.garmin; if (!t) return null; const d = R.iso(new Date(t)); return d === hoje() ? horaDe(t) : dataCurta(d); };
const hm = m => `${Math.floor(m/60)}h${String(m%60).padStart(2,'0')}`;
function blocoCorpo(a) {
  const z = corpo(); if (!z) return `<section class="bl m"><h2>Sem sono e coração hoje</h2><p>Esses dados vêm da Garmin e ainda não chegaram. Sem eles, siga o plano e alivie se o corpo pedir.</p><button class="lk" data-a="garmin">Buscar na Garmin</button></section>`;
  const c = a.corrida && R.aliviar(a.corrida), porque = z.motivos.length ? maiuscula(z.motivos.length > 1 ? z.motivos.slice(0,-1).join(', ') + ' e ' + z.motivos.at(-1) : z.motivos[0]) + '.' : '';
  // O que já foi feito hoje, ou está aberto, não muda mais: o texto fala só do que ainda vem.
  const z0 = M.S.sessao, aberto = z0 && z0.voltas > seriesHoje(), correu = !!corridaFeita(hoje()), treinou = a.treino && treinoFeito(hoje(), a.treino);
  const muda = [!correu && c?.aliviada && (['l','x'].includes(c.tipo) ? `Encurtei a corrida de hoje para ${R.num(c.km)} km.` : 'Troquei a corrida de hoje por uma leve.'), aberto ? 'O treino aberto continua com as séries do começo: pule a última de cada exercício.' : a.treino && !treinou && (seriesHoje() < a.semana.v ? 'Tirei uma série de cada exercício da musculação.' : 'Na musculação, use cargas mais leves.')].filter(Boolean).join(' ');
  const [t, x] = z.n === 0 ? ['Corpo pronto para treinar', `${z.sono != null && z.normal && z.situacao ? 'Sono e coração estão dentro do seu normal.' : 'O que chegou do relógio está dentro do normal.'} Siga o plano.`]
    : z.n === 1 ? ['Dá para treinar', `${porque} Um sinal só não muda o treino, mas vá pelo que sentir.`] : z.n === 2 ? ['Hoje vale segurar', `${porque} ${muda || 'Pegue leve no resto do dia e durma cedo.'}`] : ['Hoje é dia de descansar', `${porque} ${z0 ? 'Encerre o treino aberto, salve o que já fez e descanse.' : (a.treino && !treinou) || (a.corrida && !correu) ? 'Troque o treino por uma caminhada.' : 'Descanse o resto do dia.'}`];
  return `<section class="bl m"><h2>${t}</h2><p>${x}</p><dl class="tres"><div><dt>Sono</dt><dd>${z.sono != null ? hm(z.sono) : 'sem dado'}</dd></div><div><dt>Coração em repouso</dt><dd>${z.fc != null ? `${Math.round(z.fc)} bpm` : 'sem dado'}</dd></div><div><dt>Variação do coração</dt><dd>${z.situacao || (z.vfc != null ? `${Math.round(z.vfc)} ms` : 'sem dado')}</dd></div></dl></section>`;
}
// Por que esta corrida hoje, em uma ou duas frases.
function porqueCorrida(c, d) {
  if (c.aliviada) return 'Se preferir, caminhe. O plano volta ao normal amanhã.';
  if (c.tipo === 't') return '1 km leve e depois 5 km no seu melhor ritmo. O resultado acerta seus ritmos para o bloco seguinte.';
  if (c.tipo === 'g') return 'Devagar do começo ao fim. É a corrida que mais constrói fôlego.';
  if (c.tipo === 'x') return 'Opcional, bem leve. Só corra se a perna estiver boa.';
  if (c.tipo === 'q' && c.txt) { const p = pernaDe(TREINOS, EX), t = [1,2].map(i => R.somaDias(d, -i)).map(x => [x, ag(x).treino]), ontem = t[0][1] && p[t[0][1]] >= 3, ante = t[1][1] && p[t[1][1]] >= 3; return `${c.txt}. ${!ontem && ante ? `Sua perna descansa desde ${DIAS[dow(t[1][0])].toLowerCase()}, então é o melhor dia para correr forte.` : ontem ? 'A perna trabalhou ontem: se estiver pesada, diminua o ritmo.' : 'Aqueça bem antes do primeiro.'}`; }
  return ag(d).treino && pernaDe(TREINOS, EX)[ag(d).treino] >= 3 ? 'A perna ainda sente a musculação de hoje, então vá devagar. Dá para conversar em frases inteiras.' : 'Dá para conversar em frases inteiras.';
}
const feitaTxt = c => `${R.num(c.km,2)} km em ${R.tempo(c.seg)}, ${R.ritmo(c.seg/c.km)} por km${c.fc ? `, ${c.fc} bpm` : ''}`;
function cartaoTreino(d, t) {
  const ok = treinoFeito(d, t), T = TREINOS[t];
  return `<section class="painel az"><div class="tp"><div><p class="qd">${ok ? 'Feito nesta semana' : `Hoje, ${hora(C.horas.treino)}`}</p><h2>${nomeTreino(t)}</h2></div><p class="gig">${minTreino(T)}<span> min</span></p></div><p>${textoTreino(t, d)}</p><button class="bt claro" data-a="vertreino" data-v="${t}">Ver treino</button></section>`;
}
// Dor em parte que a corrida força, e quem precisa do médico antes de treinar: o aviso aparece onde a pessoa treina.
const nota = t => t ? `<div class="m"><div class="nota">${t}</div></div>` : '';
const avisoDor = () => { const p = C.poupar.filter(k => ['joelho','lombar'].includes(k)); return p.length ? `<strong>Você marcou dor: ${juntar(p.map(k => PARTE_CORPO[k].toLowerCase()))}.</strong> Enquanto doer, troque a corrida forte e a longa por uma leve ou por caminhada. Se a dor aumentar correndo, pare.` : ''; };
const avisoMedico = () => SEMCONTA ? 'Antes dos 18 anos, na gravidez e na amamentação, confirme os treinos e as corridas com seu médico.' : '';
function cartaoPare(d, t, c) {
  return `<section class="bl m"><h2>Hoje, só caminhada</h2><p>${juntar([t && `a ${nomeTreino(t).replace('M', 'm')}`, c && 'a corrida'].filter(Boolean)).replace(/^a/, 'A')} ${t && c ? 'ficam' : 'fica'} para outro dia desta semana, se couber. O app conta do mesmo jeito.</p><div class="linkis">${t ? `<button class="lk" data-a="vertreino" data-v="${t}">Ver a ${nomeTreino(t).replace('M', 'm')}</button>` : ''}${c ? `<button class="lk" data-a="vercorrida" data-v="${d}">Ver a corrida</button>` : ''}</div></section>`;
}
function cartaoCorrida(d, c, ok) {
  return `<section class="painel ${c.tipo === 'x' && !ok ? 'op' : 'am'}"><div class="tp"><div><p class="qd">${ok ? 'Feita' : `Hoje, ${hora(horaCorrida(c))}`}</p><h2>${c.n}</h2></div><p class="gig">${R.num(ok ? ok.km : c.km)}<span> km</span></p></div><p>${ok ? `${feitaTxt(ok)}.` : porqueCorrida(c, d)}</p><button class="bt" data-a="vercorrida" data-v="${d}">Ver corrida</button></section>`;
}
// Dia sem corrida no plano: quem correu mesmo assim registra por aqui.
const correuHoje = d => { const x = corridaFeita(d); return `<div class="m"><button class="lk" data-a="regcorrida" data-v="${x ? d : ''}">${x ? `Corrida de hoje: ${R.num(x.km,2)} km em ${R.tempo(x.seg)}` : 'Correu hoje? Registrar corrida'}</button></div>`; };
export function telaHoje() {
  const S = M.S, d = hoje(), a = ag(d), s = a.semana, w = semana(R.segunda(d)), c = corridaDo(d), okc = w.corridas.find(x => x.d === d)?.ok || null, reg = verDia(d), H = C.horas, T = {}, g = quandoGarmin();
  // Horários das refeições, empurrados quando o treino ou a corrida caem em cima delas.
  const hc = c ? horaCorrida(c) : 0, cedo = c && hc < 660; for (const r of REFS_DIA) T[r] = H[r];
  if (cedo) T.cafe = Math.max(T.cafe, hc+120); else if (dow(d)%6 === 0) T.cafe += 90;
  if (a.treino && Math.abs(H.treino-T.almoco) < 90) T.almoco = H.treino+60;
  if (a.treino && Math.abs(H.treino-T.jantar) < 90) T.jantar = H.treino+75;
  if (c && c.tipo !== 'x' && !cedo && T.jantar > hc-90 && T.jantar < hc+90) T.jantar = hc+90;
  const comidos = REFS_DIA.filter(r => reg.ref[r]).map(r => prato(d, r)), m = R.meta(perfil(d)), sm = k => comidos.reduce((x, p) => x+p[k], 0), ult = S.pesos.at(-1), sup = SUPLEMENTOS.filter(x => x.id !== 'arginina');
  const parar = (corpo()?.n || 0) >= 3, faltaT = parar && a.treino && !treinoFeito(d, a.treino), faltaC = parar && c && !okc;
  const cartoes = [a.treino && !faltaT && [H.treino, cartaoTreino(d, a.treino)], c && !faltaC && [hc, cartaoCorrida(d, c, okc)], (faltaT || faltaC) && [0, cartaoPare(d, faltaT && a.treino, faltaC && c)]].filter(Boolean).sort((x, y) => x[0]-y[0]).map(x => x[1]).join('');
  const lin = (on, ac, v, n, sub, h) => `<button class="mc" role="checkbox" aria-checked="${!!on}" data-a="${ac}" data-v="${v}"><i>${CHECK}</i><span><b>${n}</b><small>${esc(sub)}</small></span><small>${h}</small></button>`;
  return `<div class="m topo"><h1>${DIAS[dow(d)]}</h1><button class="pil" data-a="garmin">${RELOGIO}Garmin${g ? `, ${g}` : ''}</button></div>
  ${S.sessao ? `<div class="m"><button class="bt" data-a="retomar">Continuar ${nomeTreino(S.sessao.t)}</button></div>` : ''}
  <div class="m bl">${barra(w)}${legenda(w)}${s.w < 1 ? `<p class="peq"><strong>O bloco 1 começa em ${dataCurta(C.inicio)}.</strong> ${s.nota}</p>` : s.w > SEMANAS.length ? `<p class="peq"><strong>Bloco completo.</strong> <button class="lk" data-a="aj" data-v="inicio">Começar outro bloco</button></p>` : ''}</div>
  ${blocoCorpo(a)}${nota(avisoMedico())}${c && !okc && !faltaC ? nota(avisoDor()) : ''}
  ${cartoes || `<section class="bl m"><h2>Hoje é descanso</h2><p>Uma caminhada de 30 minutos solta a perna e gasta um pouco mais.</p></section>`}${c ? '' : correuHoje(d)}
  ${avisoTroca()}
  <section class="m bl"><h2>Comida de hoje</h2><div class="ls">${sup.length ? lin(sup.every(x => reg.sup[x.id]), 'supl', '', 'Suplementos', sup.map(x => x.n).join(', '), 'cedo') : ''}${REFS_DIA.map(r => { const p = prato(d, r); return [T[r], lin(reg.ref[r], 'ref', r, REF[r], SEMCONTA ? p.n : `${p.n}, ${R.num(p.kcal,0)} kcal`, hora(T[r]))]; }).sort((x, y) => x[0]-y[0]).map(x => x[1]).join('')}</div>
  ${SEMCONTA ? '' : `<p class="peq">Marcado até agora: ${R.num(sm('kcal'),0)} de ${R.num(m.kcal,0)} kcal e ${R.num(sm('p'),0)} de ${m.p} g de proteína.${C.perfil ? '' : ' Essa meta é de exemplo. <button class="lk" data-a="aj" data-v="perfil">Calcular a minha</button>'}</p>`}
  ${!ult || R.diff(ult.d, d) >= 2 ? `<button class="lk" data-a="medir" data-v="kg">${ult ? 'Registrar o peso de hoje' : 'Registrar o primeiro peso'}</button>` : ''}</section>`;
}

// ---------- semana ----------
// Os textos com dia e exercício só valem para a semana aprovada, sem trocas nos treinos.
const diasPadrao = () => !C.prog && ['A','B','C','l','q','x'].every(k => C.dias[k] === PADRAO.dias[k]) && [0,6].includes(C.dias.g);
const padrao = () => diasPadrao() && !Object.values(TREINOS).some(t => t.mudou);
export function telaSemana() {
  const h = hoje(), agora = ag(h).semana, prox = !!ui.prox, seg = R.somaDias(R.segunda(h), prox ? 7 : 0), w = semana(seg), s = w.s, n = SEMANAS.length;
  const onde = s.w < 1 ? `O bloco 1 começa em ${dataCurta(C.inicio)}. ${s.nota}` : agora.w < 1 && s.w === 1 ? `O bloco 1 começa em ${dataCurta(C.inicio)}. Esta é a semana 1 de ${n}. ${s.nota}` : s.w > n ? s.nota : `Bloco 1, semana ${s.w} de ${n}. ${s.nota}`;
  const lin = (d, cor, t, sub, st, a, v) => `<${a ? `button data-a="${a}" data-v="${v}"` : 'div'} class="ds ${d === h ? 'hj' : ''}"><span class="dd">${d === h ? 'hoje' : CURTO[dow(d)]}<small>${dataCurta(d)}</small></span><i class="${cor}"></i><span><b>${t}</b><small>${sub}</small></span><em>${st}</em></${a ? 'button' : 'div'}>`;
  const linhas = w.ds.flatMap(d => {
    const t = w.treinos.find(x => x.d === d), c = w.corridas.find(x => x.d === d);
    if (!t && !c) return [lin(d, '', 'Descanso', 'Caminhar conta', '')];
    return [t && [C.horas.treino, lin(d, 'az', nomeTreino(t.t), `${TREINOS[t.t].foco}, ${minTreino(TREINOS[t.t], s.v)}&nbsp;min`, t.ok ? 'Feito' : hora(C.horas.treino), 'vertreino', t.t)],
      c && [horaCorrida(c), lin(d, 'am', c.n, c.ok ? `${R.num(c.ok.km,2)} km a ${R.ritmo(c.ok.seg/c.ok.km)} por km` : c.tipo === 'x' ? `${R.num(c.km)} km bem leves, se der` : c.txt ? `${R.num(c.km)} km com ${c.txt.toLowerCase()}` : c.tipo === 't' && !c.aliviada ? '1 km leve e 5 km no melhor ritmo' : `${R.num(c.km)} km, ${faixaRitmo(c.r)}`, c.ok ? 'Feito' : c.tipo === 'x' ? 'Opcional' : hora(horaCorrida(c)), 'vercorrida', d)]].filter(Boolean).sort((x, y) => x[0]-y[0]).map(x => x[1]);
  }).join('');
  const porque = padrao() ? [...(TREINOS.D ? [['Dias extras só de superiores.', 'Braço, ombro e abdômen ganham séries, e a perna continua com a mesma carga.']] : []), ['Perna longe dos tiros.', 'Treino de perna cansa por até 48 horas. Na segunda ao meio-dia e na quinta, ele não encosta na corrida forte de quarta. A corrida de segunda à noite é sempre leve.'], ['Carga alta na quinta.', `Agachamento pesado, de ${faixaTxt(EX.agacho)} repetições. É o tipo de força com melhor resultado nos estudos com corredores.`], ['Só uma corrida forte.', 'As outras são leves, para a perna render nos dois treinos.'], ['Coringa na sexta.', `Leve e só se a perna estiver boa.${[0,1,2,3,4,5,6].some(d => !Object.values(C.dias).includes(d)) ? ' Mesmo com ela, sobra um dia inteiro de descanso.' : ''}`]]
    : [['Perna longe dos tiros.', 'Treino de perna cansa por até 48 horas. Deixe pelo menos um dia entre ele e a corrida forte.'], ['Só uma corrida forte.', 'As outras são leves, para a perna render nos dois treinos.'], ...(C.dias.x === null ? [] : [['Coringa é opcional.', 'Leve e só se a perna estiver boa.']])];
  return `<div class="m bl"><h1>${prox ? 'Semana que vem' : 'Esta semana'}</h1><p><strong>${dataCurta(seg)} a ${dataCurta(w.ds[6])}.</strong> ${onde}</p>${s.w > n ? '<button class="bt" data-a="aj" data-v="inicio">Começar outro bloco</button>' : ''}
  <p class="peq">Corrida longa no</p>${segmentos('Dia da corrida longa', [[6,'Sábado',C.dias.g === 6],[0,'Domingo',C.dias.g === 0]], 'longa')}</div>
  <div class="m"><div class="ls">${linhas}</div><button class="lk" data-a="prox" data-v="${prox ? '' : '1'}">${prox ? 'Ver esta semana' : `Ver a semana que vem, de ${dataCurta(R.somaDias(seg, 7))}`}</button></div>
  <section class="m bl"><h2>Como os dois se encaixam</h2><div class="ls">${porque.map(([t, x]) => `<p><strong>${t}</strong> ${x}</p>`).join('')}</div>
  <button class="bt vaz" data-a="estudos">Ver os estudos</button><button class="bt" data-a="aj" data-v="semana">Ajustar semana</button></section>`;
}
export const telaEstudos = () => `${voltar()}<section class="m bl"><h1>Por que assim</h1><p>As regras do plano vêm destes estudos. Onde a prova é fraca, está escrito.</p><div>${ESTUDOS.map(e => `<article class="est"><h2>${e.t}</h2><p>${e.d}</p><p class="peq">${e.f}. <a href="${e.u}" target="_blank" rel="noopener">Ver o estudo</a></p></article>`).join('')}</div></section>`;

// ---------- musculação ----------
const ordemTreino = () => {
  const a = ag(hoje()), seg = R.segunda(hoje());
  if (a.treino && !treinoFeito(hoje(), a.treino)) return a.treino;
  return Object.keys(TREINOS).filter(t => C.dias[t] !== null).sort((x, y) => (C.dias[x]+6)%7 - (C.dias[y]+6)%7).find(t => !M.S.treinos.some(x => x.t===t && x.d>=seg)) || Object.keys(TREINOS)[0];
};
const minTreino = (T, v = seriesHoje()) => Math.round(v < 3 ? 5 + (T.min-5)*v/3 : T.min);
// Séries por exercício em cada bloco: "3", ou "3 e 2" quando os blocos diferem.
const descanso = s => s < 100 ? `${s} s` : `${Math.floor(s/60)} min${s%60 ? ` ${s%60}` : ''}`.replace(/ min (\d+)$/, 'min$1');
function textoTreino(t, d) {
  const T = TREINOS[t], base = T.txt && !T.mudou ? T.txt : `${T.foco}.`, dia = C.dias[t], de = d || (dia === null ? null : [0,1,2,3,4,5,6].map(i => R.somaDias(R.segunda(hoje()), i)).find(x => dow(x) === dia));
  const a = de && ag(de).corrida, z = de && ag(R.somaDias(de, 1)).corrida, perna = pernaDe(TREINOS, EX)[t];
  const fim = perna >= 3 && a?.tipo === 'l' ? ` Pare com ${T.rir} repetições sobrando: ${C.horas.corrida > C.horas.treino && C.horas.corrida >= 1080 ? 'à noite' : 'no mesmo dia'} tem corrida leve.`
    : perna < 3 && z?.tipo === 'q' ? ' A perna descansa para a corrida forte de amanhã.' : ` Use uma carga que ainda deixe ${T.rir} repetições sobrando.`;
  return base + fim;
}
// Hora de trocar de treino: o mesmo treino há 12 semanas ou, para quem anota o peso, a carga parada. O app nunca troca sozinho; "Agora não" cala o aviso por 2 semanas.
export function horaDeTrocar() {
  const S = M.S, h = hoje(), desde = C.prog?.d || C.inicio; if (!desde || (S.adiado && R.diff(S.adiado, h) < 14)) return null;
  const sem = Math.floor(R.diff(desde, h)/7), exs = Object.values(TREINOS).flatMap(w => w.tri.flatMap(x => x.ex));
  const motivo = sem >= 12 ? `Você está no mesmo treino há ${sem} semanas.` : C.carga && R.estagnou(S.treinos, exs, h) ? 'Nas últimas 3 semanas a carga parou de subir na maioria dos exercícios.' : null;
  return motivo && `${motivo} Um treino novo dá outro estímulo ao corpo.`;
}
const avisoTroca = () => { const t = horaDeTrocar(); return t ? `<div class="m"><div class="nota"><p><strong>Hora de pensar em outro treino.</strong> ${t}</p><div class="linkis"><button class="lk" data-a="aj" data-v="montar">Montar meu treino</button><button class="lk" data-a="adiar">Agora não</button></div></div></div>` : ''; };
export function telaTreino() {
  const S = M.S, t = TREINOS[ui.treino] ? ui.treino : ordemTreino(), T = TREINOS[t], v = seriesHoje(), L = Object.keys(TREINOS); ui.mostrado = t;
  const lin = (x, e) => {
    const E = EX[e], g = R.sugestao(S.treinos, e, C.carga), u = g.u?.s.reduce((a, b) => (b.kg || 0) > (a.kg || 0) ? b : a);
    const nota = [E.uni && `Por ${E.uni}`, g.sobe && g.kg ? `Suba para ${R.num(g.kg)} ${unidade(E)}` : u?.kg ? `Última vez: ${R.num(u.kg)} ${unidade(E)}, ${u.reps} rep` : E.dica || (E.uni ? '' : 'Ver como fazer')].filter(Boolean).join('. ');
    return `<button class="ln" data-a="ver" data-v="${e}">${linha(E.n, nota)}<em>${voltas(x, v)} × ${faixaTxt(E)}${E.u === 's' ? ' s' : ''}</em></button>`;
  };
  const pares = T.tri.some(x => x.ex.length === 2), dia = C.dias[t];
  return `${voltar()}<section class="painel az"><p class="qd">${dia === null ? 'Sem dia marcado' : `${DIAS[dia]}, ${hora(C.horas.treino)}`}, ${minTreino(T)} min</p><h1>${nomeTreino(t)}</h1><p>${textoTreino(t)}</p>
  <button class="bt claro" data-a="${S.sessao ? 'retomar' : 'comecar'}" data-v="${t}">${S.sessao ? 'Continuar o treino aberto' : 'Começar treino'}</button>${S.sessao ? '' : `<button class="lk" data-a="pouco" data-v="${t}">Menos tempo hoje</button>`}</section>
  <div class="m">${segmentos('Treino', L.map(k => [k, L.length > 4 ? k : `${k}, ${C.dias[k] === null ? 'sem dia' : CURTO[C.dias[k]]}`, k === t]), 'vertreino')}</div>${nota(avisoMedico())}${avisoTroca()}
  ${T.tri.map(x => `<section class="m bl"><div class="cab"><h2>${esc(x.n)}</h2><span class="peq">descanso ${descanso(x.desc)}</span></div><div class="ls">${x.ex.map(e => lin(x, e)).join('')}</div></section>`).join('')}
  <div class="m bl"><p class="peq">${AQUECER}</p><p class="peq">${pares ? 'Dois exercícios na mesma seção: faça um, faça o outro e descanse. Aparelho ocupado? Durante o treino, toque em Ocupado e faça um de cada vez. ' : ''}${C.carga ? 'Carga e repetições' : 'As repetições'} você marca aqui; o relógio entra com tempo e batimentos. ${SILENCIO}</p>
  <div class="linkis"><button class="lk" data-a="abrirajuste" data-v="treino">Ajustar treino</button><button class="lk" data-a="aj" data-v="montar">Montar meu treino</button></div></div>`;
}

const SILENCIO = 'Com o iPhone no silencioso, o apito do descanso não toca.';
// A sessão guarda uma cópia da montagem: mudar o plano no meio não bagunça o treino aberto.
export const daSessao = z => z.tri ? { tri:z.tri } : TREINOS[z.t] || TREINOS[Object.keys(TREINOS)[0]];
// Uma anilha pequena por série: as cheias já foram feitas.
function discos(T, z, p) {
  return `<div class="discos" role="img" aria-label="${z.log.length} séries feitas">${T.tri.map((x, t) => { const n = voltas(x, z.voltas)*x.ex.length, f = z.log.filter(y => y.t === t).length; return `<span style="flex:${n}">${Array.from({ length:n }, (_, i) => `<i class="${i < f ? 'ok' : i === f && t === p.t ? 'vez' : ''}"></i>`).join('')}</span>`; }).join('')}</div>`;
}
// Carga e repetições sugeridas para a série da vez: a da série anterior, a de quem já pode subir ou a do último treino.
function sugerir(z, p, l, e) {
  const g = R.sugestao(M.S.treinos, e, C.carga), ant = z.log.filter(x => x.t === p.t && x.l === l && x.reps && x.ex === e).at(-1); // carga do exercício trocado não vale para o novo
  return { g, ant, kg:(C.carga ? ant?.kg ?? (g.sobe ? g.kg : g.u?.s[p.v]?.kg ?? g.kg) : null) ?? '', reps:ant?.reps ?? g.reps };
}
// O que vem depois da série da vez: o fim do treino, o descanso ou outro exercício do bloco (a posição dele).
const depois = (z, T, p) => { const log = [...z.log, { t:p.t, l:p.l, reps:1 }], n = R.posicao(log, T.tri, z.voltas, z.sep); return n.fim ? 'fim do treino' : R.pedeDescanso(log, p, n, z.sep) ? 'descanso' : n.l; };
const alvo = E => `${faixaTxt(E)} ${E.u === 's' ? 'segundos' : 'repetições'}${E.uni ? ` por ${E.uni}` : ''}`;
export function telaSessao() {
  const S = M.S, z = S.sessao, T = daSessao(z), p = R.posicao(z.log, T.tri, z.voltas, z.sep);
  if (z.desc) return telaDescanso(p, T);
  const X = T.tri[p.t], exs = X.ex.map((e, l) => z.troca[`${p.t}-${l}`] || e), pares = exs.filter((_, l) => z.log.filter(x => x.t === p.t && x.l === l).length < p.de).length > 1;
  const linhas = exs.map((e, l) => {
    const E = EX[e], seg = E.u==='s', feitas = z.log.filter(x => x.t===p.t && x.l===l), faixa = alvo(E);
    const hist = feitas.map(x => x.reps ? (x.kg ? `${R.num(x.kg)} × ${x.reps}` : `${x.reps}${seg ? ' s' : ''}`) : 'pulou').join(', ');
    if (l !== p.l) return `<div class="sr">${linha(E.n, hist || faixa)}</div>`;
    const { g, ant, ...s } = sugerir(z, p, l, e), kg = z.kg ?? s.kg, reps = z.reps ?? s.reps, pr = seg ? 5 : 1;
    return `<div class="sr vez"><h2>${E.n}</h2><p class="peq">${faixa}${g.u ? `. Última vez: ${g.u.s.map(x => x.kg ? `${R.num(x.kg)} × ${x.reps}` : x.reps).join(', ')}` : ''}</p>${g.sobe && g.kg && !ant ? '<p><strong>Você bateu o topo da faixa. Suba a carga.</strong></p>' : ''}
    ${C.carga && (E.u==='kg' || E.u==='hal') ? `<div class="passo"><button data-a="kg" data-v="-${E.p}" aria-label="Menos ${R.num(E.p)} quilos">−</button><label><input id="ikg" inputmode="decimal" autocomplete="off" value="${kg==='' ? '' : R.num(kg,2)}" placeholder="0" aria-label="Carga em quilos"> ${unidade(E)}</label><button data-a="kg" data-v="${E.p}" aria-label="Mais ${R.num(E.p)} quilos">+</button></div>` : ''}
    <div class="passo"><button data-a="rep" data-v="-${pr}" aria-label="Menos ${pr}">−</button><label><input id="irep" inputmode="numeric" autocomplete="off" value="${reps}" aria-label="${seg ? 'Segundos' : 'Repetições'}"> ${seg ? 'seg' : 'rep'}</label><button data-a="rep" data-v="${pr}" aria-label="Mais ${pr}">+</button></div>
    <div class="linkis"><button class="lk" data-a="ver" data-v="${e}">Como fazer</button><button class="lk" data-a="trocar" data-v="${p.t}-${l}">Trocar</button><button class="lk" data-a="pular">Pular</button>${pares ? '<button class="lk" data-a="ocupado" aria-label="Aparelho ocupado">Ocupado</button>' : ''}</div></div>`;
  }).join('');
  const d = depois(z, T, p), prox = typeof d === 'number' ? EX[exs[d]].n : d;
  return `<div class="sessao"><div class="sbar"><span><b>${nomeTreino(z.t)}</b><small id="crono"></small></span><span class="linkis">${z.log.length ? '<button class="lk" data-a="desfazer">Desfazer</button>' : ''}<button class="lk" data-a="sair">Sair</button></span></div>
  ${discos(T, z, p)}<div class="cab m"><h1>${esc(X.n)}</h1><span class="peq">série ${p.v+1} de ${p.de}</span></div>
  <div class="srs">${linhas}</div><button class="bt duas" data-a="feita">Série feita<small>A seguir: ${prox}</small></button></div>`;
}
function telaDescanso(p, T) {
  const X = T.tri[p.t], z = M.S.sessao, ids = X.ex.map((e, l) => z.troca[`${p.t}-${l}`] || e), id = ids[p.l], e = EX[id], { g, ant, kg } = sugerir(z, p, p.l, id);
  const carga = kg ? `${g.sobe && !ant ? 'Suba para ' : ''}${R.num(kg,2)} ${unidade(e)}, ` : '', junto = ids[depois(z, T, p)];
  return `<div class="descanso"><div class="sbar"><b>Descanso</b><button class="lk" data-a="desfazer">Desfazer última</button></div>
  <div><p class="rel" id="rel" role="timer">0:00</p><div class="cano" id="cano"><i></i></div>${z.desc.um ? `<p class="som">${SILENCIO}</p>` : ''}</div>
  <div><p>${p.v === 0 ? `A seguir: ${esc(X.n.toLowerCase())}` : `Série ${p.v+1} de ${p.de}`}</p><h2>${e.n}</h2><p class="carga">${carga}${alvo(e)}</p>${junto ? `<p>Depois, sem descanso: ${EX[junto].n.toLowerCase()}</p>` : ''}</div>
  <div class="bl"><div class="dupla"><button class="bt vaz" data-a="mais" data-v="-15">−15 s</button><button class="bt vaz" data-a="mais" data-v="15">+15 s</button></div><button class="bt claro" data-a="voltar">Começar agora</button></div></div>`;
}
// Quanto do descanso já passou, de 0 a 1.
export const encher = f => $('#cano')?.style.setProperty('--f', Math.max(0, Math.min(1, f)));

// ---------- corrida ----------
const comoCorrer = c => c.tipo === 't' && !c.aliviada ? `<strong>1 km leve e depois 5 km no seu melhor ritmo.</strong> Comece perto de ${faixaRitmo('teste')} e acelere no último, se der.`
  : c.txt ? `<strong>${c.txt}, de ${faixaRitmo(c.r)}.</strong> ${c.meio} Antes, ${c.antes} min leves; depois, ${c.depois} min leves.`
  : `<strong>${faixaRitmo(c.r)}.</strong> Dá para conversar em frases inteiras.${c.tipo === 'x' ? ' Só corra se a perna estiver boa.' : ''}`;
// A próxima corrida: a de hoje, a próxima da semana ou a primeira da semana que vem.
const proximaCorrida = () => { const h = hoje(), seg = R.segunda(h), l = [0,7,14].flatMap(n => semana(R.somaDias(seg, n)).corridas); return (l.find(c => c.d >= h && !c.ok && c.tipo !== 'x') || l.find(c => c.d >= h))?.d; };
export function telaCorrida() {
  const S = M.S, h = hoje(), d = ui.corrida && ag(ui.corrida).corrida ? ui.corrida : proximaCorrida(), c = d && corridaDo(d), ok = d && semana(R.segunda(d)).corridas.find(x => x.d === d)?.ok, s = ag(h).semana;
  const nome = x => { const t = x.d >= C.inicio && ag(x.d).corrida, n = R.diff(x.d, h); return `${n < 7 ? DIAS[dow(x.d)] : `${maiuscula(CURTO[dow(x.d)])}, ${dataCurta(x.d)}`}${t ? `, ${TIPO[t.tipo]}` : ''}`; };
  const fds = [0,6].includes(C.dias.g), sub = w => w.g?.teste ? (w.l ? `Leve de ${R.num(w.l.km)}, semana de alívio` : 'Semana de alívio') : [w.l && `Leve ${R.num(w.l.km)}`, w.g && `longa ${R.num(w.g.km)}`].filter(Boolean).join(' e ');
  return `${voltar()}${c ? `<section class="painel am"><p class="qd">${d === h ? 'Hoje' : `${DIAS[dow(d)]}, ${dataCurta(d)}`}, ${hora(horaCorrida(c))}</p><div class="tp"><h1>${c.n}</h1><p class="gig">${R.num(c.km)}<span> km</span></p></div>
  ${ok ? `<p><strong>Feita${ok.d === d ? '' : ` em ${dataCurta(ok.d)}`}:</strong> ${feitaTxt(ok)}.</p><button class="bt" data-a="regcorrida" data-v="${ok.d}">Ver registro</button>`
    : `<p>${comoCorrer(c)}</p><p>Corra com o relógio. Depois, busque na Garmin ou registre à mão.</p>${d <= h ? `<button class="bt" data-a="regcorrida" data-v="${d}">Registrar corrida</button>` : ''}<button class="bt ${d <= h ? 'vaz' : ''}" data-a="garmin">Buscar na Garmin</button>`}</section>` : ''}${nota(avisoMedico())}${nota(avisoDor())}
  <section class="m bl"><h2>Últimas corridas</h2>${S.corridas.length ? `<div class="ls">${S.corridas.slice(ui.todas ? -40 : -4).reverse().map(x => `<button class="ln" data-a="regcorrida" data-v="${x.d}">${linha(nome(x), `${R.ritmo(x.seg/x.km)} por km${x.fc ? `, ${x.fc} bpm` : ''}`)}<em>${R.num(x.km,2)} km</em></button>`).join('')}</div>` : '<p>Nenhuma corrida ainda. A primeira aparece aqui depois de registrar ou buscar na Garmin.</p>'}
  <div class="linkis"><button class="lk" data-a="regcorrida" data-v="">${S.corridas.length ? 'Registrar outra corrida' : 'Registrar corrida'}</button>${S.corridas.length > 4 && !ui.todas ? '<button class="lk" data-a="todascorridas">Ver mais</button>' : ''}</div></section>
  <section class="m bl"><h2>Seu bloco de corrida</h2><p>${diasPadrao() ? 'Leve na segunda, forte na quarta e longa no fim de semana.' : `Por semana: ${juntar([C.dias.l !== null && 'uma leve', C.dias.q !== null && 'uma forte', 'uma longa'].filter(Boolean))}.`} O teste do fim acerta seus ritmos para o bloco seguinte.</p>
  <div class="ls">${SEMANAS.map((w, i) => `<div class="sm ${s.w === i+1 ? 'hj' : ''}"><span class="nu">${i+1}</span><span><b>${w.g?.teste ? `Teste de 5 km${fds ? ' no fim de semana' : ''}` : w.q ? w.q.n : 'Só corridas leves'}</b><small>${sub(w)}</small></span><em>${R.num(kmSemana(w))} km</em></div>`).join('')}</div>
  <p class="peq">A soma não conta a corrida coringa.</p></section>
  <section class="m bl"><h2>Seus ritmos</h2><div class="ls">${Object.values(RITMOS).map(r => `<div class="ln">${linha(r.n, r.d)}<em>${r.f.map(R.ritmo).join(' a ')}</em></div>`).join('')}</div>${semTempos(C) ? `<p><strong>Estes ritmos são de exemplo</strong>, para 5 km em ${relogio(C.marca[5])} e 10 km em ${relogio(C.marca[10])}. Coloque os seus tempos antes de seguir.</p>` : ''}<div class="linkis"><button class="lk" data-a="aj" data-v="marca">${semTempos(C) ? 'Colocar meus tempos' : 'Atualizar meus tempos'}</button><button class="lk" data-a="abrirajuste" data-v="corrida">Ajustar corrida</button></div></section>
  <section class="m bl"><h2>Os próximos blocos</h2><div class="ls">${BLOCOS.map(([n, x], i) => `<p><strong>${i+1}. ${n}.</strong> ${x}</p>`).join('')}</div></section>`;
}

// ---------- comida ----------
// "dia de musculação e corrida leve", conforme o que cai no dia.
const tipoDia = d => { const a = ag(d), c = a.corrida && (a.corrida.tipo !== 'x' || corridaFeita(d)) ? a.corrida : null, l = [a.treino && 'musculação', c && (c.tipo === 't' ? 'teste de 5 km' : c.n.toLowerCase())].filter(Boolean); return `dia de ${l.join(' e ') || 'descanso'}`; };
export function telaComida() {
  const d = ui.dia, P = PLANOS[C.plano], reg = verDia(d), tot = REFS_DIA.map(r => prato(d, r)), sm = k => tot.reduce((x,p) => x+p[k], 0), quando = d === hoje() ? 'Hoje' : `${DIAS[dow(d)]}, ${dataCurta(d)}`;
  const passoDia = `<div class="cab"><p class="qd">${quando}, ${tipoDia(d)}</p><span class="setas"><button data-a="dia" data-v="${R.somaDias(d,-1)}" aria-label="Dia anterior">${VOLTA}</button><button data-a="dia" data-v="${R.somaDias(d,1)}" aria-label="Próximo dia">${ic('<path d="M9 5l7 7-7 7"/>')}</button></span></div>`;
  const topo = SEMCONTA ? `<div class="m bl"><h1>Comida</h1></div><section class="painel ve">${passoDia}<h2>Sem conta de calorias</h2><p>${SEM_CONTA}</p><button class="lk" data-a="aj" data-v="perfil">Mudar meus dados</button></section>` : `<div class="m bl"><h1>Comida</h1>${segmentos('Dieta', Object.entries(PLANOS).map(([k,x]) => [k, x.n, k === C.plano]), 'plano')}</div>
  <section class="painel ve">${passoDia}<p class="kc">${R.num(sm('kcal'),0)}<span> kcal</span></p><dl class="tres">${[['p','proteína'],['c','carboidrato'],['g','gordura']].map(([k,n]) => `<div><dd>${R.num(sm(k),0)} g</dd><dt>${n}</dt></div>`).join('')}</dl>
  ${C.perfil ? '' : '<p><strong>Estas quantidades são de exemplo.</strong> Com peso, altura, idade e sexo, calculo as suas. Você confere antes de mudar.</p><button class="bt claro" data-a="aj" data-v="perfil">Calcular as minhas</button>'}</section>
  <div class="m bl"><p><strong>${P.def}.</strong> ${P.txt}${C.kcal ? ` <strong>Seu ajuste: ${C.kcal > 0 ? 'mais' : 'menos'} ${R.num(Math.abs(C.kcal),0)} kcal por dia.</strong>` : ''}</p></div>`;
  return `${topo}
  ${REFS_DIA.map((r, i) => { const p = tot[i]; return `<section class="m bl" id="r-${r}"><div class="cab"><h2>${REF[r]}</h2>${SEMCONTA ? '' : `<span>${R.num(p.kcal,0)} kcal</span>`}</div><div class="cab"><p><strong>${esc(p.n)}</strong></p>${marcar(reg.ref[r], 'ref', r, 'Comi: '+REF[r])}</div>
  <div class="ls al">${p.itens.map(x => { const livre = x.m==='à vontade'; return `<button class="ln" data-a="alimento" data-v="${p.id}:${x.a}" aria-label="Trocar ${esc(x.n)}"><span>${esc(x.n)}</span><small>${SEMCONTA ? 'trocar' : livre ? 'à vontade' : `${x.m ? `${x.m}, ` : ''}${R.num(x.g)} g`}</small></button>`; }).join('')}</div><button class="bt vaz" data-a="opcoes" data-v="${r}">Trocar refeição</button></section>`; }).join('')}
  <div class="m bl"><p class="peq">${SEMCONTA ? '' : 'Pesos do alimento já pronto. O azeite é para usar por cima; se refogar com óleo, desconte daqui. '}Toque em um alimento para trocar.</p><button class="bt" data-a="abrirajuste" data-v="comida">Ajustar comida</button></div>
  <section class="m bl"><h2>Encaixe no dia</h2><p>Se passar mais de 4 horas entre o café e o treino, deixe a fruta do café para 1 hora antes. Quando correr à noite, coma algo leve de 2 a 3 horas antes. Água: uns 3 litros, e mais nos dias de corrida.</p></section>
  <section class="m bl" id="r-suplementos"><h2>Suplementos</h2>${SEMCONTA ? '<p>Só com orientação do seu médico. Isso vale também para cafeína e creatina.</p>' : ''}<div class="ls">${SUPLEMENTOS.map(x => `<div class="ln su"><span><b>${esc(x.n)}</b><small>${x.v}. ${esc(x.q)}.</small><small>${x.d}</small></span>${marcar(reg.sup[x.id], 'sup', x.id, 'Tomei '+esc(x.n))}</div>`).join('')}</div></section>`;
}

// ---------- evolução ----------
// Só com as pesagens da dieta atual: mudar o perfil recomeça a contagem de 2 semanas.
export const tendencia = () => R.tendencia(R.desdePerfil(M.S.pesos, C.perfil), hoje());
// Linha simples com os últimos 10 pontos. Tocar em um ponto mostra o valor dele no número grande.
function grafico(k, pts, valor, un) {
  const p = pts.slice(-10), n = p.length, i = Math.min(ui.ponto[k] ?? n-1, n-1), ys = p.map(x => x.y), lo = Math.min(...ys), hi = Math.max(...ys), span = Math.max(1, R.diff(p[0].d, p[n-1].d));
  const X = x => n === 1 ? 100 : R.diff(p[0].d, x.d)/span*100, Y = x => 16 + (hi === lo ? 56 : (hi-x.y)/(hi-lo)*112), u = p[i];
  const num = `<p class="num" aria-live="polite">${valor(u.y)}<span> ${un}</span> <small>${i === n-1 ? (u.d === hoje() ? 'hoje' : `em ${dataCurta(u.d)}`) : `em ${dataCurta(u.d)}`}</small></p>`;
  return n < 2 ? num : `${num}<div class="graf"><svg aria-hidden="true" viewBox="0 0 100 150" preserveAspectRatio="none"><path class="ch" d="M0 149H100"/><path class="li" d="${p.map((x, j) => `${j ? 'L' : 'M'}${X(x).toFixed(2)} ${Y(x).toFixed(1)}`).join('')}"/></svg>${p.map((x, j) => `<button style="left:${X(x).toFixed(2)}%" data-a="ponto" data-v="${k}:${j}" aria-pressed="${j === i}" aria-label="${valor(x.y)} ${un}, ${dataCurta(x.d)}"><i style="top:${Y(x).toFixed(1)}px"></i></button>`).join('')}</div><div class="eixo"><span>${dataCurta(p[0].d)}</span><span>${dataCurta(p[n-1].d)}</span></div>`;
}
const semanal = l => Object.values(l.reduce((g, x) => { (g[R.segunda(x.d)] ||= []).push(x); return g; }, {})).map(x => ({ d:x.at(-1).d, y:x.reduce((s, y) => s+y.kg, 0)/x.length }));
export function telaEvolucao() {
  const S = M.S, t = tendencia(), c = R.conselho(C.plano, t), espera = C.perfil && S.pesos.some(p => p.d < C.perfil.d), outro = SEMCONTA ? null : R.pesoMudou(S.pesos, C.perfil, hoje()), novo = calibrar(C, t);
  const usados = Object.values(TREINOS).flatMap(w => w.tri.flatMap(x => x.ex)), todos = [...new Set(S.treinos.flatMap(x => x.log.filter(y => y.kg && y.reps).map(y => y.ex)))].filter(e => EX[e]);
  // Primeiro os exercícios do plano de agora, na ordem do treino; depois os antigos, que continuam guardados.
  const cg = R.cargas(S.treinos, [...usados, ...todos], hoje()), topo = cg.slice(0, 6), caiu = cg.filter(x => x.b < x.a).length, e = todos.includes(ui.ex) ? ui.ex : null;
  const fo = R.folego(S.corridas, RITMOS.leve.f[0]*.97), testeEm = (() => { const w = ag(hoje()).semana.w, n = SEMANAS.length; return w > n ? '' : ` Próximo teste de 5 km: semana ${n}, a partir de ${dataCurta(R.somaDias(R.segunda(C.inicio), 7*(n-1)))}.`; })();
  return `<div class="m bl"><h1>Evolução</h1><p>${C.carga ? (SEMCONTA ? 'Força e fôlego mostram se o treino está funcionando.' : 'Perder gordura sem perder força. Cintura, força e fôlego dizem se está funcionando.') : SEMCONTA ? 'O fôlego mostra se o treino está funcionando.' : 'Perder gordura e correr melhor. Cintura e fôlego dizem se está funcionando.'}</p></div>
  <section class="m bl"><h2>Cintura</h2>${S.cinturas.length ? grafico('cin', S.cinturas.map(p => ({ d:p.d, y:p.cm })), v => R.num(v), 'cm') : '<p>Sem medida ainda. Meça na altura do umbigo, uma vez por semana: ela mostra a gordura indo embora mesmo quando o peso para.</p>'}<button class="lk" data-a="medir" data-v="cm">Medir cintura</button></section>
  ${C.carga ? `<section class="m bl"><h2>Força</h2>${topo.length ? `<p>${caiu > cg.length/2 ? 'A maioria das cargas caiu nas últimas 8 semanas. Confira o sono e a comida antes de forçar mais.' : caiu ? 'A maior parte das cargas subiu ou ficou igual: sinal de que o músculo está ficando.' : 'As cargas subiram ou ficaram iguais: sinal de que o músculo está ficando.'}</p><div class="ls">${topo.map(x => `<button class="ln" data-a="verex" data-v="${x.e}" aria-pressed="${x.e === e}"><span>${EX[x.e].n}${EX[x.e].u === 'hal' ? ', cada halter' : ''}</span><em><small>${R.num(x.a)} para</small> ${R.num(x.b)} kg</em></button>`).join('')}</div>` : '<p>Depois de dois treinos com o mesmo exercício, mostro aqui a carga do começo e a de agora.</p>'}
  ${todos.length ? `<label class="campo">Ver um exercício<select data-c="ex"><option value="">Escolha</option>${todos.map(x => `<option value="${x}" ${x===e ? 'selected' : ''}>${EX[x].n}</option>`).join('')}</select></label>${e ? grafico('carga', S.treinos.map(x => ({ d:x.d, y:Math.max(0, ...x.log.filter(y => y.ex===e && y.reps).map(y => y.kg||0)) })).filter(x => x.y), v => R.num(v), unidade(EX[e])) : ''}` : ''}</section>` : ''}
  <section class="m bl"><h2>Fôlego</h2>${fo ? `${grafico('fol', fo.pts, v => R.ritmo(v), 'por km')}<p class="peq">Ritmo das corridas leves, em uma conta aproximada, como se todas fossem a ${fo.bpm} batimentos. Descendo, você está mais rápido.${testeEm}</p>` : `<p>Com duas corridas leves que tenham batimentos, mostro se você corre mais rápido com o mesmo esforço.${testeEm}</p><button class="lk" data-a="garmin">Buscar na Garmin</button>`}</section>
  <section class="m bl"><h2>Peso</h2>${S.pesos.length ? grafico('peso', semanal(S.pesos), v => R.num(v), 'kg') : ''}<p class="peq">${S.pesos.length ? 'Média de cada semana. ' : ''}Pese-se 3 vezes por semana, em jejum, depois do banheiro.</p><button class="lk" data-a="medir" data-v="kg">Registrar peso</button>
  ${outro ? `<div class="nota"><strong>Sua média agora é ${R.num(outro)} kg.</strong> A dieta foi calculada para ${R.num(C.perfil.kg)} kg.<br><button class="lk" data-a="repesar" data-v="${outro}">Refazer a conta</button></div>` : ''}
  ${SEMCONTA ? '' : `<div class="nota">${c ? `<strong>${t<0 ? `Perdendo ${R.num(-t,2)} kg por semana.` : `Ganhando ${R.num(t,2)} kg por semana.`}</strong> ${c.txt}${novo !== null ? `<br><button class="lk" data-a="calibrar" data-v="${novo}">${novo > C.kcal ? 'Somar' : 'Tirar'} ${Math.abs(novo-C.kcal)} kcal por dia</button>` : ''}` : `${espera ? `A conta da dieta mudou em ${dataCurta(C.perfil.d)}. ` : ''}Com 2 semanas e pelo menos 4 pesagens${espera ? ' novas' : ''}, digo aqui se vale ajustar a comida.`}</div>`}</section>
  ${S.treinos.length ? `<section class="m bl"><h2>Treinos feitos</h2><div class="ls">${S.treinos.slice(-8).reverse().map(x => `<div class="ln">${linha(nomeTreino(x.t), `${dataCurta(x.d)}, ${minutos(x)} min${x.fc ? `, ${x.fc} bpm` : ''}`)}<button class="lk" data-a="apagartreino" data-v="${+x.id}">Apagar</button></div>`).join('')}</div></section>` : ''}
  <section class="m bl"><h2>Seu plano</h2><p>Seus dados, treinos, corridas, comida e horários mudam quando você quiser.</p><button class="bt" data-a="abrirajuste" data-v="rotina">Ajustar plano</button><button class="bt vaz" data-a="iphone">Trazer do app Saúde</button></section>
  <section class="m bl"><h2>Cópia de segurança</h2><p>${temChave() ? 'Os dados ficam neste aparelho. Com a IA ligada, seu pedido, o plano e a tendência do peso vão para a Anthropic.' : 'Os dados ficam só neste aparelho.'} ${S.backup ? `Última cópia: ${dataCurta(S.backup)}.` : 'Guarde uma cópia de vez em quando.'}</p><div class="dupla"><button class="bt" data-a="exportar">Salvar cópia</button><button class="bt vaz" data-a="importar">Restaurar</button></div><input type="file" id="arq" accept=".json,application/json" hidden>${estragada() ? '<p class="peq">Guardei à parte registros antigos que não consegui ler.</p><div class="linkis"><button class="lk" data-a="salvarestragada">Salvar em um arquivo</button><button class="lk" data-a="apagarestragada">Apagar</button></div>' : ''}</section>
  <section class="m bl"><h2>Estudos do músculo e da comida</h2><div>${BASE.map(b => `<details><summary>${b.t}</summary><p>${b.d} <a href="${b.u}" target="_blank" rel="noopener">Ver a fonte</a></p></details>`).join('')}</div>
  <p class="peq">Este plano é uma orientação geral e não substitui médico ou nutricionista. Dor no peito, tontura ou falta de ar fora do normal: pare e procure atendimento. Notou um caroço, uma dor que não passa ou outra mudança no corpo? Mostre a um médico.</p></section>`;
}
