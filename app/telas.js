// Estado e telas. As ações ficam em app.js.
import { EX, TREINOS, AQUECER, RITMOS, SEMANAS, PLANOS, SUPLEMENTOS, BASE } from './dados-treino.js';
import * as R from './regras.js';

// ---------- estado ----------
const CHAVE = 'raia.v1';
export const VAZIO = { v:1, prova:'2027-02-28', longo:6, plano:'ideal', pesos:[], cinturas:[], treinos:[], corridas:[], dias:{}, opc:{}, sessao:null, backup:null };
const ler = () => { try { return { ...structuredClone(VAZIO), ...JSON.parse(localStorage.getItem(CHAVE) || '{}') }; } catch { return structuredClone(VAZIO); } };
export const M = { S:ler() };
export const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(M.S)); } catch { avisar('Não consegui salvar. Veja se o iPhone está sem espaço ou se a aba é privada.'); } };
export const hoje = () => R.iso(new Date());
export const ui = { aba:'hoje', dia:hoje(), treino:null, ex:null };

export const $ = (s, r = document) => r.querySelector(s);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const DIAS = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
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
export const ag = d => R.agenda(d, M.S.prova, M.S.longo);
export const perfil = d => R.perfilDieta(M.S.plano, ag(d));
export const prato = (d, ref) => R.refeicao(ref, verDia(d).opc[ref] || M.S.opc[ref], perfil(d));
// Um treino vale pela semana: o A de segunda feito na terça conta como feito.
const treinoFeito = (d, t) => { const s = R.segunda(d), f = R.somaDias(s, 6); return M.S.treinos.some(x => x.t === t && x.d >= s && x.d <= f); };
export const corridaFeita = d => M.S.corridas.find(x => x.d === d);
const faixaRitmo = r => RITMOS[r].f.map(R.ritmo).join(' a ');
export const unidade = e => ({ kg:'kg', hal:'kg cada', corpo:'', s:'' }[e.u]);
const sobra = n => n === 1 ? '1 repetição' : `${n} repetições`;
const minutos = x => Math.max(1, Math.round((x.fim - x.ini)/6e4));

let tAviso;
export function avisar(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('on'), 4200); }
export function folha(html) { const f = $('#folha'); f.innerHTML = `<div class="fl">${html}</div><button class="fecha" data-a="fechar" aria-label="Fechar">${FECHA}</button>`; if (!f.open) f.showModal(); f.scrollTop = 0; }
export const fechar = () => { const f = $('#folha'); if (f.open) f.close(); };

// ---------- pista oval: o plano de 10 semanas é uma volta completa ----------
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
  const S = M.S, d = ui.dia, a = ag(d), s = a.semana, dw = R.data(d).getDay(), falta = R.diff(hoje(), S.prova), reg = verDia(d);
  const seg = R.segunda(d), fr = Math.max(0, Math.min(1, 1 - R.diff(d, S.prova)/70));
  const semana = [0,1,2,3,4,5,6].map(i => {
    const x = R.somaDias(seg, i), w = R.data(x).getDay(), b = ag(x), txt = b.treino || (b.corrida ? R.num(b.corrida.km) : '–');
    const ok = b.treino ? treinoFeito(x, b.treino) : b.corrida ? !!corridaFeita(x) : null;
    const rot = `${DIAS[w]}, ${b.treino ? 'treino '+b.treino : b.corrida ? 'corrida de '+txt+' km' : 'descanso'}${ok ? ', feito' : ''}`;
    return `<button data-a="dia" data-v="${x}" aria-pressed="${x===d}" aria-label="${rot}">${x===hoje() ? 'hoje' : CURTO[w]}<b>${txt}</b><i class="${ok===null ? 'no' : ok ? 'ok' : ''}"></i></button>`;
  }).join('');
  const cedo = a.corrida && (a.corrida.tipo==='g' || a.corrida.tipo==='prova'), it = [], ult = S.pesos.at(-1);
  if (d === hoje() && (!ult || R.diff(ult.d, d) >= 2)) it.push({ h:'Ao acordar', t:'Pesar', s:'Em jejum, depois do banheiro', a:'irpeso', ca:'irpeso' });
  it.push({ h:'Ao acordar', t:'Suplementos', s:'Creatina, multivitamínico e o shot', a:'comida', v:'suplementos', ck:reg.sup.creatina && reg.sup.multi, ca:'supl' });
  const ref = (r, h) => { const p = prato(d, r); it.push({ h, t:REF[r], s:`${p.n}, ${R.num(p.kcal,0)} kcal`, a:'comida', v:r, ck:reg.ref[r], ca:'ref' }); };
  const corre = h => { if (a.corrida) it.push({ h, t:a.corrida.tipo==='prova' ? 'Prova' : `${a.corrida.n}, ${R.num(a.corrida.km)} km`, s:`${RITMOS[a.corrida.r].n}: ${faixaRitmo(a.corrida.r)} por km${cedo ? '. Coma uma banana antes' : ''}`, a:'corridas', ck:corridaFeita(d), ca:'regcorrida' }); };
  if (cedo) corre('7h');
  ref('cafe', cedo ? '9h' : dw%6 ? '7h' : '8h30');
  if (a.treino) it.push({ h:'12h', t:`Treino ${a.treino}`, s:`${TREINOS[a.treino].foco}`, a:'vertreino', v:a.treino, ck:treinoFeito(d, a.treino), ca:'vertreino' });
  ref('almoco', '13h'); ref('lanche', '16h30');
  if (!cedo) corre('19h');
  ref('jantar', a.corrida && !cedo ? '20h30' : '20h');
  const comidos = Object.keys(REF).filter(r => reg.ref[r]).map(r => prato(d, r)), m = R.meta(perfil(d)), sm = k => comidos.reduce((x, p) => x+p[k], 0);
  return `<div class="m topo"><h1>${d===hoje() ? DIAS[dw] : `${CURTO[dw]}, ${dataCurta(d)}`}</h1>${d===hoje() ? `<span>${dataCurta(d)}</span>` : `<button class="lk" data-a="dia" data-v="${hoje()}">Voltar a hoje</button>`}</div>
  ${S.sessao ? `<div class="m" style="margin-top:16px"><button class="bt" data-a="retomar">Continuar o treino ${S.sessao.t}</button></div>` : ''}
  <div style="padding:0 12px">${falta >= 0 ? pista(fr, falta, falta===1 ? 'dia para a prova' : falta===0 ? 'dias: é hoje' : 'dias para a prova', Math.max(0, s.w), `${s.rotulo}. Faltam ${falta} dias para a prova.`) : pista(1, '10', 'semanas completas', '10', 'Plano de 10 semanas completo')}</div>
  <p class="m"><strong>${s.rotulo}.</strong> ${s.w===0 ? 'O ciclo de 10 semanas começa na segunda. Até lá, siga a semana 1 para se adaptar às trincas.' : s.nota}</p>
  <div class="dias">${semana}</div>
  <ol class="dia">${it.map(x => `<li class="${x.ck ? 'feito' : ''}"><div class="ra">${marcar(x.ck, x.ca, x.v||'', 'Marcar '+x.t)}</div><div class="co"><button data-a="${x.a}" data-v="${x.v||''}"><h3>${esc(x.t)}</h3><small>${esc(x.s)}</small></button><small>${x.h}</small></div></li>`).join('')}</ol>
  <div class="placar"><div><b class="gr">${R.num(sm('kcal'),0)}</b><span>de ${R.num(m.kcal,0)} kcal</span></div><div><b class="gr">${R.num(sm('p'),0)} g</b><span>de ${m.p} g de proteína</span></div></div>
  ${a.extra ? `<p class="m sub">Sobrou energia e o sono está em dia? Dá para fazer o treino extra no almoço.</p><div class="m"><button class="lk" data-a="vertreino" data-v="D">Ver treino extra</button></div>` : ''}
  ${!a.treino && !a.corrida ? '<p class="m sub">Hoje é descanso. Uma caminhada de 30 minutos ajuda a soltar a perna e gasta um pouco mais.</p>' : ''}`;
}

// ---------- treino ----------
const ordemTreino = () => {
  const a = ag(hoje()), seg = R.segunda(hoje());
  if (a.treino && !treinoFeito(hoje(), a.treino)) return a.treino;
  return ['A','B','C'].find(t => !M.S.treinos.some(x => x.t===t && x.d>=seg)) || 'A';
};
export function telaTreino() {
  const S = M.S, t = ui.treino || ordemTreino(), T = TREINOS[t], s = ag(hoje()).semana, v = s.v, seg = R.segunda(hoje());
  const linha = (e, j) => {
    const E = EX[e], g = R.sugestao(S.treinos, e);
    const nota = g.sobe ? `Subir para ${R.num(g.kg)} ${unidade(E)}` : g.kg ? `Última carga: ${R.num(g.kg)} ${unidade(E)}` : 'Ver como fazer';
    return `<button class="raia" data-a="ver" data-v="${e}"><span class="num">${j+1}</span><span><h3>${E.n}</h3><small>${nota}</small></span><span class="fx">${E.r.join('–')}${E.u==='s' ? ' s' : ''}</span></button>`;
  };
  return `<h1 class="m">Treino ${T.extra ? 'extra' : t}</h1>
  <div class="letras">${Object.entries(TREINOS).map(([k, x]) => `<button data-a="vertreino" data-v="${k}" aria-pressed="${k===t}" aria-label="${x.n}">${S.treinos.some(y => y.t===k && y.d>=seg) ? 'feito' : x.extra ? 'extra' : x.dia.slice(0,3).toLowerCase()}<b>${x.extra ? '+' : k}</b></button>`).join('')}</div>
  <p class="m" style="margin-top:16px"><strong>${T.foco}.</strong> ${v} voltas em cada trinca, cerca de ${Math.round(v===2 ? 5 + (T.min-5)*.67 : T.min)} minutos. Pare cada série quando ainda sobrar ${sobra(s.rir)}.</p>
  <p class="m sub">${AQUECER}</p>
  ${T.tri.map((x, i) => `<section class="tri"><header><h2>Trinca ${i+1}</h2><span>${x.onde}<br>Descanso de ${x.desc} s a cada volta</span></header><div class="raias">${x.ex.map(linha).join('')}</div></section>`).join('')}
  <div class="fixo"><button class="bt" data-a="${S.sessao ? 'retomar' : 'comecar'}" data-v="${t}">${S.sessao ? `Continuar o treino ${S.sessao.t}` : 'Começar treino'}</button></div>`;
}

export function telaSessao() {
  const S = M.S, z = S.sessao, T = TREINOS[z.t], p = R.posicao(z.log.length, T.tri, z.voltas);
  if (z.desc) return telaDescanso(p, T);
  const X = T.tri[p.t], exs = X.ex.map((e, l) => z.troca[`${p.t}-${l}`] || e);
  const linhas = exs.map((e, l) => {
    const E = EX[e], seg = E.u==='s', feitas = z.log.filter(x => x.t===p.t && x.l===l), faixa = `${E.r.join(' a ')} ${seg ? 'segundos' : 'repetições'}`;
    const cab = `<div class="corre" style="--pr:${feitas.length/z.voltas}"></div><span class="largada gr">${l+1}</span>`;
    const hist = feitas.map(x => x.reps ? (x.kg ? `${R.num(x.kg)} × ${x.reps}` : `${x.reps}${seg ? ' s' : ''}`) : 'pulou').join(', ');
    if (l !== p.l) return `<div class="sr" style="--rec:${l}">${cab}<div><h3>${E.n}</h3><small>${hist || faixa}</small></div></div>`;
    const g = R.sugestao(S.treinos, e), ant = feitas.filter(x => x.reps).at(-1);
    const kg = z.kg ?? ant?.kg ?? (g.sobe ? g.kg : g.u?.s[p.v]?.kg ?? g.kg) ?? '', reps = z.reps ?? ant?.reps ?? g.reps, pr = seg ? 5 : 1;
    return `<div class="sr vez" style="--rec:${l}">${cab}<div><h2>${E.n}</h2><small>${faixa}${g.u ? `<br>Última vez: ${g.u.s.map(x => x.kg ? `${R.num(x.kg)} × ${x.reps}` : x.reps).join(', ')}` : ''}</small>${g.sobe && !ant ? '<br><small><strong>Você bateu o topo da faixa. Suba a carga.</strong></small>' : ''}
    ${E.u==='kg' || E.u==='hal' ? `<div class="passo"><button data-a="kg" data-v="-${E.p}" aria-label="Menos ${R.num(E.p)} quilos">−</button><label><input id="ikg" inputmode="decimal" autocomplete="off" value="${kg==='' ? '' : R.num(kg,2)}" placeholder="0" aria-label="Carga em quilos"> ${unidade(E)}</label><button data-a="kg" data-v="${E.p}" aria-label="Mais ${R.num(E.p)} quilos">+</button></div>` : ''}
    <div class="passo"><button data-a="rep" data-v="-${pr}" aria-label="Menos ${pr}">−</button><label><input id="irep" inputmode="numeric" autocomplete="off" value="${reps}" aria-label="${seg ? 'Segundos' : 'Repetições'}"> ${seg ? 'seg' : 'reps'}</label><button data-a="rep" data-v="${pr}" aria-label="Mais ${pr}">+</button></div>
    <div class="linkis"><button class="lk" data-a="ver" data-v="${e}">Como fazer</button><button class="lk" data-a="trocar" data-v="${p.t}-${l}">Trocar</button><button class="lk" data-a="pular">Pular</button></div></div></div>`;
  }).join('');
  const prox = p.l < 2 ? EX[exs[p.l+1]].n : p.v < z.voltas-1 || p.t < T.tri.length-1 ? 'descanso' : 'fim do treino';
  return `<div class="sessao"><div class="sbar"><span><span class="gr">Trinca ${p.t+1} de ${T.tri.length}</span><br>Volta ${p.v+1} de ${z.voltas}, <span id="crono"></span></span><span class="linkis">${z.log.length ? '<button class="lk" data-a="desfazer">Desfazer</button>' : ''}<button class="lk" data-a="sair">Sair</button></span></div>
  <div class="sraias">${linhas}</div><div class="m" style="padding-top:14px"><button class="bt duas" data-a="feita">Série feita<small>A seguir: ${prox}</small></button></div></div>`;
}
function telaDescanso(p, T) {
  const X = T.tri[p.t], z = M.S.sessao, e = EX[z.troca[`${p.t}-0`] || X.ex[0]];
  return `<div class="descanso"><div class="sbar"><span class="gr">Descanso</span><button class="lk" data-a="desfazer">Desfazer última</button></div>
  <div style="padding:0 12px">${pista(0, '', '', '', 'Cronômetro de descanso')}</div>
  <div class="m"><p>${p.v === 0 ? `Próxima trinca: ${X.onde.toLowerCase()}` : `Volta ${p.v+1} de ${z.voltas}`}</p><h2 style="margin-top:6px">${e.n}</h2></div>
  <div class="m"><div class="dupla" style="margin-bottom:10px"><button class="bt vaz" data-a="mais" data-v="-15">−15 s</button><button class="bt vaz" data-a="mais" data-v="15">+15 s</button></div><button class="bt" data-a="voltar">Começar agora</button></div></div>`;
}

// ---------- corrida ----------
export function telaCorrida() {
  const S = M.S, s = ag(hoje()).semana, seg = R.segunda(hoje()), dom = R.somaDias(seg, 6);
  const ds = [0,1,2,3,4,5,6].map(i => R.somaDias(seg, i)).filter(d => ag(d).corrida), tot = w => w.q.km + w.l.km + w.g.km;
  const feito = S.corridas.filter(c => c.d>=seg && c.d<=dom).reduce((x,c) => x+c.km, 0), max = Math.max(...SEMANAS.map(tot));
  const c = ds.find(d => !corridaFeita(d) && d >= hoje()) || ds.at(-1), a = c && ag(c).corrida;
  return `<h1 class="m">Corrida</h1><p class="m sub">${s.rotulo}: ${R.num(tot(s))} km no plano${feito ? `, ${R.num(feito)} km feitos` : ''}.</p>
  ${a ? `<div class="peito" style="margin-top:22px"><div class="par"><span><strong>${c===hoje() ? 'Hoje' : DIAS[R.data(c).getDay()]}</strong><br>${a.n}</span><span class="gigante">${R.num(a.km)}<small> km</small></span></div>
    ${a.p ? `<ol>${a.p.map(x => `<li>${x}</li>`).join('')}</ol>` : `<p style="margin-top:14px">${RITMOS[a.r].d}${a.x ? ` ${a.x}.` : ''}</p>`}
    <p style="margin:12px 0 16px"><strong>${RITMOS[a.r].n}: ${faixaRitmo(a.r)} por km</strong></p><button class="bt esc" data-a="regcorrida" data-v="${c}">${corridaFeita(c) ? 'Ver registro' : 'Registrar corrida'}</button></div>` : ''}
  <div class="m" style="margin-top:8px"><button class="lk" data-a="regcorrida" data-v="">Registrar outra corrida</button></div>
  <section class="sec"><h2 class="m">Seus ritmos</h2>${Object.values(RITMOS).map(r => `<div class="rit"><b>${r.n}</b><b>${r.f.map(R.ritmo).join(' – ')}</b><p>${r.d}</p></div>`).join('')}
  <p class="m sub">Um 5 km em 28 min aponta para cerca de 58 min nos 10 km. Se o seu sai em 1h08, falta resistência, não velocidade. Meta realista para a prova: entre 1h e 1h03.</p></section>
  <section class="sec"><h2 class="m">Até a prova</h2><div style="border-top:1px solid rgb(255 255 255/.35)">${SEMANAS.map((w, i) => `<div class="lin ${s.w===i+1 ? 'agora' : ''}"><span class="gr">${i+1}</span><span>${w.q.n}<small>${R.num(w.q.km)} + ${R.num(w.l.km)} + ${w.g.prova ? 'prova' : R.num(w.g.km)}</small><div class="barra"><i style="width:${tot(w)/max*100}%"></i></div></span><span class="km">${R.num(tot(w))} km</span></div>`).join('')}</div></section>
  ${S.corridas.length ? `<section class="sec"><h2 class="m">Suas corridas</h2>${S.corridas.slice(-8).reverse().map(x => `<button class="lin" style="grid-template-columns:60px 1fr auto" data-a="regcorrida" data-v="${x.d}"><span>${dataCurta(x.d)}</span><span>${R.num(x.km,2)} km em ${R.tempo(x.seg)}</span><span class="km">${R.ritmo(x.seg/x.km)}/km</span></button>`).join('')}</section>` : ''}`;
}

// ---------- comida ----------
export function telaComida() {
  const d = ui.dia, pf = perfil(d), P = PLANOS[M.S.plano], reg = verDia(d), tot = Object.keys(REF).map(r => prato(d, r)), sm = k => tot.reduce((x,p) => x+p[k], 0);
  const tipo = { descanso:'dia de descanso', treino:'dia de treino', longo:'dia de longão' }[pf];
  return `<h1 class="m">Comida</h1>
  <div class="planos">${Object.entries(PLANOS).map(([k,x]) => `<button data-a="plano" data-v="${k}" aria-pressed="${k===M.S.plano}">${x.n}</button>`).join('')}</div>
  <p class="m" style="margin-top:16px"><strong>${P.def}.</strong> ${P.txt}</p>
  <div class="peito" style="margin-top:20px"><div class="par"><span>${d===hoje() ? 'Hoje' : dataCurta(d)}${tipo ? `, ${tipo}` : ''}</span><span class="gigante">${R.num(sm('kcal'),0)}<small> kcal</small></span></div>
  <div class="macros">${[['p','proteína'],['c','carboidrato'],['g','gordura']].map(([k,n]) => `<span><b class="gr">${R.num(sm(k),0)} g</b>${n}</span>`).join('')}</div></div>
  <div style="margin-top:26px">${Object.keys(REF).map((r, i) => { const p = tot[i]; return `<section class="ref" id="r-${r}"><div class="cab"><div><p>${REF[r]}, ${R.num(p.kcal,0)} kcal</p><h2 style="font-size:30px;margin-top:3px">${p.n}</h2></div>${marcar(reg.ref[r], 'ref', r, 'Comi: '+REF[r])}</div>
  <ul>${p.itens.map(x => { const livre = x.m==='à vontade'; return `<li><span>${x.n}${livre ? '' : `<small>${x.m}</small>`}</span><b>${livre ? 'à vontade' : R.num(x.g)+' g'}</b></li>`; }).join('')}</ul><button class="lk" data-a="opcoes" data-v="${r}">Trocar refeição</button></section>`; }).join('')}</div>
  <p class="m sub">Pesos do alimento já pronto. O azeite é para usar por cima; se refogar com óleo, desconte daqui.</p>
  <section class="sec m"><h2>Encaixe no dia</h2><p>Vai treinar ao meio-dia e só comeu às 7h? Deixe a fruta do café para as 11h. Quando correr à noite, faça o lanche de 2 a 3 horas antes. Água: uns 3 litros, e mais nos dias de corrida.</p></section>
  <section class="sec" id="r-suplementos"><h2 class="m">Suplementos</h2>${SUPLEMENTOS.map(x => `<div class="ref"><div class="cab"><div><h3>${x.n}</h3><p style="margin-top:4px"><strong>${x.v}.</strong> ${x.q}.</p></div>${marcar(reg.sup[x.id], 'sup', x.id, 'Tomei '+x.n)}</div><p style="margin-top:6px;font-size:15px">${x.d}</p></div>`).join('')}</section>`;
}

// ---------- evolução ----------
export function telaEvolucao() {
  const S = M.S, t = R.tendencia(S.pesos, hoje()), c = R.conselho(S.plano, t), ult = R.mediaMovel(S.pesos).at(-1);
  const exs = [...new Set(S.treinos.flatMap(x => x.log.filter(y => y.kg && y.reps).map(y => y.ex)))], e = exs.includes(ui.ex) ? ui.ex : exs[0];
  return `<h1 class="m">Evolução</h1><p class="m sub">${ult ? `Média da semana: ${R.num(ult.kg)} kg. Treinos registrados: ${S.treinos.length}. Corrida: ${R.num(S.corridas.reduce((a,x)=>a+x.km,0))} km.` : 'Pese-se hoje para ter o ponto de partida.'}</p>
  <div class="claro">
  <section class="bloco"><h2>Peso e cintura</h2><form class="reg" data-f="peso"><label class="campo">Peso (kg)<input name="kg" inputmode="decimal" autocomplete="off" placeholder="${ult ? R.num(S.pesos.at(-1).kg) : '0,0'}"></label><label class="campo">Cintura (cm)<input name="cm" inputmode="decimal" autocomplete="off" placeholder="${S.cinturas.length ? R.num(S.cinturas.at(-1).cm) : 'opcional'}"></label><button class="bt esc" style="width:auto;min-height:52px">Salvar</button></form>
  <p class="peq">Pese-se 3 vezes por semana. Meça a cintura na altura do umbigo, uma vez por semana: ela mostra a gordura indo embora mesmo quando o peso para.</p>
  ${S.pesos.length > 1 ? '<h3 class="tg">Peso em kg, média de 7 dias</h3><svg class="graf" id="gpeso"></svg>' : ''}
  <div class="nota">${c ? `<strong>${t<0 ? `Perdendo ${R.num(-t,2)} kg por semana.` : `Ganhando ${R.num(t,2)} kg por semana.`}</strong> ${c.txt}` : 'Com 2 semanas e pelo menos 4 pesagens, digo aqui se vale ajustar a comida.'}</div>
  ${S.cinturas.length > 1 ? '<h3 class="tg">Cintura em cm</h3><svg class="graf" id="gcint"></svg>' : ''}</section>
  ${e ? `<section class="bloco"><h2>Carga</h2><label class="campo">Exercício<select data-c="ex">${exs.map(x => `<option value="${x}" ${x===e ? 'selected' : ''}>${EX[x].n}</option>`).join('')}</select></label><svg class="graf" id="gcarga" data-ex="${e}" style="margin-top:12px"></svg><p class="peq">Maior carga de cada treino, em kg${EX[e].u==='hal' ? ' por halter' : ''}.</p></section>` : ''}
  ${S.treinos.length ? `<section class="bloco"><h2>Treinos feitos</h2>${S.treinos.slice(-8).reverse().map(x => `<div class="hist"><span><strong>${TREINOS[x.t].n}</strong>, ${dataCurta(x.d)}, ${minutos(x)} min</span><button class="lk" data-a="apagartreino" data-v="${+x.id}">Apagar</button></div>`).join('')}</section>` : ''}
  <section class="bloco"><h2>Ajustes</h2><div style="display:grid;gap:14px"><label class="campo">Data da prova<input type="date" data-c="prova" value="${esc(S.prova)}"></label><label class="campo">Dia do longão<select data-c="longo"><option value="6" ${S.longo===6 ? 'selected' : ''}>Sábado</option><option value="0" ${S.longo===0 ? 'selected' : ''}>Domingo</option></select></label></div></section>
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
