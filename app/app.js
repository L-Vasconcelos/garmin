// Navegação, sessão de treino e ações dos botões.
import { C, EX, TREINOS, CARDAPIO, SUPLEMENTOS, SEMCONTA, aplicar, opcoesTroca, encaixar, faixaTxt, nomeTreino } from './plano.js';
import * as R from './regras.js';
import { propor, Recusa } from './ajustes.js';
import { telaAjustar, telaGarmin, telaPerfil, acoesAjuste, enviarAjuste, colarDepois, buscarSozinho } from './telas-ajustar.js';
import { validar } from './copia.js';
import { tirar, ateAgora } from './garmin.js';
import { M, ligada, ilegivel, ESTRAGADA, estragada, recarregar, ajustar, daSessao, ui, $, esc, ABAS, REF, salvar, hoje, dataCurta, ic, doDia, ag, diasEm, perfil, prato, corridaFeita, corridaDo, seriesHoje, avisar, folha, fechar, encher,
  telaHoje, telaSemana, telaTreino, telaSessao, telaCorrida, telaComida, telaEvolucao, telaEstudos } from './telas.js';

const TELAS = { hoje:telaHoje, semana:telaSemana, comida:telaComida, evolucao:telaEvolucao, treino:telaTreino, corrida:telaCorrida, estudos:telaEstudos, garmin:telaGarmin, ajustar:telaAjustar, perfil:telaPerfil };
const FUNDO = '#E9ECEE', AZUL = '#2340C7';

// Na sessão, os botões mudam de função no mesmo lugar da tela. Logo depois de cada troca, um segundo toque não vale.
let trocou = 0; const RAPIDO = ['feita','pular','voltar','semcarga'];
function desenhar(topo) {
  if (ui.aba === 'sessao') trocou = performance.now();
  const S = M.S; if (ui.aba === 'sessao' && !S.sessao) ui.aba = 'treino';
  // Nas telas de dentro, a aba marcada é a de onde a pessoa veio. Perfil e treino aberto ocupam a tela toda.
  const foco = ['sessao','perfil'].includes(ui.aba), descansa = ui.aba === 'sessao' && !!S.sessao.desc, tela = $('#tela'), aba = ABAS[ui.aba] ? ui.aba : ui.de;
  const at = document.activeElement?.closest?.('#tela [data-a], #abas [data-a]'), volta = at && [at.dataset.a, at.dataset.v || ''];
  document.body.classList.toggle('foco', foco); document.body.classList.toggle('azul', descansa);
  $('meta[name=theme-color]').content = descansa ? AZUL : FUNDO;
  tela.innerHTML = TELAS[ui.aba]?.() ?? telaSessao();
  $('#abas').innerHTML = `<div>${Object.entries(ABAS).map(([k,[n,p]]) => `<button data-a="aba" data-v="${k}" ${k===aba ? 'aria-current="page"' : ''}><span>${ic(p)}</span>${n}</button>`).join('')}</div>`;
  if (topo) scrollTo(0, 0);
  // O botão tocado pode ter sumido com a troca de conteúdo: aí o foco vai para o começo da tela, e não se perde.
  if (volta) ([...document.querySelectorAll(`#tela [data-a="${volta[0]}"], #abas [data-a="${volta[0]}"]`)].find(b => (b.dataset.v || '') === volta[1]) || tela).focus({ preventScroll:true });
  relogio();
}
const ir = (aba, topo = true) => { if (!ABAS[aba] && ABAS[ui.aba]) ui.de = ui.aba; ui.aba = aba; desenhar(topo); };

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
  encher(1 - f/z.desc.tot);
}
setInterval(relogio, 200);

// Treino parado há mais de 6 horas: o tempo parado não conta, e o que vier depois é de hoje.
// Treino aberto em versão antiga não tem a hora da última série: estima 2 minutos por série.
const LONGE = 6*36e5, ultima = z => z.ult || z.ini + z.log.length*12e4, parado = z => Date.now() - ultima(z) > LONGE;
const acordar = z => { if (parado(z)) { z.ini += Date.now() - ultima(z); z.desc = null; } z.ult = Date.now(); };
const outroDia = () => parado(M.S.sessao) && M.S.sessao.log.some(x => x.reps);
const vez = z => R.posicao(z.log, daSessao(z).tri, z.voltas, z.sep);
function registrar(pulou, semCarga) {
  const z = M.S.sessao, T = daSessao(z), p = vez(z), ex = z.troca[`${p.t}-${p.l}`] || T.tri[p.t].ex[p.l];
  const kg = $('#ikg') ? R.lerNum($('#ikg').value) : null, reps = Math.round(R.lerNum($('#irep')?.value ?? '') ?? 0);
  if (!pulou && (reps < 1 || reps > 600)) return avisar('Coloque quantas repetições você fez, ou toque em Pular.');
  if (!pulou && kg !== null && (kg < 0 || kg > 1000)) return avisar('Confira a carga.');
  // Só quem escolheu anotar o peso tem o campo. Sem carga, a série não entra na Evolução: pergunta uma vez por exercício em cada treino.
  if (!pulou && !semCarga && $('#ikg') && !kg && !z.log.some(x => x.ex === ex && x.reps && !x.kg)) { trocou = performance.now(); return folha(`<h2>Salvar sem carga?</h2><p>Sem a carga, esta série de ${EX[ex].n.toLowerCase()} não conta na Evolução nem ajuda a sugerir o peso do próximo treino.</p><button class="bt" data-a="porcarga">Colocar a carga</button><button class="bt vaz" data-a="semcarga" data-v="${z.log.length}">Salvar sem carga</button>`); }
  z.log.push({ t:p.t, l:p.l, ex, kg:pulou ? null : kg, reps:pulou ? 0 : reps }); z.kg = z.reps = null; acordar(z);
  const n = vez(z);
  if (n.fim) return terminar();
  if (R.pedeDescanso(z.log, p, n, z.sep)) { const s = T.tri[p.t].desc; z.desc = { fim:Date.now()+s*1000, tot:s, um:!z.descansou }; z.descansou = true; }
  salvar(); desenhar(true);
}
function terminar() {
  const S = M.S, z = S.sessao, log = z.log.filter(x => x.reps > 0); apagar();
  if (!log.length) { S.sessao = null; salvar(); return ir('treino'); }
  const maior = l => Math.max(0, ...l.map(x => x.kg || 0));
  // Só fala de carga para quem anota, e "subiu" compara com a última vez em que ela foi anotada.
  const sobe = !C.carga ? [] : [...new Set(log.map(x => x.ex))].filter(e => { const u = R.ultimaVez(S.treinos, e, true); return u && maior(log.filter(x => x.ex===e)) > maior(u.s); });
  const x = { id:z.ini, d:R.iso(new Date(z.ini)), t:z.t, ini:z.ini, fim:parado(z) ? ultima(z) : Date.now(), log };
  S.treinos.push(x); S.sessao = null; ui.dia = hoje(); const ok = salvar(); ir('hoje');
  const ton = !C.carga ? 0 : log.reduce((s, y) => s+(y.kg||0)*y.reps*(EX[y.ex].u==='hal' ? 2 : 1), 0);
  folha(`<h2>${nomeTreino(x.t)} feita</h2>${ok ? '' : '<p class="erro" role="alert">Não foi salvo: ao fechar o app, este treino se perde. Libere espaço no iPhone antes de fechar.</p>'}<p>Duração: ${Math.max(1, Math.round((x.fim-x.ini)/6e4))} min. Séries: ${log.length}${ton ? `. Carga total: ${R.num(ton,0)} kg` : ''}.</p>${sobe.length ? `<p><strong>Subiu carga em:</strong> ${sobe.map(e => EX[e].n.toLowerCase()).join(', ')}.</p>` : ''}<button class="bt" data-a="fechar">Fechar</button>`);
}

// ---------- corrida ----------
const formCorrida = d => {
  const c = d && corridaFeita(d), a = d && corridaDo(d), dia = d && d <= hoje() ? d : hoje();
  folha(`<h2>${c ? 'Corrida de '+dataCurta(d) : 'Registrar corrida'}</h2><form data-f="corrida" style="display:grid;gap:14px"><input type="hidden" name="de" value="${c ? d : ''}"><label class="campo">Dia<input type="date" name="d" value="${dia}" max="${hoje()}" required></label><label class="campo">Distância (km)<input name="km" inputmode="decimal" autocomplete="off" value="${c ? R.num(c.km,2) : a ? R.num(a.km) : ''}" required></label><div class="dupla"><label class="campo">Minutos<input name="min" inputmode="numeric" autocomplete="off" value="${c ? Math.floor(c.seg/60) : ''}" required></label><label class="campo">Segundos<input name="seg" inputmode="numeric" autocomplete="off" value="${c ? c.seg%60 : ''}" placeholder="0"></label></div><button class="bt">Salvar</button>${c ? `<button type="button" class="lk" data-a="apagarcorrida" data-v="${d}">Apagar esta corrida</button>` : ''}</form>`);
};
// de: dia do registro que está sendo corrigido. Mudar a data move a corrida, sem deixar uma cópia no dia antigo.
let pendente = null;
// Corrida do relógio que a pessoa corrigiu ou trocou: o registro do dia passa a ser o dela, e a busca não põe nada no lugar.
function gravarCorrida({ nova, de }) {
  for (const x of [de, nova.d]) if (corridaFeita(x)?.ini) tirar(M.S, 'c', ateAgora(x));
  if (de && de !== nova.d) M.S.corridas = M.S.corridas.filter(x => x.d !== de);
  guardar(M.S.corridas, nova); pendente = null; salvar(); fechar(); desenhar(); avisar(`${R.num(nova.km,2)} km a ${R.ritmo(nova.seg/nova.km)} por km.`);
}
const guardar = (l, x) => { const i = l.findIndex(y => y.d === x.d); if (i >= 0) l[i] = x; else { l.push(x); l.sort((a, b) => a.d < b.d ? -1 : 1); } };

// ---------- cópia de segurança ----------
let copia = null;
const dia = s => /^\d{4}-\d\d-\d\d$/.test(s);
async function exportar(cru) {
  const f = new File([cru || JSON.stringify(M.S)], `treino-hibrido-${cru ? 'original-' : ''}${hoje()}.json`, { type:'application/json' });
  try {
    if (navigator.canShare?.({ files:[f] }) && matchMedia('(pointer:coarse)').matches) await navigator.share({ files:[f] });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
    if (cru) return; M.S.backup = hoje(); salvar(); desenhar();
  } catch (e) { if (e.name !== 'AbortError') avisar('Não consegui salvar a cópia. Tente de novo.'); }
}

// ---------- ações ----------
const alternar = (g, v) => { const r = doDia(ui.dia); r[g][v] = !r[g][v]; if (g === 'ref' && r.ref[v]) r.opc[v] = prato(ui.dia, v).id; salvar(); desenhar(); };
const passo = (id, campo, v) => { const i = $(id), x = Math.max(0, (R.lerNum(i.value) ?? 0) + +v); i.value = R.num(x, 2); M.S.sessao[campo] = x; salvar(); };
const onde = e => ui.aba === 'treino' && TREINOS[ui.mostrado]?.tri.some(x => x.ex.includes(e)) ? ui.mostrado : null;
const comecar = (v, tempo) => { ligarSom(); const s = seriesHoje(), t = structuredClone(TREINOS[v].tri); M.S.sessao = { t:v, ini:Date.now(), voltas:s, tri:tempo ? encaixar(t, tempo, s).map((x, i) => ({ ...x, dv:Math.min(x.dv || 0, t[i].dv || 0) })) : t, log:[], troca:{}, desc:null, kg:null, reps:null }; salvar(); fechar(); ir('sessao'); acesa(); };
const acoes = {
  ...acoesAjuste,
  fechar,
  aba:v => { ui.dia = hoje(); ui.prox = null; ui.ponto = {}; ir(v); },
  voltaraba:() => ir(ui.de),
  dia:v => { ui.dia = v; desenhar(); },
  prox:v => { ui.prox = !!v; desenhar(true); },
  longa:v => { try { if (C.dias.g !== +v || diasEm(R.somaDias(hoje(), ui.prox ? 7 : 0)).g !== +v) ajustar(propor(C, [{ op:'mover', p:{ item:'g', dia:+v } }], hoje()).c, `Corrida longa no ${+v ? 'sábado' : 'domingo'}`); desenhar(); } catch (e) { if (!(e instanceof Recusa)) throw e; avisar(e.message); } },
  vercorrida:v => { ui.corrida = v || null; ui.todas = false; ir('corrida'); },
  todascorridas:() => { ui.todas = true; desenhar(); },
  estudos:() => ir('estudos'), garmin:() => ir('garmin'),
  vertreino:v => { ui.treino = v; ir('treino', ui.aba !== 'treino'); },
  ponto:v => { const [k, i] = v.split(':'); ui.ponto[k] = +i; desenhar(); },
  verex:v => { ui.ex = ui.ex === v ? null : v; delete ui.ponto.carga; desenhar(); },
  medir:v => { const p = M.S.pesos.at(-1), c = M.S.cinturas.at(-1), kg = `<label class="campo">Peso (kg)<input name="kg" inputmode="decimal" autocomplete="off" placeholder="${p ? R.num(p.kg) : '0,0'}"></label>`, cm = `<label class="campo">Cintura (cm)<input name="cm" inputmode="decimal" autocomplete="off" placeholder="${c ? R.num(c.cm) : '0,0'}"></label>`; folha(`<h2>${v === 'cm' ? 'Medir cintura' : 'Registrar peso'}</h2><p>${v === 'cm' ? 'Na altura do umbigo, sem apertar a fita.' : 'Em jejum, depois do banheiro.'} Preencha só o que mediu.</p><form data-f="peso" class="fo">${v === 'cm' ? cm+kg : kg+cm}<button class="bt">Salvar</button></form>`); },
  ref:v => alternar('ref', v), sup:v => alternar('sup', v),
  supl:() => { const r = doDia(ui.dia), l = SUPLEMENTOS.filter(x => x.id !== 'arginina').map(x => x.id), on = !l.every(x => r.sup[x]); l.forEach(x => { r.sup[x] = on; }); salvar(); desenhar(); },
  plano:v => { try { if (v !== C.plano) ajustar(propor(C, [{ op:'dieta', p:{ plano:v } }], hoje()).c, `Dieta ${v}`); desenhar(); } catch (e) { if (!(e instanceof Recusa)) throw e; avisar(e.message); } },
  opcoes:v => folha(`<h2>${REF[v]}</h2><div>${CARDAPIO[v].map(o => { const p = R.refeicao(v, o.id, perfil(ui.dia)); return `<button class="op" data-a="escolher" data-v="${v}:${o.id}"><b>${o.n}</b><small>${SEMCONTA ? '' : `${R.num(p.kcal,0)} kcal, ${R.num(p.p,0)} g de proteína. `}${p.itens.slice(0,3).map(x => x.n).join(', ')}</small></button>`; }).join('')}</div>`),
  escolher:v => { const [r, o] = v.split(':'); doDia(ui.dia).opc[r] = o; M.S.opc[r] = o; salvar(); fechar(); desenhar(); },
  ver:v => { const E = EX[v]; folha(`<h2>${E.n}</h2><p>${E.d}</p><p><strong>${faixaTxt(E)} ${E.u==='s' ? 'segundos' : 'repetições'}${E.uni ? ` por ${E.uni}` : ''}.</strong> ${!E.p ? '' : C.carga ? `Fechou todas as séries em ${E.r[1]}? Suba ${R.num(E.p)} kg${E.u==='hal' ? ' em cada halter' : ''} na próxima.` : `Quando ${E.r[1]} ficar fácil em todas as séries, pegue um pouco mais de peso.`}</p>${M.S.sessao && ui.aba === 'sessao' ? '' : `<div class="dupla">${onde(v) ? `<button class="bt" data-a="trocarplano" data-v="${onde(v)}:${v}">Trocar no plano</button>` : ''}<button class="bt vaz" data-a="faixa" data-v="${v}">Mudar repetições</button></div>`}<a class="lk" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent('como fazer '+E.n+' execução correta')}">Ver vídeos no YouTube</a>`); },
  comecar:v => comecar(v),
  pouco:v => folha(`<h2>Quanto tempo você tem?</h2><p>Encurto só o treino de hoje: primeiro o descanso, depois as séries do fim. O exercício mais importante fica.</p><div class="dupla">${[20,25,30,35].map(m => `<button class="bt vaz" data-a="comecarcurto" data-v="${v}:${m}">${m} minutos</button>`).join('')}</div>`),
  comecarcurto:v => { const [t, m] = v.split(':'); if (M.S.sessao) return fechar(), avisar('Termine ou descarte o treino aberto antes.'); comecar(t, +m); },
  retomar:() => { const z = M.S.sessao, n = z.log.filter(x => x.reps).length; if (!parado(z) || !n) return acoes.retomarja(); const d = dataCurta(R.iso(new Date(z.ini))); folha(`<h2>Treino aberto desde ${d}</h2><p>${nomeTreino(z.t)}, com ${n} ${n > 1 ? 'séries feitas' : 'série feita'}.</p><button class="bt" data-a="retomarja">Continuar hoje</button><button class="bt vaz" data-a="encerrar">Salvar como feito em ${d}</button><button class="lk" data-a="descartar">Descartar</button>`); },
  retomarja:() => { ligarSom(); acordar(M.S.sessao); salvar(); fechar(); ir('sessao'); acesa(); },
  // App reaberto na tela do treino em outro dia: pergunta antes de gravar a série de ontem como de hoje.
  feita:() => { if (outroDia()) return acoes.retomar(); ligarSom(); registrar(false); acesa(); },
  pular:() => outroDia() ? acoes.retomar() : registrar(true),
  porcarga:() => { fechar(); $('#ikg')?.focus(); },
  semcarga:v => { fechar(); if (M.S.sessao?.log.length !== +v) return desenhar(); if (outroDia()) return acoes.retomar(); registrar(false, true); },
  // A série desfeita volta a ser a da vez, mesmo que a ordem do bloco tenha mudado depois dela.
  desfazer:() => { const z = M.S.sessao, u = z.log.pop(), certa = () => { const p = vez(z); return p.t === u.t && p.l === u.l; }; z.desc = null; if (u) { z.kg = u.kg ?? (u.reps ? '' : null); z.reps = u.reps || null; if (z.sep && !certa()) { delete z.sep[u.t]; if (!certa()) z.sep[u.t] = u.l; } } salvar(); desenhar(true); },
  // Aparelho ocupado: o bloco passa a ser feito um exercício de cada vez, começando pelo que estiver livre.
  ocupado:() => {
    const z = M.S.sessao, X = daSessao(z).tri, p = vez(z), nome = l => EX[z.troca[`${p.t}-${l}`] || X[p.t].ex[l]].n, falta = X[p.t].ex.map((_, l) => p.de - z.log.filter(x => x.t === p.t && x.l === l).length);
    folha(`<h2>Aparelho ocupado?</h2><p>Faça um exercício de cada vez nesta seção, com descanso depois de cada série. Qual vai primeiro?</p><div>${falta.map((n, l) => n > 0 ? `<button class="op" data-a="umporvez" data-v="${p.t}:${l}"><b>${nome(l)}</b><small>${n > 1 ? `Faltam ${n} séries` : 'Falta 1 série'}</small></button>` : '').join('')}</div>${z.sep?.[p.t] != null ? `<button class="bt vaz" data-a="umporvez" data-v="${p.t}:">Voltar a alternar</button>` : ''}`);
  },
  umporvez:v => { const z = M.S.sessao, [t, l] = v.split(':'), a = vez(z).l; z.sep ||= {}; if (l === '') delete z.sep[t]; else z.sep[t] = +l; if (vez(z).l !== a) z.kg = z.reps = null; salvar(); fechar(); desenhar(); },
  voltar:() => { M.S.sessao.desc = null; salvar(); desenhar(true); },
  mais:v => { const q = M.S.sessao.desc; q.fim += v*1000; q.tot = Math.max(q.tot + +v, 1); salvar(); relogio(); },
  kg:v => passo('#ikg', 'kg', v), rep:v => passo('#irep', 'reps', v),
  trocar:v => { const z = M.S.sessao, [t, l] = v.split('-'), X = daSessao(z).tri, o = X[t].ex[l], at = z.troca[v] || o, tri = X[t].ex.map((e, j) => z.troca[`${t}-${j}`] || e).filter((_, j) => j !== +l), ops = [...new Set([o, ...opcoesTroca(EX, o, C, { tri, treino:X.flatMap(x => x.ex) }).map(x => x.e)])].filter(x => x !== at).slice(0, 6); folha(`<h2>Trocar ${EX[at].n.toLowerCase()}</h2><p>Vale só para hoje. Para mudar o plano, use Ajustar treino.</p><div>${ops.map(x => `<button class="op" data-a="trocou" data-v="${v}:${x}"><b>${EX[x].n}</b><small>${EX[x].d}</small></button>`).join('')}</div>`); },
  trocou:v => { const z = M.S.sessao, [k, e] = v.split(':'); z.troca[k] = e; z.kg = z.reps = null; salvar(); fechar(); desenhar(); },
  sair:() => folha(`<h2>Sair do treino?</h2><button class="bt" data-a="pausar">Pausar e voltar depois</button>${M.S.sessao.log.some(x => x.reps) ? '<button class="bt vaz" data-a="encerrar">Encerrar e salvar o que fiz</button>' : ''}<button class="lk" data-a="descartar">Descartar este treino</button>`),
  pausar:() => { fechar(); apagar(); ui.dia = hoje(); ir('hoje'); },
  encerrar:() => { fechar(); terminar(); },
  descartar:() => { const n = M.S.sessao.log.filter(x => x.reps).length; if (!n) return acoes.descartarja(); folha(`<h2>Descartar este treino?</h2><p>${n > 1 ? `As ${n} séries que você fez somem` : 'A série que você fez some'}, sem desfazer.</p><button class="bt" data-a="descartarja">Descartar</button><button class="bt vaz" data-a="fechar">Continuar o treino</button>`); },
  descartarja:() => { fechar(); apagar(); M.S.sessao = null; salvar(); ir('treino'); },
  regcorrida:v => formCorrida(v),
  trocarcorrida:() => { if (pendente) gravarCorrida(pendente); },
  apagarcorrida:v => { const c = corridaFeita(v); if (c) folha(`<h2>Apagar esta corrida?</h2><p>${dataCurta(v)}: ${R.num(c.km,2)} km em ${R.tempo(c.seg)}. Não dá para desfazer.</p><button class="bt" data-a="apagarcorridaja" data-v="${v}">Apagar corrida</button><button class="bt vaz" data-a="fechar">Manter</button>`); },
  apagarcorridaja:v => { tirar(M.S, 'c', corridaFeita(v)); tirar(M.S, 'c?', ateAgora(v)); M.S.corridas = M.S.corridas.filter(x => x.d !== v); salvar(); fechar(); desenhar(); avisar('Corrida apagada.'); },
  apagartreino:v => folha(`<h2>Apagar este treino?</h2><p>${ligada() && M.S.treinos.find(x => x.id === +v)?.saude ? 'Ele veio do relógio. Se foi outro treino, apague e escolha o certo na tela Garmin.' : 'As séries registradas nele também somem.'}</p><button class="bt" data-a="apagartreinoja" data-v="${esc(v)}">Apagar treino</button><button class="bt vaz" data-a="fechar">Manter</button>`),
  // O treino que só veio do relógio foi o app que disse qual era: apagado, ele pergunta de novo, em vez de sumir com a chance de corrigir.
  apagartreinoja:v => { const t = M.S.treinos.find(x => x.id === +v); if (t) { if (!t.saude) tirar(M.S, 't', t); tirar(M.S, 't?', ateAgora(t.d)); } M.S.treinos = M.S.treinos.filter(x => x.id !== +v); salvar(); fechar(); desenhar(); avisar('Treino apagado.'); },
  exportar:() => exportar(), salvarestragada:() => { const t = estragada(); if (t) exportar(t); },
  apagarestragada:() => folha('<h2>Apagar os registros com defeito?</h2><p>Eles não abrem no app, mas podem ter dados seus. Não dá para desfazer.</p><button class="bt" data-a="apagarestragadaja">Apagar</button><button class="bt vaz" data-a="fechar">Manter</button>'),
  apagarestragadaja:() => { try { localStorage.removeItem(ESTRAGADA); } catch {} if (ilegivel) ilegivel.cru = null; fechar(); desenhar(); avisar('Registros com defeito apagados.'); },
  paracopia:() => { if (!M.S.visto) { M.S.visto = hoje(); salvar(); } fechar(); ir('evolucao'); }, importar:() => $('#arq').click(),
  restaurar:() => { M.S = copia; copia = null; aplicar(M.S.cfg); salvar(); fechar(); desenhar(true); avisar('Cópia restaurada.'); },
};
document.addEventListener('click', e => {
  if (e.target === $('#folha')) return fechar();
  const b = e.target.closest('[data-a]'); if (b && RAPIDO.includes(b.dataset.a) && performance.now() - trocou < 600) return;
  if (b) acoes[b.dataset.a]?.(b.dataset.v || '');
});
document.addEventListener('input', e => {
  const z = M.S.sessao, k = { ikg:'kg', irep:'reps' }[e.target.id]; if (z && k) { z[k] = R.lerNum(e.target.value); salvar(); }
});
document.addEventListener('focusin', e => { if (e.target.matches?.('.passo input')) e.target.select(); });
document.addEventListener('change', async e => {
  const t = e.target, c = t.dataset.c;
  if (c === 'ex') { ui.ex = t.value || null; delete ui.ponto.carga; desenhar(); }
  if (t.id === 'arq' && t.files[0]) {
    try {
      copia = validar(JSON.parse(await t.files[0].text()), hoje());
      folha(`<h2>Restaurar esta cópia?</h2><p>Treinos: ${copia.treinos.length}. Corridas: ${copia.corridas.length}. Pesagens: ${copia.pesos.length}. Tudo o que está no app agora será substituído.</p><button class="bt" data-a="restaurar">Restaurar</button><button class="bt vaz" data-a="fechar">Cancelar</button>`);
    } catch { avisar('Esse arquivo não é uma cópia do Treino Híbrido.'); }
    t.value = '';
  }
});
document.addEventListener('submit', e => {
  e.preventDefault(); if (enviarAjuste(e.target)) return; const f = new FormData(e.target), v = k => R.lerNum(f.get(k) || '');
  if (e.target.dataset.f === 'peso') {
    const kg = v('kg'), cm = v('cm');
    if (kg === null && cm === null) return erroFolha('Preencha o peso ou a cintura.');
    if (kg !== null && (kg < 35 || kg > 250)) return erroFolha('Confira o peso: use quilos, como 80,5.');
    if (cm !== null && (cm < 50 || cm > 200)) return erroFolha('Confira a cintura: use centímetros, como 90.');
    if (kg !== null) guardar(M.S.pesos, { d:hoje(), kg }); if (cm !== null) guardar(M.S.cinturas, { d:hoje(), cm });
    delete ui.ponto.cin; delete ui.ponto.peso; salvar(); fechar(); desenhar(); avisar('Salvo.');
  }
  if (e.target.dataset.f === 'corrida') {
    const km = v('km'), seg = (v('min')||0)*60 + (v('seg')||0), d = f.get('d');
    if (!km || km <= 0 || km > 100) return erroFolha('Confira a distância.');
    if (seg/km < 150 || seg/km > 1200) return erroFolha('Confira o tempo: o ritmo ficou fora do possível.');
    if (!dia(d) || d > hoje()) return erroFolha('Escolha um dia que já passou.');
    const de = f.get('de') || null, antes = de && corridaFeita(de), ja = corridaFeita(d), x = { nova:{ ...(antes?.fc ? { fc:antes.fc, fcmax:antes.fcmax } : {}), d, km, seg:Math.round(seg) }, de };
    if (!ja || d === de) return gravarCorrida(x);
    pendente = x; folha(`<h2>Já há uma corrida em ${dataCurta(d)}</h2><p>${R.num(ja.km,2)} km em ${R.tempo(ja.seg)}. O app guarda uma corrida por dia: se trocar, essa some e fica a de ${R.num(km,2)} km.</p><button class="bt" data-a="fechar">Manter a que estava</button><button class="bt vaz" data-a="trocarcorrida">Trocar pela nova</button>`);
  }
});
// Fechou a folha: o aviso que estava nela volta para a página. Este evento chega atrasado, às vezes com outra folha já aberta.
$('#folha').addEventListener('close', () => { const a = $('#folha #aviso'); if (a && !$('#folha').open) document.body.append(a); });
// O erro do formulário aparece dentro dele, junto do campo.
function erroFolha(t) { const f = $('#folha').open ? $('#folha form') : $('#tela form'); let p = $('.erro', f); if (!p) { p = document.createElement('p'); p.className = 'erro'; p.setAttribute('role', 'alert'); f.prepend(p); } p.textContent = t; p.scrollIntoView({ block:'nearest' }); }

// Outra aba do app gravou: usa os dados dela em vez de gravar por cima.
addEventListener('storage', e => { if (e.key !== 'raia.v1' || !e.newValue) return; const tinha = !!M.S.sessao; recarregar(); if (tinha && !M.S.sessao) fechar(); if (!$('#folha').open) desenhar(); });
let diaAtual = hoje();
// Escrevendo: com o cursor em um campo, ou com algo mudado na tela e ainda não enviado. Redesenhar apagaria.
const mudou = e => e.matches('select') ? e.selectedIndex !== Math.max(0, [...e.options].findIndex(o => o.defaultSelected)) : ['checkbox','radio'].includes(e.type) ? e.checked !== e.defaultChecked : e.value !== e.defaultValue;
const escrevendo = () => !!document.activeElement?.matches?.('input, textarea, select') || [...document.querySelectorAll('#tela input, #tela textarea, #tela select')].some(mudou);
// Virou o dia com o app na tela. Espera a pessoa terminar de escrever ou fechar a folha.
function virarDia() {
  if (hoje() === diaAtual || $('#folha').open || escrevendo()) return;
  if (ui.dia === diaAtual) ui.dia = hoje(); diaAtual = hoje(); if (ui.aba !== 'sessao') desenhar();
}
// O que chega da Garmin enquanto a pessoa escreve, lê uma folha ou treina espera ela terminar, para não apagar, cobrir nem trocar o que ela vê.
const fila = [], livre = () => !$('#folha').open && ui.aba !== 'sessao' && !escrevendo(), quandoLivre = f => livre() ? f() : fila.push(f);
setInterval(() => { virarDia(); if (fila.length && livre()) fila.shift()(); }, 1000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  colarDepois(); acesa(); virarDia(); relogio(); buscarSozinho();
});
// No iPhone o teclado cobre o fim da tela sem encolher a página. Com ele aberto, a folha ocupa só a parte que continua visível.
const vv = window.visualViewport;
function teclado() {
  const r = document.documentElement, on = innerHeight - vv.height > 120;
  r.classList.toggle('teclado', on); if (!on) return;
  r.style.setProperty('--vvh', `${vv.height}px`); r.style.setProperty('--vvt', `${vv.offsetTop}px`);
  const a = document.activeElement; if (a?.closest('#folha') && a.matches('input, textarea, select')) a.scrollIntoView({ block:'nearest' });
}
vv?.addEventListener('resize', teclado); vv?.addEventListener('scroll', teclado);

acoesAjuste.iniciar({ desenhar, ir, erroFolha, guardar, quandoLivre, opcoes:acoes.opcoes });
desenhar();
if (ilegivel) folha('<h2>Não consegui ler seus registros</h2><p>O que estava guardado neste aparelho veio com defeito, e o app abriu vazio. ' + (ilegivel.guardada ? 'O original não foi apagado: ficou guardado à parte.' : '<strong>Não consegui guardar o original. Salve em um arquivo agora, antes de usar o app.</strong>') + '</p><p>Se você tem uma cópia de segurança, restaure em Evolução.</p><button class="bt" data-a="paracopia">Ir para Cópia de segurança</button><button class="bt vaz" data-a="salvarestragada">Salvar o original em um arquivo</button>');
buscarSozinho();
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
