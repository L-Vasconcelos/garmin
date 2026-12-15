// Navegação, sessão de treino e ações dos botões.
import { EX, TREINOS } from './dados-treino.js';
import { CARDAPIO } from './dados-dieta.js';
import * as R from './regras.js';
import { M, VAZIO, ui, $, esc, ABAS, REF, salvar, hoje, dataCurta, ic, doDia, ag, perfil, prato, corridaFeita, avisar, folha, fechar, porMarca, grafico,
  telaHoje, telaTreino, telaSessao, telaCorrida, telaComida, telaEvolucao } from './telas.js';

const TELAS = { hoje:telaHoje, treino:telaTreino, corrida:telaCorrida, comida:telaComida, evolucao:telaEvolucao };
const CORES = { pista:'#B5361C', grama:'#2B663B', agua:'#1D4C97' };

function desenhar(topo) {
  const S = M.S; if (ui.aba === 'sessao' && !S.sessao) ui.aba = 'treino';
  const foco = ui.aba === 'sessao', aba = foco ? 'treino' : ui.aba, tela = $('#tela');
  const at = document.activeElement?.closest?.('#tela [data-a], #abas [data-a]'), volta = at && [at.dataset.a, at.dataset.v || ''];
  document.body.classList.toggle('foco', foco);
  const campo = foco && S.sessao.desc ? 'grama' : ABAS[aba][1];
  document.body.dataset.campo = campo; $('meta[name=theme-color]').content = CORES[campo];
  tela.classList.toggle('papel', aba === 'evolucao');
  tela.innerHTML = foco ? telaSessao() : TELAS[aba]();
  $('#abas').innerHTML = `<div>${Object.entries(ABAS).map(([k,[n,,p]]) => `<button data-a="aba" data-v="${k}" ${k===aba ? 'aria-current="page"' : ''}>${ic(p)}${n}</button>`).join('')}</div>`;
  porMarca();
  if (aba === 'evolucao') {
    grafico('#gpeso', S.pesos.map(p => ({ d:p.d, y:p.kg })), R.mediaMovel(S.pesos).map(p => ({ d:p.d, y:p.kg })));
    grafico('#gcint', S.cinturas.map(p => ({ d:p.d, y:p.cm })));
    const gc = $('#gcarga');
    if (gc) grafico('#gcarga', S.treinos.map(x => ({ d:x.d, y:Math.max(0, ...x.log.filter(y => y.ex===gc.dataset.ex && y.reps).map(y => y.kg||0)) })).filter(x => x.y));
  }
  if (topo) scrollTo(0, 0);
  if (volta) [...document.querySelectorAll(`[data-a="${volta[0]}"]`)].find(b => (b.dataset.v || '') === volta[1])?.focus({ preventScroll:true });
  relogio();
}
const ir = (aba, topo = true) => { ui.aba = aba; desenhar(topo); };

// ---------- sessão: som, tela acesa e cronômetro ----------
let som, trava;
// "ambient" deixa a música tocando; o apito não sai com o iPhone no silencioso.
const ligarSom = () => { try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; som ||= new (window.AudioContext || window.webkitAudioContext)(); if (som.state !== 'running') som.resume(); } catch {} };
function apito() {
  if (!som) return;
  [0,.22,.44].forEach((q, i) => {
    const o = som.createOscillator(), g = som.createGain(), t = som.currentTime+q, dur = i===2 ? .45 : .16;
    o.frequency.value = i===2 ? 1320 : 880;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.4, t+.02); g.gain.exponentialRampToValueAtTime(.0001, t+dur);
    o.connect(g).connect(som.destination); o.start(t); o.stop(t+dur+.05);
  });
}
const acesa = async () => { try { if (ui.aba==='sessao' && navigator.wakeLock && document.visibilityState==='visible' && (!trava || trava.released)) trava = await navigator.wakeLock.request('screen'); } catch {} };
const apagar = () => { trava?.release?.().catch(() => {}); trava = null; };
function relogio() {
  const z = M.S.sessao; if (!z || ui.aba !== 'sessao') return;
  const c = $('#crono'); if (c) c.textContent = `${Math.floor((Date.now()-z.ini)/6e4)} min de treino`;
  if (!z.desc) return;
  const f = (z.desc.fim - Date.now())/1000, r = $('#rel'); if (!r) return;
  if (f <= 0) { if (f > -5) apito(); z.desc = null; salvar(); return desenhar(true); }
  const txt = R.ritmo(Math.ceil(f)); if (r.textContent !== txt) r.textContent = txt;
  porMarca(1 - f/z.desc.tot);
}
setInterval(relogio, 200);

function registrar(pulou) {
  const z = M.S.sessao, T = TREINOS[z.t], p = R.posicao(z.log.length, T.tri, z.voltas), ex = z.troca[`${p.t}-${p.l}`] || T.tri[p.t].ex[p.l];
  const kg = $('#ikg') ? R.lerNum($('#ikg').value) : null, reps = Math.round(R.lerNum($('#irep')?.value ?? '') ?? 0);
  if (!pulou && (reps < 1 || reps > 600)) return avisar('Coloque quantas repetições você fez, ou toque em Pular.');
  if (!pulou && kg !== null && (kg < 0 || kg > 1000)) return avisar('Confira a carga.');
  z.log.push({ t:p.t, l:p.l, ex, kg:pulou ? null : kg, reps:pulou ? 0 : reps }); z.kg = z.reps = null;
  const n = R.posicao(z.log.length, T.tri, z.voltas);
  if (n.fim) return terminar();
  if (n.l === 0) { const s = T.tri[p.t].desc; z.desc = { fim:Date.now()+s*1000, tot:s }; }
  salvar(); desenhar(true);
}
function terminar() {
  const S = M.S, z = S.sessao, log = z.log.filter(x => x.reps > 0); apagar();
  if (!log.length) { S.sessao = null; salvar(); return ir('treino'); }
  const maior = l => Math.max(0, ...l.map(x => x.kg || 0));
  const sobe = [...new Set(log.map(x => x.ex))].filter(e => { const u = R.ultimaVez(S.treinos, e); return u && maior(log.filter(x => x.ex===e)) > maior(u.s); });
  const x = { id:z.ini, d:R.iso(new Date(z.ini)), t:z.t, ini:z.ini, fim:Date.now(), log };
  S.treinos.push(x); S.sessao = null; ui.dia = hoje(); salvar(); ir('hoje');
  const ton = log.reduce((s, y) => s+(y.kg||0)*y.reps*(EX[y.ex].u==='hal' ? 2 : 1), 0);
  folha(`<h2>${TREINOS[x.t].n} feito</h2><p>Duração: ${Math.max(1, Math.round((x.fim-x.ini)/6e4))} min. Séries: ${log.length}${ton ? `. Carga total: ${R.num(ton,0)} kg` : ''}.</p>${sobe.length ? `<p><strong>Subiu carga em:</strong> ${sobe.map(e => EX[e].n.toLowerCase()).join(', ')}.</p>` : ''}<button class="bt esc" data-a="fechar">Fechar</button>`);
}

// ---------- corrida ----------
const formCorrida = d => {
  const c = d && corridaFeita(d), a = d && ag(d).corrida, dia = d && d <= hoje() ? d : hoje();
  folha(`<h2>${c ? 'Corrida de '+dataCurta(d) : 'Registrar corrida'}</h2><form data-f="corrida" style="display:grid;gap:14px"><label class="campo">Dia<input type="date" name="d" value="${dia}" max="${hoje()}" required></label><label class="campo">Distância (km)<input name="km" inputmode="decimal" autocomplete="off" value="${c ? R.num(c.km,2) : a ? R.num(a.km) : ''}" required></label><div class="dupla"><label class="campo">Minutos<input name="min" inputmode="numeric" autocomplete="off" value="${c ? Math.floor(c.seg/60) : ''}" required></label><label class="campo">Segundos<input name="seg" inputmode="numeric" autocomplete="off" value="${c ? c.seg%60 : ''}" placeholder="0"></label></div><button class="bt esc">Salvar</button>${c ? `<button type="button" class="lk" data-a="apagarcorrida" data-v="${d}">Apagar esta corrida</button>` : ''}</form>`);
};
const guardar = (l, x) => { const i = l.findIndex(y => y.d === x.d); if (i >= 0) l[i] = x; else { l.push(x); l.sort((a, b) => a.d < b.d ? -1 : 1); } };

// ---------- cópia de segurança ----------
let copia = null;
const dia = s => /^\d{4}-\d\d-\d\d$/.test(s), n = x => typeof x === 'number' && Number.isFinite(x);
function validar(x) {
  const ok = x && x.v === 1 && dia(x.prova) && ['pesos','cinturas','treinos','corridas'].every(k => Array.isArray(x[k]))
    && x.pesos.every(p => dia(p.d) && n(p.kg)) && x.cinturas.every(p => dia(p.d) && n(p.cm)) && x.corridas.every(c => dia(c.d) && n(c.km) && n(c.seg))
    && x.treinos.every(t => dia(t.d) && TREINOS[t.t] && n(t.id) && n(t.ini) && n(t.fim) && Array.isArray(t.log) && t.log.every(y => EX[y.ex] && n(y.reps) && (y.kg === null || n(y.kg))))
    && ['ideal','apertada','mediana'].includes(x.plano) && [0,6].includes(x.longo);
  if (!ok) throw new Error('cópia inválida');
  return { ...structuredClone(VAZIO), ...x, sessao:null };
}
async function exportar() {
  const f = new File([JSON.stringify(M.S)], `raia-${hoje()}.json`, { type:'application/json' });
  try {
    if (navigator.canShare?.({ files:[f] }) && matchMedia('(pointer:coarse)').matches) await navigator.share({ files:[f] });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
    M.S.backup = hoje(); salvar(); desenhar();
  } catch (e) { if (e.name !== 'AbortError') avisar('Não consegui salvar a cópia. Tente de novo.'); }
}

// ---------- ações ----------
const alternar = (g, v) => { const r = doDia(ui.dia); r[g][v] = !r[g][v]; if (g === 'ref' && r.ref[v]) r.opc[v] = prato(ui.dia, v).id; salvar(); desenhar(); };
const passo = (id, campo, v) => { const i = $(id), x = Math.max(0, (R.lerNum(i.value) ?? 0) + +v); i.value = R.num(x, 2); M.S.sessao[campo] = x; salvar(); };
const acoes = {
  fechar,
  aba:v => { if (v === 'hoje' || v === 'comida') ui.dia = hoje(); if (v === 'treino') ui.treino = null; ir(v); },
  dia:v => { ui.dia = v; desenhar(); },
  corridas:() => ir('corrida'),
  comida:v => { ir('comida'); if (v) $(`#r-${v}`)?.scrollIntoView(); },
  irpeso:() => { ir('evolucao'); $('[name=kg]')?.focus(); },
  vertreino:v => { ui.treino = v; ir('treino', ui.aba !== 'treino'); },
  ref:v => alternar('ref', v), sup:v => alternar('sup', v),
  supl:() => { const r = doDia(ui.dia), on = !(r.sup.creatina && r.sup.multi); ['creatina','multi','shot'].forEach(x => { r.sup[x] = on; }); salvar(); desenhar(); },
  plano:v => { M.S.plano = v; salvar(); desenhar(); },
  opcoes:v => folha(`<h2>${REF[v]}</h2><div>${CARDAPIO[v].map(o => { const p = R.refeicao(v, o.id, perfil(ui.dia)); return `<button class="op" data-a="escolher" data-v="${v}:${o.id}"><b>${o.n}</b><small>${R.num(p.kcal,0)} kcal, ${R.num(p.p,0)} g de proteína. ${p.itens.slice(0,3).map(x => x.n).join(', ')}</small></button>`; }).join('')}</div>`),
  escolher:v => { const [r, o] = v.split(':'); doDia(ui.dia).opc[r] = o; M.S.opc[r] = o; salvar(); fechar(); desenhar(); },
  ver:v => { const E = EX[v]; folha(`<h2>${E.n}</h2><p>${E.d}</p><p><strong>${E.r.join(' a ')} ${E.u==='s' ? 'segundos' : 'repetições'}.</strong> ${E.p ? `Fechou todas as séries em ${E.r[1]}? Suba ${R.num(E.p)} kg${E.u==='hal' ? ' em cada halter' : ''} na próxima.` : ''}</p><p>Aparelho ocupado? Troque por ${E.t.map(t => EX[t].n.toLowerCase()).join(' ou ')}.</p><a class="bt esc" style="text-decoration:none" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent('como fazer '+E.n+' execução correta')}">Ver vídeos no YouTube</a>`); },
  comecar:v => { ligarSom(); M.S.sessao = { t:v, ini:Date.now(), voltas:ag(hoje()).semana.v, log:[], troca:{}, desc:null, kg:null, reps:null }; salvar(); ir('sessao'); acesa(); },
  retomar:() => { ligarSom(); ir('sessao'); acesa(); },
  feita:() => { ligarSom(); registrar(false); acesa(); },
  pular:() => registrar(true),
  desfazer:() => { const z = M.S.sessao, u = z.log.pop(); z.desc = null; if (u) { z.kg = u.kg; z.reps = u.reps || null; } salvar(); desenhar(true); },
  voltar:() => { M.S.sessao.desc = null; salvar(); desenhar(true); },
  mais:v => { const q = M.S.sessao.desc; q.fim += v*1000; q.tot = Math.max(q.tot + +v, 1); salvar(); relogio(); },
  kg:v => passo('#ikg', 'kg', v), rep:v => passo('#irep', 'reps', v),
  trocar:v => { const z = M.S.sessao, [t, l] = v.split('-'), o = TREINOS[z.t].tri[t].ex[l], at = z.troca[v] || o, ops = [...new Set([o, ...EX[o].t, ...EX[at].t])].filter(x => x !== at); folha(`<h2>Trocar ${EX[at].n.toLowerCase()}</h2><div>${ops.map(x => `<button class="op" data-a="trocou" data-v="${v}:${x}"><b>${EX[x].n}</b><small>${EX[x].d}</small></button>`).join('')}</div>`); },
  trocou:v => { const z = M.S.sessao, [k, e] = v.split(':'); z.troca[k] = e; z.kg = z.reps = null; salvar(); fechar(); desenhar(); },
  sair:() => folha(`<h2>Sair do treino?</h2><button class="bt esc" data-a="pausar">Pausar e voltar depois</button>${M.S.sessao.log.some(x => x.reps) ? '<button class="bt vaz" data-a="encerrar">Encerrar e salvar o que fiz</button>' : ''}<button class="lk" data-a="descartar">Descartar este treino</button>`),
  pausar:() => { fechar(); apagar(); ui.dia = hoje(); ir('hoje'); },
  encerrar:() => { fechar(); terminar(); },
  descartar:() => { fechar(); apagar(); M.S.sessao = null; salvar(); ir('treino'); },
  regcorrida:v => formCorrida(v || (ui.aba === 'hoje' ? ui.dia : '')),
  apagarcorrida:v => { M.S.corridas = M.S.corridas.filter(x => x.d !== v); salvar(); fechar(); desenhar(); avisar('Corrida apagada.'); },
  apagartreino:v => folha(`<h2>Apagar este treino?</h2><p>As cargas registradas nele também somem.</p><button class="bt esc" data-a="apagartreinoja" data-v="${esc(v)}">Apagar treino</button><button class="bt vaz" data-a="fechar">Manter</button>`),
  apagartreinoja:v => { M.S.treinos = M.S.treinos.filter(x => x.id !== +v); salvar(); fechar(); desenhar(); avisar('Treino apagado.'); },
  exportar, importar:() => $('#arq').click(),
  restaurar:() => { M.S = copia; copia = null; salvar(); fechar(); desenhar(true); avisar('Cópia restaurada.'); },
};
document.addEventListener('click', e => {
  if (e.target === $('#folha')) return fechar();
  const b = e.target.closest('[data-a]'); if (b) acoes[b.dataset.a]?.(b.dataset.v || '');
});
document.addEventListener('input', e => {
  const z = M.S.sessao, k = { ikg:'kg', irep:'reps' }[e.target.id]; if (z && k) { z[k] = R.lerNum(e.target.value); salvar(); }
});
document.addEventListener('focusin', e => { if (e.target.matches?.('.passo input')) e.target.select(); });
document.addEventListener('change', async e => {
  const t = e.target, c = t.dataset.c;
  if (c === 'ex') { ui.ex = t.value; desenhar(); }
  if (c === 'longo') { M.S.longo = +t.value; salvar(); desenhar(); }
  if (c === 'prova' && dia(t.value)) { M.S.prova = t.value; salvar(); avisar(`Plano refeito para a prova em ${dataCurta(M.S.prova)}.`); }
  if (t.id === 'arq' && t.files[0]) {
    try {
      copia = validar(JSON.parse(await t.files[0].text()));
      folha(`<h2>Restaurar esta cópia?</h2><p>Treinos: ${copia.treinos.length}. Corridas: ${copia.corridas.length}. Pesagens: ${copia.pesos.length}. Tudo o que está no app agora será substituído.</p><button class="bt esc" data-a="restaurar">Restaurar</button><button class="bt vaz" data-a="fechar">Cancelar</button>`);
    } catch { avisar('Esse arquivo não é uma cópia do Raia.'); }
    t.value = '';
  }
});
document.addEventListener('submit', e => {
  e.preventDefault(); const f = new FormData(e.target), v = k => R.lerNum(f.get(k) || '');
  if (e.target.dataset.f === 'peso') {
    const kg = v('kg'), cm = v('cm');
    if (kg === null && cm === null) return avisar('Preencha o peso ou a cintura.');
    if (kg !== null && (kg < 35 || kg > 250)) return avisar('Confira o peso: use quilos, como 80,5.');
    if (cm !== null && (cm < 50 || cm > 200)) return avisar('Confira a cintura: use centímetros, como 90.');
    if (kg !== null) guardar(M.S.pesos, { d:hoje(), kg }); if (cm !== null) guardar(M.S.cinturas, { d:hoje(), cm });
    document.activeElement?.blur(); salvar(); desenhar(); avisar('Salvo.');
  }
  if (e.target.dataset.f === 'corrida') {
    const km = v('km'), seg = (v('min')||0)*60 + (v('seg')||0), d = f.get('d');
    if (!km || km <= 0 || km > 100) return erroFolha('Confira a distância.');
    if (seg/km < 150 || seg/km > 1200) return erroFolha('Confira o tempo: o ritmo ficou fora do possível.');
    if (!dia(d) || d > hoje()) return erroFolha('Escolha um dia que já passou.');
    guardar(M.S.corridas, { d, km, seg:Math.round(seg) }); salvar(); fechar(); desenhar(); avisar(`${R.num(km,2)} km a ${R.ritmo(seg/km)} por km.`);
  }
});
// O aviso comum fica atrás da folha aberta, então o erro do formulário aparece dentro dela.
function erroFolha(t) { let p = $('#folha .erro'); if (!p) { p = document.createElement('p'); p.className = 'erro'; p.setAttribute('role', 'alert'); $('#folha form').prepend(p); } p.textContent = t; }

let diaAtual = hoje();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  acesa(); if (hoje() !== diaAtual) { diaAtual = ui.dia = hoje(); desenhar(); } relogio();
});
let largura = innerWidth;
addEventListener('resize', () => { if (innerWidth !== largura) { largura = innerWidth; if (ui.aba === 'evolucao') desenhar(); } });

desenhar();
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
