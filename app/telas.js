// Estado e telas. As ações ficam em app.js.
import { C, EX, TREINOS, AQUECER, RITMOS, SEMANAS, PLANOS, SUPLEMENTOS, BASE, REFS_DIA, SEMCONTA, DIAS, PADRAO, aplicar, arrumar, inicioPara, voltas, kmSemana, previsao, bloco } from './plano.js';
import * as R from './regras.js';
import { hora, calibrar, relogio, SEM_CONTA } from './ajustes.js';

// ---------- estado ----------
const CHAVE = 'raia.v1';
export const VAZIO = { v:1, cfg:null, hist:[], pesos:[], cinturas:[], treinos:[], corridas:[], dias:{}, opc:{}, sessao:null, backup:null, visto:null, adiado:null };
const ler = () => { try { return { ...structuredClone(VAZIO), ...JSON.parse(localStorage.getItem(CHAVE) || '{}') }; } catch { return structuredClone(VAZIO); } };
// Versões antigas guardavam prova, dia do longão e dieta soltos; aqui eles entram nos ajustes.
export const migrar = S => { if (!S.cfg) S.cfg = { prova:S.prova, plano:S.plano, dias:{ ...PADRAO.dias, ...(S.longo === 0 ? { g:0 } : {}) } }; S.cfg = arrumar(S.cfg); S.cfg.inicio ||= inicioPara(S.cfg.prova, R.iso(new Date())); delete S.prova; delete S.longo; delete S.plano; return S; };
export const M = { S:migrar(ler()) };
aplicar(M.S.cfg);
// O início do plano precisa ficar gravado já na primeira abertura; senão ele andaria junto com os dias.
try { if (!JSON.parse(localStorage.getItem(CHAVE) || '{}').cfg?.inicio) localStorage.setItem(CHAVE, JSON.stringify(M.S)); } catch {}
// Grava ajustes novos e guarda os antigos para desfazer.
export function ajustar(c, txt) { const S = M.S; S.hist = [{ d:hoje(), txt, antes:S.cfg }, ...S.hist].slice(0, 15); S.cfg = arrumar(c); aplicar(S.cfg); salvar(); }
export const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(M.S)); } catch { avisar('Não consegui salvar. Veja se o iPhone está sem espaço ou se a aba é privada.'); } };
export const hoje = () => R.iso(new Date());
// Primeira abertura: ninguém usou nada ainda. Só aí a tela de perfil aparece sozinha.
export const estreia = S => !S.visto && !S.cfg.perfil && !S.sessao && ['treinos','corridas','pesos','cinturas','hist'].every(k => !S[k].length) && !Object.keys(S.dias).length;
export const ui = { aba:estreia(M.S) ? 'perfil' : 'hoje', dia:hoje(), treino:null, ex:null, parte:'treino', volta:'hoje', antes:null };

export const $ = (s, r = document) => r.querySelector(s);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const CURTO = ['dom','seg','ter','qua','qui','sex','sáb'];
const MES = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
export const dataCurta = s => { const d = R.data(s); return `${d.getDate()} ${MES[d.getMonth()]}`; };
export const ic = (p, x = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true" ${x}>${p}</svg>`;
const CHECK = ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 'style="stroke-width:3"');
const FECHA = ic('<path d="M5 5l14 14M19 5L5 19"/>');
export const ABAS = {
  hoje:    ['Hoje', 'pista', '<rect x="2" y="6" width="20" height="12" rx="6"/><rect x="6" y="10" width="12" height="4" rx="2"/>'],
  treino:  ['Treino', 'pista', '<path d="M8 12h8M6 6v12M3 9v6M18 6v12M21 9v6"/>'],
  corrida: ['Corrida', 'agua', '<circle cx="12" cy="14" r="8"/><path d="M12 14V9.5M9.5 2.5h5M12 3v3"/>'],
  comida:  ['Comida', 'grama', '<path d="M6 3v6a2.5 2.5 0 005 0V3M8.5 3v18M17 21V3c-2.5 1.5-3.5 5-3.5 9H17"/>'],
  evolucao:['Evolução', 'pista', '<path d="M3 20h18M4 15l5-5 4 3 7-8"/>'],
};
export const REF = { cafe:'Café da manhã', almoco:'Almoço', lanche:'Lanche', jantar:'Jantar' };
export const doDia = d => M.S.dias[d] ||= { ref:{}, sup:{}, opc:{} };
const verDia = d => M.S.dias[d] || { ref:{}, sup:{}, opc:{} };
export const ag = d => R.agenda(d, C.prova, C.dias, C.dfixo);
export const perfil = d => R.perfilDieta(C.plano, ag(d));
export const prato = (d, ref) => R.refeicao(ref, verDia(d).opc[ref] || M.S.opc[ref], perfil(d));
// Um treino vale pela semana: o A de segunda feito na terça conta como feito.
export const treinoFeito = (d, t) => { const s = R.segunda(d), f = R.somaDias(s, 6); return M.S.treinos.some(x => x.t === t && x.d >= s && x.d <= f); };
export const corridaFeita = d => M.S.corridas.find(x => x.d === d);
const faixaRitmo = r => RITMOS[r].f.map(R.ritmo).join(' a ');
export const unidade = e => ({ kg:'kg', hal:'kg cada', corpo:'', s:'' }[e.u]);
const sobra = n => n === 1 ? '1 repetição' : `${n} repetições`;
const minutos = x => Math.max(1, Math.round((x.fim - x.ini)/6e4));

let tAviso;
export function avisar(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('on'), 4200); }
export function folha(html) { const f = $('#folha'); f.innerHTML = `<div class="fl">${html}</div><button class="fecha" data-a="fechar" aria-label="Fechar" autofocus>${FECHA}</button>`; if (!f.open) f.showModal(); f.scrollTop = 0; }
export const fechar = () => { const f = $('#folha'); if (f.open) f.close(); };

// ---------- pista oval: o plano inteiro é uma volta completa ----------
const volta = r => { const x1 = 4+r, x2 = 356-r, y1 = 4+r, y2 = 196-r, q = (y2-y1)/2; return `M180 ${y2}H${x2-q}A${q} ${q} 0 0 0 ${x2-q} ${y1}H${x1+q}A${q} ${q} 0 0 0 ${x1+q} ${y2}H180`; };
function pista(fr, n, t, marca, rot) {
  return `<svg class="oval" viewBox="0 0 360 200" role="img" aria-label="${esc(rot)}">
  <path d="${volta(0)}" style="fill:var(--pista)"/><path d="${volta(42)}" style="fill:var(--grama);stroke:#fff;stroke-width:1.6"/>
  ${[0,14,28].map(r => `<path class="ln" d="${volta(r)}"/>`).join('')}
  <path id="rastro" d="${volta(21)}" pathLength="100" fill="none" stroke="#fff" stroke-width="8" stroke-dasharray="${fr*100} 200"/>
  <path d="M180 154V196" stroke="#fff" stroke-width="5" stroke-dasharray="4 3"/>
  <text class="n" id="rel" x="180" y="${t ? 112 : 124}" font-size="${t ? 64 : 76}">${n}</text>${t ? `<text class="t" x="180" y="134">${t}</text>` : ''}
  <g id="marca" data-fr="${fr}"><circle r="13" fill="#fff"/><text class="n" y="6.5" font-size="19" style="fill:var(--pista)">${marca}</text></g></svg>`;
}
export function porMarca(fr) {
  const p = $('#rastro'), m = $('#marca'); if (!p || !m) return;
  const f = Math.max(0, Math.min(1, fr ?? +m.dataset.fr)), q = p.getPointAtLength(p.getTotalLength()*f);
  m.setAttribute('transform', `translate(${q.x} ${q.y})`);
  if (fr !== undefined) p.setAttribute('stroke-dasharray', `${f*100} 200`);
}
const marcar = (on, a, v, rot) => `<button class="ck" role="checkbox" aria-checked="${!!on}" aria-label="${esc(rot)}" data-a="${a}" data-v="${v}"><span>${CHECK}</span></button>`;

// ---------- hoje ----------
export function telaHoje() {
  const S = M.S, d = ui.dia, a = ag(d), s = a.semana, dw = R.data(d).getDay(), falta = R.diff(hoje(), C.prova), reg = verDia(d);
  const seg = R.segunda(d), fr = Math.max(0, Math.min(1, 1 - R.diff(d, C.prova)/(SEMANAS.length*7)));
  const semana = [0,1,2,3,4,5,6].map(i => {
    const x = R.somaDias(seg, i), w = R.data(x).getDay(), b = ag(x), txt = b.treino || (b.corrida ? R.num(b.corrida.km) : '–');
    const ok = b.treino || b.corrida ? (!b.treino || treinoFeito(x, b.treino)) && (!b.corrida || !!corridaFeita(x)) : null;
    const rot = `${DIAS[w]}, ${[b.treino && 'treino '+b.treino, b.corrida && 'corrida de '+R.num(b.corrida.km)+' km'].filter(Boolean).join(' e ') || 'descanso'}${ok ? ', feito' : ''}`;
    return `<button data-a="dia" data-v="${x}" aria-pressed="${x===d}" aria-label="${rot}">${x===hoje() ? 'hoje' : CURTO[w]}<b>${txt}</b><i class="${ok===null ? 'no' : ok ? 'ok' : ''}"></i></button>`;
  }).join('');
  const H = C.horas, longe = a.corrida && (a.corrida.tipo==='g' || a.corrida.tipo==='prova'), hc = longe ? H.longao : H.corrida, cedo = a.corrida && hc < 660, it = [], ult = S.pesos.at(-1), T = {};
  if (d === hoje() && (!ult || R.diff(ult.d, d) >= 2)) it.push({ o:-2, h:'Ao acordar', t:'Pesar', s:'Em jejum, depois do banheiro', a:'irpeso', ca:'irpeso' });
  if (SUPLEMENTOS.length) it.push({ o:-1, h:'Ao acordar', t:'Suplementos', s:SUPLEMENTOS.filter(x => x.id !== 'arginina').map(x => x.n).join(', '), a:'comida', v:'suplementos', ck:SUPLEMENTOS.filter(x => x.id !== 'arginina').every(x => reg.sup[x.id]), ca:'supl' });
  // Horários da rotina, empurrados quando o treino ou a corrida caem em cima da refeição.
  for (const r of REFS_DIA) T[r] = H[r];
  if (cedo) T.cafe = Math.max(T.cafe, hc+120); else if (dw%6 === 0) T.cafe += 90;
  if (a.treino && Math.abs(H.treino-T.almoco) < 90) T.almoco = H.treino+60;
  if (a.treino && Math.abs(H.treino-T.jantar) < 90) T.jantar = H.treino+75;
  if (a.corrida && !cedo && T.jantar > hc-90 && T.jantar < hc+90) T.jantar = hc+90;
  for (const r of REFS_DIA) { const p = prato(d, r); it.push({ o:T[r], h:hora(T[r]), t:REF[r], s:SEMCONTA ? p.n : `${p.n}, ${R.num(p.kcal,0)} kcal`, a:'comida', v:r, ck:reg.ref[r], ca:'ref' }); }
  if (a.treino) it.push({ o:H.treino, h:hora(H.treino), t:`Treino ${a.treino}`, s:TREINOS[a.treino].foco, a:'vertreino', v:a.treino, ck:treinoFeito(d, a.treino), ca:'vertreino' });
  if (a.corrida) it.push({ o:hc, h:hora(hc), t:a.corrida.tipo==='prova' ? 'Prova' : `${a.corrida.n}, ${R.num(a.corrida.km)} km`, s:`${RITMOS[a.corrida.r].n}: ${faixaRitmo(a.corrida.r)} por km${cedo ? '. Coma uma banana antes' : ''}`, a:'corridas', ck:corridaFeita(d), ca:'regcorrida' });
  it.sort((x, y) => x.o-y.o);
  const comidos = REFS_DIA.filter(r => reg.ref[r]).map(r => prato(d, r)), m = R.meta(perfil(d)), sm = k => comidos.reduce((x, p) => x+p[k], 0);
  return `<div class="m topo"><h1>${d===hoje() ? DIAS[dw] : `${CURTO[dw]}, ${dataCurta(d)}`}</h1>${d===hoje() ? `<span>${dataCurta(d)}</span>` : `<button class="lk" data-a="dia" data-v="${hoje()}">Voltar a hoje</button>`}</div>
  ${S.sessao ? `<div class="m" style="margin-top:16px"><button class="bt" data-a="retomar">Continuar o treino ${S.sessao.t}</button></div>` : ''}
  <div style="padding:0 12px">${falta >= 0 ? pista(fr, falta, falta===1 ? 'dia para a prova' : falta===0 ? 'dias: é hoje' : 'dias para a prova', Math.max(0, s.w), `${s.rotulo}. Faltam ${falta} dias para a prova.`) : pista(1, SEMANAS.length, SEMANAS.length === 1 ? 'semana completa' : 'semanas completas', SEMANAS.length, `Plano de ${SEMANAS.length} semanas completo`)}</div>
  <p class="m"><strong>${s.rotulo}.</strong> ${s.w===0 ? 'O plano de '+SEMANAS.length+' semanas começa em '+dataCurta(R.somaDias(R.segunda(C.prova), -7*(SEMANAS.length-1)))+'. Até lá, siga a semana 1 para se adaptar '+(emSeries() ? 'ao treino' : 'às trincas')+'.' : emSeries() ? s.nota.replace('voltas por trinca', 'séries por exercício') : s.nota}</p>
  <div class="dias">${semana}</div>${d === hoje() ? avisoTroca() : ''}
  <ol class="dia">${it.map(x => `<li class="${x.ck ? 'feito' : ''}"><div class="ra">${marcar(x.ck, x.ca, x.v||'', 'Marcar '+x.t)}</div><div class="co"><button data-a="${x.a}" data-v="${x.v||''}"><h3>${esc(x.t)}</h3><small>${esc(x.s)}</small></button><small>${x.h}</small></div></li>`).join('')}</ol>
  ${SEMCONTA ? '' : `<div class="placar"><div><b class="gr">${R.num(sm('kcal'),0)}</b><span>de ${R.num(m.kcal,0)} kcal</span></div><div><b class="gr">${R.num(sm('p'),0)} g</b><span>de ${m.p} g de proteína</span></div></div>${C.perfil ? '' : '<p class="m sub">Essa meta é de exemplo. <button class="lk" data-a="aj" data-v="perfil">Calcular a minha</button></p>'}`}
  ${a.extra && !a.treino ? `<p class="m sub">Sobrou energia e o sono está em dia? Dá para fazer o treino extra no almoço.</p><div class="m"><button class="lk" data-a="vertreino" data-v="D">Ver treino extra</button></div>` : ''}
  ${!a.treino && !a.corrida ? '<p class="m sub">Hoje é descanso. Uma caminhada de 30 minutos ajuda a soltar a perna e gasta um pouco mais.</p>' : ''}`;
}

// ---------- treino ----------
const ordemTreino = () => {
  const a = ag(hoje()), seg = R.segunda(hoje());
  if (a.treino && !treinoFeito(hoje(), a.treino)) return a.treino;
  return Object.keys(TREINOS).filter(t => C.dias[t] !== null && !TREINOS[t].extra).find(t => !M.S.treinos.some(x => x.t===t && x.d>=seg)) || 'A';
};
// Treino montado em séries tradicionais: os textos do plano, escritos para trincas, falam de séries.
const emSeries = () => C.prog?.estilo === 'serie';
const voltasTexto = (tri, v) => {
  const n = tri.map(x => voltas(x, v)), so = tri.every(x => x.ex.length === 1), b = tri.every(x => x.ex.length === 3) ? 'trinca' : 'bloco';
  return so ? (new Set(n).size === 1 ? `${n[0]} séries de cada exercício` : `Séries por exercício: ${n.join(', ')}`) : new Set(n).size === 1 ? `${n[0]} voltas em cada ${b}` : `Voltas por ${b}: ${n.join(', ')}`;
};
// Hora de trocar de treino: o mesmo treino há 12 semanas ou a carga parada. O app nunca troca sozinho; "Agora não" cala o aviso por 2 semanas.
export function horaDeTrocar() {
  const S = M.S, h = hoje(), desde = C.prog?.d || C.inicio; if (!desde || (S.adiado && R.diff(S.adiado, h) < 14)) return null;
  const sem = Math.floor(R.diff(desde, h)/7), exs = Object.values(TREINOS).filter(w => !w.extra).flatMap(w => w.tri.flatMap(x => x.ex));
  const motivo = sem >= 12 ? `Você está no mesmo treino há ${sem} semanas.` : R.estagnou(S.treinos, exs, h) ? 'Nas últimas 3 semanas a carga parou de subir na maioria dos exercícios.' : null;
  if (!motivo) return null; const falta = R.diff(h, C.prova);
  return `${motivo} ${falta >= 0 && falta <= 21 ? `Sua prova é em ${falta} ${falta === 1 ? 'dia' : 'dias'}: espere ela passar para trocar.` : 'Um treino novo dá outro estímulo ao corpo.'}`;
}
const avisoTroca = () => { const t = horaDeTrocar(); return t ? `<div class="troca"><p><strong>Hora de pensar em outro treino.</strong> ${t}</p><div class="linkis"><button class="lk" data-a="aj" data-v="montar">Montar meu treino</button><button class="lk" data-a="adiar">Agora não</button></div></div>` : ''; };
export function telaTreino() {
  const S = M.S, t = ui.treino || ordemTreino(), T = TREINOS[t], s = ag(hoje()).semana, v = s.v, seg = R.segunda(hoje()); ui.mostrado = t;
  const linha = (e, j) => {
    const E = EX[e], g = R.sugestao(S.treinos, e);
    const nota = g.sobe ? `Subir para ${R.num(g.kg)} ${unidade(E)}` : g.kg ? `Última carga: ${R.num(g.kg)} ${unidade(E)}` : 'Ver como fazer';
    return `<button class="raia" data-a="ver" data-v="${e}"><span class="num">${j+1}</span><span><h3>${E.n}</h3><small>${nota}</small></span><span class="fx">${E.r.join('–')}${E.u==='s' ? ' s' : ''}</span></button>`;
  };
  const n = Object.keys(TREINOS).length;
  return `<h1 class="m">Treino ${T.extra ? 'extra' : t}</h1>${avisoTroca()}
  <div class="letras" data-n="${n}" style="grid-template-columns:repeat(${n},1fr)">${Object.entries(TREINOS).map(([k, x]) => `<button data-a="vertreino" data-v="${k}" aria-pressed="${k===t}" aria-label="${x.n}">${S.treinos.some(y => y.t===k && y.d>=seg) ? 'feito' : x.extra ? 'extra' : C.dias[k]===null ? 'sem dia' : CURTO[C.dias[k]]}<b>${x.extra ? '+' : k}</b></button>`).join('')}</div>
  <p class="m" style="margin-top:16px"><strong>${T.foco}.</strong> ${voltasTexto(T.tri, v)}, cerca de ${Math.round(v===2 ? 5 + (T.min-5)*.67 : T.min)} minutos. Pare cada série quando ainda sobrar ${sobra(s.rir)}.</p>
  <p class="m sub">${emSeries() ? AQUECER.replace('uma volta leve da primeira trinca', 'uma série leve do primeiro exercício') : AQUECER}</p>
  <div class="m linkis"><button class="lk" data-a="abrirajuste" data-v="treino">Ajustar treino</button><button class="lk" data-a="pouco" data-v="${t}">Menos tempo hoje</button><button class="lk" data-a="aj" data-v="montar">Montar meu treino</button></div>
  ${T.tri.map((x, i) => `<section class="tri"><header><h2>${bloco(x)} ${i+1}</h2><span>${x.onde}<br>Descanso de ${x.desc} s ${x.ex.length === 1 ? 'entre as séries' : 'a cada volta'}</span></header><div class="raias">${x.ex.map(linha).join('')}</div></section>`).join('')}
  <div class="fixo"><button class="bt" data-a="${S.sessao ? 'retomar' : 'comecar'}" data-v="${t}">${S.sessao ? `Continuar o treino ${S.sessao.t}` : 'Começar treino'}</button></div>`;
}

// A sessão guarda uma cópia da montagem: mudar o plano no meio não bagunça o treino aberto.
export const daSessao = z => z.tri ? { tri:z.tri } : TREINOS[z.t];
export function telaSessao() {
  const S = M.S, z = S.sessao, T = daSessao(z), p = R.posicao(z.log.length, T.tri, z.voltas);
  if (z.desc) return telaDescanso(p, T);
  const X = T.tri[p.t], exs = X.ex.map((e, l) => z.troca[`${p.t}-${l}`] || e);
  const linhas = exs.map((e, l) => {
    const E = EX[e], seg = E.u==='s', feitas = z.log.filter(x => x.t===p.t && x.l===l), faixa = `${E.r.join(' a ')} ${seg ? 'segundos' : 'repetições'}`;
    const cab = `<div class="corre" style="--pr:${feitas.length/p.de}"></div><span class="largada gr">${l+1}</span>`;
    const hist = feitas.map(x => x.reps ? (x.kg ? `${R.num(x.kg)} × ${x.reps}` : `${x.reps}${seg ? ' s' : ''}`) : 'pulou').join(', ');
    if (l !== p.l) return `<div class="sr" style="--rec:${l}">${cab}<div><h3>${E.n}</h3><small>${hist || faixa}</small></div></div>`;
    const g = R.sugestao(S.treinos, e), ant = feitas.filter(x => x.reps).at(-1);
    const kg = z.kg ?? ant?.kg ?? (g.sobe ? g.kg : g.u?.s[p.v]?.kg ?? g.kg) ?? '', reps = z.reps ?? ant?.reps ?? g.reps, pr = seg ? 5 : 1;
    return `<div class="sr vez" style="--rec:${l}">${cab}<div><h2>${E.n}</h2><small>${faixa}${g.u ? `<br>Última vez: ${g.u.s.map(x => x.kg ? `${R.num(x.kg)} × ${x.reps}` : x.reps).join(', ')}` : ''}</small>${g.sobe && !ant ? '<br><small><strong>Você bateu o topo da faixa. Suba a carga.</strong></small>' : ''}
    ${E.u==='kg' || E.u==='hal' ? `<div class="passo"><button data-a="kg" data-v="-${E.p}" aria-label="Menos ${R.num(E.p)} quilos">−</button><label><input id="ikg" inputmode="decimal" autocomplete="off" value="${kg==='' ? '' : R.num(kg,2)}" placeholder="0" aria-label="Carga em quilos"> ${unidade(E)}</label><button data-a="kg" data-v="${E.p}" aria-label="Mais ${R.num(E.p)} quilos">+</button></div>` : ''}
    <div class="passo"><button data-a="rep" data-v="-${pr}" aria-label="Menos ${pr}">−</button><label><input id="irep" inputmode="numeric" autocomplete="off" value="${reps}" aria-label="${seg ? 'Segundos' : 'Repetições'}"> ${seg ? 'seg' : 'reps'}</label><button data-a="rep" data-v="${pr}" aria-label="Mais ${pr}">+</button></div>
    <div class="linkis"><button class="lk" data-a="ver" data-v="${e}">Como fazer</button><button class="lk" data-a="trocar" data-v="${p.t}-${l}">Trocar</button><button class="lk" data-a="pular">Pular</button></div></div></div>`;
  }).join('');
  const prox = p.l < exs.length-1 ? EX[exs[p.l+1]].n : p.v < p.de-1 || p.t < T.tri.length-1 ? 'descanso' : 'fim do treino';
  return `<div class="sessao"><div class="sbar"><span><span class="gr">${bloco(X)} ${p.t+1} de ${T.tri.length}</span><br>${X.ex.length === 1 ? 'Série' : 'Volta'} ${p.v+1} de ${p.de}, <span id="crono"></span></span><span class="linkis">${z.log.length ? '<button class="lk" data-a="desfazer">Desfazer</button>' : ''}<button class="lk" data-a="sair">Sair</button></span></div>
  <div class="sraias">${linhas}</div><div class="m" style="padding-top:14px"><button class="bt duas" data-a="feita">Série feita<small>A seguir: ${prox}</small></button></div></div>`;
}
function telaDescanso(p, T) {
  const X = T.tri[p.t], z = M.S.sessao, e = EX[z.troca[`${p.t}-0`] || X.ex[0]];
  return `<div class="descanso"><div class="sbar"><span class="gr">Descanso</span><button class="lk" data-a="desfazer">Desfazer última</button></div>
  <div style="padding:0 12px">${pista(0, '', '', '', 'Cronômetro de descanso')}</div>
  <div class="m"><p>${p.v === 0 ? (X.ex.length === 1 ? 'Próximo exercício' : `Próxima ${bloco(X).toLowerCase()}: ${X.onde.toLowerCase()}`) : `${X.ex.length === 1 ? 'Série' : 'Volta'} ${p.v+1} de ${p.de}`}</p><h2 style="margin-top:6px">${e.n}</h2></div>
  <div class="m"><div class="dupla" style="margin-bottom:10px"><button class="bt vaz" data-a="mais" data-v="-15">−15 s</button><button class="bt vaz" data-a="mais" data-v="15">+15 s</button></div><button class="bt" data-a="voltar">Começar agora</button></div></div>`;
}

// ---------- corrida ----------
function metaProva() {
  const t = RITMOS.prova.f.map(x => relogio(x*C.km)), m = C.marca, p10 = previsao(10, m), km = R.num(C.km);
  const frente = m[5] && m[10] && m[10] > p10*1.04 ? `Um 5 km em ${relogio(m[5])} aponta para cerca de ${relogio(Math.round(p10/60)*60)} nos 10 km. Se o seu sai em ${relogio(m[10])}, falta resistência, não velocidade. ` : '';
  return `${frente}Meta realista para os ${km} km: entre ${t[0]} e ${t[1]}.`;
}
export function telaCorrida() {
  const S = M.S, s = ag(hoje()).semana, seg = R.segunda(hoje()), dom = R.somaDias(seg, 6);
  const ds = [0,1,2,3,4,5,6].map(i => R.somaDias(seg, i)).filter(d => ag(d).corrida), tot = kmSemana;
  const feito = S.corridas.filter(c => c.d>=seg && c.d<=dom).reduce((x,c) => x+c.km, 0), max = Math.max(...SEMANAS.map(tot));
  const c = ds.find(d => !corridaFeita(d) && d >= hoje()) || ds.at(-1), a = c && ag(c).corrida;
  return `<h1 class="m">Corrida</h1><p class="m sub">${s.rotulo}: ${R.num(tot(s))} km no plano${feito ? `, ${R.num(feito)} km feitos` : ''}.</p>
  ${a ? `<div class="peito" style="margin-top:22px"><div class="par"><span><strong>${c===hoje() ? 'Hoje' : DIAS[R.data(c).getDay()]}</strong><br>${a.n}</span><span class="gigante">${R.num(a.km)}<small> km</small></span></div>
    ${a.p ? `<ol>${a.p.map(x => `<li>${x}</li>`).join('')}</ol>` : `<p style="margin-top:14px">${RITMOS[a.r].d}${a.x ? ` ${a.x}.` : ''}</p>`}
    <p style="margin:12px 0 16px"><strong>${RITMOS[a.r].n}: ${faixaRitmo(a.r)} por km</strong></p><button class="bt esc" data-a="regcorrida" data-v="${c}">${corridaFeita(c) ? 'Ver registro' : 'Registrar corrida'}</button></div>` : ''}
  <div class="m" style="margin-top:8px"><button class="lk" data-a="regcorrida" data-v="">Registrar outra corrida</button></div>
  <div class="m linkis"><button class="lk" data-a="iphone">Trazer do iPhone</button><button class="lk" data-a="abrirajuste" data-v="corrida">Ajustar corrida</button></div>
  <section class="sec"><h2 class="m">Seus ritmos</h2>${Object.values(RITMOS).map(r => `<div class="rit"><b>${r.n}</b><b>${r.f.map(R.ritmo).join(' – ')}</b><p>${r.d}</p></div>`).join('')}
  <p class="m sub">${metaProva()}</p></section>
  <section class="sec"><h2 class="m">Até a prova</h2><div style="border-top:1px solid rgb(255 255 255/.35)">${SEMANAS.map((w, i) => `<div class="lin ${s.w===i+1 ? 'agora' : ''}"><span class="gr">${i+1}</span><span>${w.q ? w.q.n : 'Longão'}<small>${[w.q && R.num(w.q.km), w.l && R.num(w.l.km), w.g.prova ? 'prova' : R.num(w.g.km)].filter(Boolean).join(' + ')}</small><div class="barra"><i style="width:${tot(w)/max*100}%"></i></div></span><span class="km">${R.num(tot(w))} km</span></div>`).join('')}</div></section>
  ${S.corridas.length ? `<section class="sec"><h2 class="m">Suas corridas</h2>${S.corridas.slice(-8).reverse().map(x => `<button class="lin" style="grid-template-columns:60px 1fr auto" data-a="regcorrida" data-v="${x.d}"><span>${dataCurta(x.d)}</span><span>${R.num(x.km,2)} km em ${R.tempo(x.seg)}${x.fc ? `<small>${x.fc} bpm em média</small>` : ''}</span><span class="km">${R.ritmo(x.seg/x.km)}/km</span></button>`).join('')}</section>` : ''}`;
}

// ---------- comida ----------
export function telaComida() {
  const d = ui.dia, pf = perfil(d), P = PLANOS[C.plano], reg = verDia(d), tot = REFS_DIA.map(r => prato(d, r)), sm = k => tot.reduce((x,p) => x+p[k], 0);
  const tipo = { descanso:'dia de descanso', treino:'dia de treino', longo:'dia de longão' }[pf];
  const numeros = SEMCONTA ? `<div class="peito" style="margin-top:20px"><h2>Sem conta de calorias</h2><p style="margin:10px 0 6px">${SEM_CONTA}</p><button class="lk" data-a="aj" data-v="perfil">Mudar meus dados</button></div><div class="m"><button class="lk" data-a="abrirajuste" data-v="comida">Ajustar comida</button></div>` : `
  <div class="planos">${Object.entries(PLANOS).map(([k,x]) => `<button data-a="plano" data-v="${k}" aria-pressed="${k===C.plano}">${x.n}</button>`).join('')}</div>
  <p class="m" style="margin-top:16px"><strong>${P.def}.</strong> ${P.txt}${C.kcal ? ` <strong>Seu ajuste: ${C.kcal > 0 ? 'mais' : 'menos'} ${R.num(Math.abs(C.kcal),0)} kcal por dia.</strong>` : ''}</p>
  <div class="m"><button class="lk" data-a="abrirajuste" data-v="comida">Ajustar comida</button></div>
  <div class="peito" style="margin-top:20px"><div class="par"><span>${d===hoje() ? 'Hoje' : dataCurta(d)}${tipo ? `, ${tipo}` : ''}</span><span class="gigante">${R.num(sm('kcal'),0)}<small> kcal</small></span></div>
  <div class="macros">${[['p','proteína'],['c','carboidrato'],['g','gordura']].map(([k,n]) => `<span><b class="gr">${R.num(sm(k),0)} g</b>${n}</span>`).join('')}</div>
  ${C.perfil ? '' : '<div class="exemplo"><p><strong>Estas quantidades são de exemplo.</strong> Com peso, altura, idade e sexo, calculo as suas. Você confere antes de mudar.</p><button class="bt esc" data-a="aj" data-v="perfil">Calcular as minhas</button></div>'}</div>`;
  return `<h1 class="m">Comida</h1>${numeros}
  <div style="margin-top:26px">${REFS_DIA.map((r, i) => { const p = tot[i]; return `<section class="ref" id="r-${r}"><div class="cab"><div><p>${REF[r]}${SEMCONTA ? '' : `, ${R.num(p.kcal,0)} kcal`}</p><h2 style="font-size:30px;margin-top:3px">${p.n}</h2></div>${marcar(reg.ref[r], 'ref', r, 'Comi: '+REF[r])}</div>
  <ul>${p.itens.map(x => { const livre = x.m==='à vontade'; return `<li><button data-a="alimento" data-v="${p.id}:${x.a}" aria-label="Trocar ${x.n}"><span>${x.n}${livre || SEMCONTA ? '' : `<small>${x.m}</small>`}</span><b>${SEMCONTA ? 'trocar' : livre ? 'à vontade' : R.num(x.g)+' g'}</b></button></li>`; }).join('')}</ul><button class="lk" data-a="opcoes" data-v="${r}">Trocar refeição</button></section>`; }).join('')}</div>
  <p class="m sub">${SEMCONTA ? '' : 'Pesos do alimento já pronto. O azeite é para usar por cima; se refogar com óleo, desconte daqui. '}Toque em um alimento para trocar.</p>
  <section class="sec m"><h2>Encaixe no dia</h2><p>Se passar mais de 4 horas entre o café e o treino, deixe a fruta do café para 1 hora antes. Quando correr à noite, coma algo leve de 2 a 3 horas antes. Água: uns 3 litros, e mais nos dias de corrida.</p></section>
  <section class="sec" id="r-suplementos"><h2 class="m">Suplementos</h2>${SEMCONTA ? '<p class="m">Só com orientação do seu médico. Isso vale também para cafeína e creatina.</p>' : ''}${SUPLEMENTOS.map(x => `<div class="ref"><div class="cab"><div><h3>${x.n}</h3><p style="margin-top:4px"><strong>${x.v}.</strong> ${x.q}.</p></div>${marcar(reg.sup[x.id], 'sup', x.id, 'Tomei '+x.n)}</div><p style="margin-top:6px;font-size:15px">${x.d}</p></div>`).join('')}</section>`;
}

// ---------- evolução ----------
// Só com as pesagens da dieta atual: mudar o perfil recomeça a contagem de 2 semanas.
export const tendencia = () => R.tendencia(R.desdePerfil(M.S.pesos, C.perfil), hoje());
export function telaEvolucao() {
  const S = M.S, t = tendencia(), c = R.conselho(C.plano, t), espera = C.perfil && S.pesos.some(p => p.d < C.perfil.d), outro = SEMCONTA ? null : R.pesoMudou(S.pesos, C.perfil, hoje()), novo = calibrar(C, t), ult = R.mediaMovel(S.pesos).at(-1);
  const exs = [...new Set(S.treinos.flatMap(x => x.log.filter(y => y.kg && y.reps).map(y => y.ex)))], e = exs.includes(ui.ex) ? ui.ex : exs[0];
  return `<h1 class="m">Evolução</h1><p class="m sub">${ult ? `Média da semana: ${R.num(ult.kg)} kg. Treinos registrados: ${S.treinos.length}. Corrida: ${R.num(S.corridas.reduce((a,x)=>a+x.km,0))} km.` : 'Pese-se hoje para ter o ponto de partida.'}</p>
  <div class="claro">
  <section class="bloco"><h2>Peso e cintura</h2><form class="reg" data-f="peso"><label class="campo">Peso (kg)<input name="kg" inputmode="decimal" autocomplete="off" placeholder="${ult ? R.num(S.pesos.at(-1).kg) : '0,0'}"></label><label class="campo">Cintura (cm)<input name="cm" inputmode="decimal" autocomplete="off" placeholder="${S.cinturas.length ? R.num(S.cinturas.at(-1).cm) : 'opcional'}"></label><button class="bt esc" style="width:auto;min-height:52px">Salvar</button></form>
  <p class="peq">Pese-se 3 vezes por semana. Meça a cintura na altura do umbigo, uma vez por semana: ela mostra a gordura indo embora mesmo quando o peso para.</p>
  ${S.pesos.length > 1 ? '<h3 class="tg">Peso em kg, média de 7 dias</h3><svg class="graf" id="gpeso"></svg>' : ''}
  ${outro ? `<div class="nota"><strong>Sua média agora é ${R.num(outro)} kg.</strong> A dieta foi calculada para ${R.num(C.perfil.kg)} kg.<br><button class="lk" data-a="repesar" data-v="${outro}">Refazer a conta</button></div>` : ''}
  ${SEMCONTA ? '' : `<div class="nota">${c ? `<strong>${t<0 ? `Perdendo ${R.num(-t,2)} kg por semana.` : `Ganhando ${R.num(t,2)} kg por semana.`}</strong> ${c.txt}${novo !== null ? `<br><button class="lk" data-a="calibrar" data-v="${novo}">${novo > C.kcal ? 'Somar' : 'Tirar'} ${Math.abs(novo-C.kcal)} kcal por dia</button>` : ''}` : `${espera ? `A conta da dieta mudou em ${dataCurta(C.perfil.d)}. ` : ''}Com 2 semanas e pelo menos 4 pesagens${espera ? ' novas' : ''}, digo aqui se vale ajustar a comida.`}</div>`}
  ${S.cinturas.length > 1 ? '<h3 class="tg">Cintura em cm</h3><svg class="graf" id="gcint"></svg>' : ''}</section>
  ${e ? `<section class="bloco"><h2>Carga</h2><label class="campo">Exercício<select data-c="ex">${exs.map(x => `<option value="${x}" ${x===e ? 'selected' : ''}>${EX[x].n}</option>`).join('')}</select></label><svg class="graf" id="gcarga" data-ex="${e}" style="margin-top:12px"></svg><p class="peq">Maior carga de cada treino, em kg${EX[e].u==='hal' ? ' por halter' : ''}.</p></section>` : ''}
  ${S.treinos.length ? `<section class="bloco"><h2>Treinos feitos</h2>${S.treinos.slice(-8).reverse().map(x => `<div class="hist"><span><strong>${TREINOS[x.t].n}</strong>, ${dataCurta(x.d)}, ${minutos(x)} min${x.fc ? `, ${x.fc} bpm` : ''}</span><button class="lk" data-a="apagartreino" data-v="${+x.id}">Apagar</button></div>`).join('')}</section>` : ''}
  <section class="bloco"><h2>Plano e iPhone</h2><p style="margin-bottom:14px">Prova de ${R.num(C.km)} km em ${dataCurta(C.prova)}. Seus dados, treinos, corridas, comida e horários podem mudar quando você quiser.</p><div class="dupla"><button class="bt esc" data-a="abrirajuste" data-v="rotina">Ajustar plano</button><button class="bt vaz" data-a="iphone">Trazer do iPhone</button></div></section>
  <section class="bloco"><h2>Cópia de segurança</h2><p style="margin-bottom:14px">Os dados ficam só neste aparelho. ${S.backup ? `Última cópia: ${dataCurta(S.backup)}.` : 'Guarde uma cópia de vez em quando.'}</p><div class="dupla"><button class="bt esc" data-a="exportar">Salvar cópia</button><button class="bt vaz" data-a="importar">Restaurar</button></div><input type="file" id="arq" accept=".json,application/json" hidden></section>
  <section class="bloco"><h2>Por que assim</h2>${BASE.map(b => `<details><summary>${b.t}</summary><p>${b.d} <a href="${b.u}" target="_blank" rel="noopener">Ver a fonte</a></p></details>`).join('')}
  <p class="peq" style="margin-top:16px">Este plano é uma orientação geral e não substitui médico ou nutricionista. Dor no peito, tontura ou falta de ar fora do normal: pare e procure atendimento. Caroço firme ou dolorido atrás do mamilo não é só gordura; mostre a um médico.</p></section></div>`;
}

// ---------- gráfico de linha (uma série, leitura por toque) ----------
export function grafico(id, pts, media) {
  const g = $(id); if (!g || !pts.length) return;
  const W = g.clientWidth, H = 200, l = 4, r = 54, t = 22, b = 26, ys = [...pts, ...(media||[])].map(p => p.y), L = media || pts, u = L.at(-1);
  let a = Math.min(...ys), z = Math.max(...ys); if (z-a < 1) { a -= .5; z += .5; } const f = (z-a)*.12; a -= f; z += f;
  const n = Math.max(1, R.diff(pts[0].d, u.d)), X = d => pts.length===1 ? W-r : l+6+(W-l-r-6)*R.diff(pts[0].d, d)/n, Y = v => t+(H-t-b)*(1-(v-a)/(z-a));
  g.setAttribute('viewBox', `0 0 ${W} ${H}`); g.setAttribute('role', 'img'); g.setAttribute('aria-label', `De ${R.num(L[0].y)} em ${dataCurta(L[0].d)} para ${R.num(u.y)} em ${dataCurta(u.d)}`);
  const base = `<path d="M${l} ${H-b}H${W-r}" stroke="#B9BAB3"/>${pts.length > 1 ? `<text x="${l}" y="${H-7}">${dataCurta(pts[0].d)}</text>` : ''}<text x="${W-r}" y="${H-7}" text-anchor="end">${dataCurta(u.d)}</text>
  ${media ? pts.map(p => `<circle cx="${X(p.d)}" cy="${Y(p.y)}" r="3" fill="#A3A49D"/>`).join('') : ''}<path d="${L.map((p,i) => (i ? 'L' : 'M')+X(p.d)+' '+Y(p.y)).join('')}" fill="none" stroke="#B5361C" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${X(u.d)}" cy="${Y(u.y)}" r="5" fill="#B5361C" stroke="#F3F4F1" stroke-width="2"/>`;
  const fim = `<text class="v" x="${X(u.d)+10}" y="${Y(u.y)+5}">${R.num(u.y)}</text>`;
  g.innerHTML = base + fim;
  g.onpointermove = g.onpointerdown = ev => {
    const x = ev.clientX - g.getBoundingClientRect().left, p = L.reduce((m,q) => Math.abs(X(q.d)-x) < Math.abs(X(m.d)-x) ? q : m), px = X(p.d);
    g.innerHTML = base + `<path d="M${px} ${t}V${H-b}" stroke="#191714"/><circle cx="${px}" cy="${Y(p.y)}" r="5" fill="#191714"/><text class="v" x="${Math.min(Math.max(px,50),W-60)}" y="14" text-anchor="middle">${R.num(p.y)}, ${dataCurta(p.d)}</text>`;
  };
  g.onpointerleave = () => { g.innerHTML = base + fim; };
}
