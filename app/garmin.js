// Dados do Garmin Connect. A API pessoal da Garmin recusa chamadas do navegador, então quem pergunta a ela é a ponte (ponte/api/buscar.js),
// que só repassa. Quem não ligou a chave ainda pode colar o que o app Atalhos do iPhone buscou.
// Os nomes dos campos vêm da documentação oficial, lida em 28/12/2026
// (https://developer.garmin.com/gc-developer-program/personal/swagger-docs/). As atividades já foram lidas com uma chave de verdade; sono e coração, ainda não.
const MES = { jan:0, fev:1, feb:1, mar:2, abr:3, apr:3, mai:4, may:4, jun:5, jul:6, ago:7, aug:7, set:8, sep:8, out:9, oct:9, nov:10, dez:11, dec:11 };
const p2 = n => String(n).padStart(2,'0');
export const isoDia = t => { const d = new Date(t); return `${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`; };

// O Atalhos escreve a data conforme o idioma e o formato escolhido; aqui valem os mais comuns.
export function lerData(s) {
  // Data por extenso tem umas 75 letras. Procurar uma dentro de um texto enorme e sem espaços travaria a tela.
  s = String(s ?? ''); if (s.length > 120) return NaN; s = s.normalize('NFKC').replace(/[  ]/g, ' ').trim(); let m;
  if ((m = /^(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)(?::(\d\d)(?:[.,]\d+)?)?\s*(Z|[+-]\d\d:?\d\d)?$/.exec(s))) {
    const z = m[7]; if (!z) return new Date(+m[1], m[2]-1, +m[3], +m[4], +m[5], +(m[6]||0)).getTime();
    return Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]||'00'}${z === 'Z' ? 'Z' : z.slice(0,3)+':'+z.slice(-2)}`);
  }
  const h = /(\d{1,2})[:h](\d\d)(?::(\d\d))?\s*([ap])?\.?\s*m?/i.exec(s); if (!h) return NaN;
  let H = +h[1]; if (h[4]) H = H%12 + (h[4].toLowerCase() === 'p' ? 12 : 0);
  const d = s.slice(0, h.index); let a, me, di;
  if ((m = /(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/.exec(d))) { [di, me, a] = [+m[1], m[2]-1, +m[3]]; if (me > 11) [di, me] = [me+1, di-1]; }
  else if ((m = /(\d{1,2})\s+(?:de\s+)?([a-zç]{3})[a-zç]*\.?,?\s+(?:de\s+)?(\d{4})/i.exec(d))) [di, me, a] = [+m[1], MES[m[2].toLowerCase()], +m[3]];
  else if ((m = /([a-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/i.exec(d))) [di, me, a] = [+m[2], MES[m[1].toLowerCase()], +m[3]];
  else return NaN;
  if (me === undefined) return NaN; return new Date(a < 100 ? 2000+a : a, me, di, H, +h[2], +(h[3]||0)).getTime();
}

// O atalho cola as respostas uma embaixo da outra. Aqui cada bloco { } ou [ ] é separado, com ou sem texto entre eles.
// Texto quebrado faz a leitura recomeçar em cada colchete. Para um texto enorme não travar a tela, há um limite de letras
// lidas no total, que dá para reler 50 vezes um texto de 1 milhão de letras. A Garmin não passa de uns 10 níveis de colchetes.
const LETRAS_LIDAS = 5e7, NIVEIS = 60;
export function blocosJson(txt) {
  const r = []; let i = 0, lidas = 0;
  while (i < txt.length && lidas < LETRAS_LIDAS) {
    if (txt[i] !== '{' && txt[i] !== '[') { i++; continue; }
    let n = 0, aspas = false, j = i, fim = 0;
    for (; j < txt.length && n <= NIVEIS; j++) {
      const c = txt[j]; if (aspas) { if (c === '\\') j++; else if (c === '"') aspas = false; continue; }
      if (c === '"') aspas = true; else if (c === '{' || c === '[') n++; else if ((c === '}' || c === ']') && !--n) { fim = j+1; break; }
    }
    lidas += j-i+1;
    // Colchete solto no meio de um texto não é resposta: pula só ele e continua procurando.
    if (fim) try { r.push(JSON.parse(txt.slice(i, fim))); i = fim; continue; } catch { lidas += fim-i+500; } // cada tentativa que falha custa bem mais do que ler as letras
    i++;
  }
  return r;
}
const n = (x, a, b) => typeof x === 'number' && Number.isFinite(x) && x >= a && x <= b ? x : null, dia = x => /^\d{4}-\d\d-\d\d$/.test(String(x ?? '').slice(0, 10)) ? String(x).slice(0, 10) : null;

// Devolve corridas, treinos de força e os sinais do corpo por dia.
export function lerGarmin(txt) {
  const corridas = [], forca = [], S = {}, vistos = new Set(); let atividades = 0;
  const sinal = (d, x) => { if (!d) return; const l = Object.entries(x).filter(([, v]) => v !== null); if (l.length) Object.assign(S[d] ||= { d }, Object.fromEntries(l)); };
  const atividade = a => {
    if (a.activityId != null) { if (vistos.has(a.activityId)) return; vistos.add(a.activityId); } atividades++;
    const tipo = String(a.activityType?.typeKey ?? a.activityType ?? ''), ini = lerData(a.startTimeLocal), m = n(a.distance, 0, 2e5) || 0, dur = n(a.duration, 1, 86400) || 0; if (Number.isNaN(ini) || !dur) return;
    const fc = n(a.averageHR, 30, 240), fcmax = n(a.maxHR, 30, 250), x = { d:isoDia(ini), ini, fc:fc && Math.round(fc), fcmax:fcmax && Math.round(fcmax) };
    // Tempo em movimento, quando ele faz sentido: na esteira e em alguns relógios ele vem zerado ou pela metade.
    const mov = n(a.movingDuration, dur*.6, dur), seg = Math.round(mov || dur);
    if (/run/i.test(tipo)) { if (m >= 900) corridas.push({ ...x, km:Math.round(m/10)/100, seg }); } else if (/strength/i.test(tipo)) forca.push({ ...x, fim:ini + Math.round(dur*1000) });
  };
  const andar = (x, f = 0) => {
    if (!x || typeof x !== 'object' || f > 8) return; if (Array.isArray(x)) return x.forEach(y => andar(y, f+1));
    if (x.startTimeLocal && x.activityType) return atividade(x);
    const d = dia(x.calendarDate);
    if ('sleepTimeSeconds' in x) sinal(d, { sono:n(x.sleepTimeSeconds, 1, 86400) && Math.round(x.sleepTimeSeconds/60) });
    if ('lastNightAvg' in x) sinal(d, { vfc:n(x.lastNightAvg, 1, 300), vmin:n(x.baseline?.balancedLow, 1, 300), vs:typeof x.status === 'string' && /^(POOR|LOW|UNBALANCED|BALANCED)$/.test(x.status) ? x.status : null });
    const fc = n(x.heartRate?.restingValue ?? x.restingHeartRate, 25, 130); if (fc) sinal(d, { fc });
    Object.values(x).forEach(y => andar(y, f+1));
  };
  const blocos = blocosJson(String(txt)); blocos.forEach(b => andar(b));
  return { blocos:blocos.length, atividades, corridas:corridas.sort((a, b) => a.ini-b.ini), forca:forca.sort((a, b) => a.ini-b.ini), fc:[], sinais:Object.values(S).sort((a, b) => a.d < b.d ? -1 : 1),
    // falhas: respostas de erro no meio das que deram certo, uma por chamada que a Garmin recusou.
    falhas:blocos.filter(b => b && !Array.isArray(b) && (Number(b.status ?? b.statusCode ?? b.httpStatusCode) >= 400 || typeof b.error === 'string')).length,
    // Respostas de erro vêm no lugar dos dados. Os textos mais comuns são de chave vencida ou limite de uso.
    erro:/\b40[13]\b|unauthorized|forbidden|expired|invalid.{0,12}(token|key)/i.test(txt) ? 'chave' : /\b429\b|too many/i.test(txt) ? 'limite' : null };
}

// ---------- busca pela ponte ----------
export const PONTE = 'https://ponte-treino-hibrido.vercel.app/api/buscar';
export const HORA = 36e5;
export const chaveCerta = x => /^[\x21-\x7e]{8,8000}$/.test(x);
async function perguntar(corpo) {
  let r; try { r = await fetch(PONTE, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(corpo), cache:'no-store', credentials:'omit', signal:AbortSignal.timeout(35000) }); } catch { return { erro:'rede' }; }
  const x = await r.json().catch(() => null); if (r.ok && Array.isArray(x?.atividades)) return x;
  return { acesso:x?.acesso, erro:['chave','acesso','limite','barrada'].includes(x?.erro) ? x.erro : 'garmin' };
}
// liga: { chave, acesso, vence }. O acesso vale 24 horas; enquanto vale, a chave nem sai do aparelho.
// Devolve { atividades } ou { erro }: chave, limite, barrada, garmin ou rede. Vem com acesso quando ele é novo.
export async function buscar(liga, desde) {
  const vale = liga.acesso && liga.vence > Date.now(), r = await perguntar(vale ? { acesso:liga.acesso, desde } : { chave:liga.chave, desde });
  return vale && r.erro === 'acesso' ? perguntar({ chave:liga.chave, desde }) : r;
}

// Junta os sinais novos com os guardados: o que chegou agora vale mais, e ficam os últimos 60 dias.
export function juntarSinais(velhos, novos) {
  const m = new Map((velhos || []).map(x => [x.d, x])); for (const x of novos) m.set(x.d, { ...m.get(x.d), ...x });
  return [...m.values()].sort((a, b) => a.d < b.d ? -1 : 1).slice(-60);
}

// ---------- juntar com o que já está no app ----------
// tirados: trechos de horário em que a pessoa já decidiu, para a busca automática respeitar: [tipo, início, fim].
// c e t: corrida e treino que ela apagou, corrigiu ou não quis. Não voltam. c? e t?: o que mais houver no dia em que ela apagou algo. Só entra com o sim dela.
const fimDe = x => x.fim ?? x.ini + x.seg*1000;
export const tirou = (S, tipo, x) => (S.tirados || []).some(([k, a, b]) => k === tipo && x.ini < b && fimDe(x) > a);
export function tirar(S, tipo, x) { if (x?.ini && !(S.tirados || []).some(([k, a, b]) => k === tipo && a <= x.ini && b >= fimDe(x))) S.tirados = [...(S.tirados || []).filter(([,, b]) => b > Date.now() - 45*864e5), [tipo, x.ini, fimDe(x)]].slice(-60); }
// O dia todo até agora: o que ela fizer depois volta a contar.
export const ateAgora = d => { const ini = new Date(d+'T00:00').getTime(); return { ini, fim:Math.min(Date.now(), ini + 864e5) }; };
// Depois de "Apagar sono e coração", o que é de antes não volta em outra busca.
export function semLimpos(lido, limpo) {
  if (!limpo) return lido; const f = x => x.ini < limpo ? { ...x, fc:null, fcmax:null } : x, d = isoDia(limpo);
  return { ...lido, corridas:lido.corridas.map(f), forca:lido.forca.map(f), sinais:lido.sinais.filter(z => z.d > d) };
}
// letraDoDia recebe o dia e os treinos que já vão entrar. fora: treinos de força que não entram, com o motivo.
// Devolve o que entra de novo. Corridas do mesmo dia: fica a mais longa. Nada digitado por você é trocado sem marcar.
// todas: traz também o que a pessoa já tirou, desmarcado. Sem isso, essas atividades nem contam. pede: só entra com o sim dela, e também vem desmarcado.
export function cruzar(lido, S, letraDoDia, todas = true) {
  const ver = (l, k) => (l || []).map(x => ({ ...x, tirada:tirou(S, k, x), pede:tirou(S, k+'?', x) })).filter(x => todas || !x.tirada), forca = ver(lido.forca, 't'), z = S.sessao;
  const novas = new Map(); for (const c of ver(lido.corridas, 'c')) { const x = novas.get(c.d); if (!x || c.km > x.km) novas.set(c.d, c); }
  const corridas = [...novas.values()].map(c => { const ja = S.corridas.find(x => x.d === c.d), igual = ja && Math.abs(ja.km-c.km) < .05 && Math.abs(ja.seg-c.seg) < 15 && (ja.fc || null) === (c.fc || null); return { ...c, ja, igual, marcar:!c.tirada && !c.pede && (!ja || !!ja.ini) }; }).filter(c => !c.igual);
  const treinos = [], vistos = new Set(), fora = [];
  // Duas atividades no mesmo dia, como um começo falso no relógio: vale a que passa mais tempo junto do treino.
  const junto = (f, t) => Math.max(0, Math.min(f.fim, t.fim) - Math.max(f.ini, t.ini));
  for (const t of S.treinos) { const w = forca.filter(f => f.d === t.d || junto(f, t)).sort((a, b) => junto(b, t) - junto(a, t))[0], fc = w?.fc; if (w) vistos.add(w); if (fc && fc !== t.fc) treinos.push({ id:t.id, d:t.d, t:t.t, ini:w.ini, fim:w.fim, fc, fcmax:w.fcmax || null, tirada:w.tirada, novo:false }); }
  // Com o treino aberto no app, a atividade do relógio é a mesma: espera ele terminar, para não virar dois.
  const aberto = w => z && (w.d === isoDia(z.ini) || (w.ini < (z.ult || z.ini) && w.fim > z.ini));
  for (const w of forca) { const d = w.d || isoDia(w.ini); if (vistos.has(w) || S.treinos.some(t => t.d === d)) continue; if (aberto(w)) { fora.push({ d, por:'aberto' }); continue; } if (w.fim-w.ini <= 10*6e4) { fora.push({ d, por:'curto' }); continue; } if (treinos.some(t => t.novo && t.d === d)) { fora.push({ d, por:'dia' }); continue; }
    const l = letraDoDia(d, treinos.filter(t => t.novo)); if (!l) fora.push({ d, por:'semana' }); else treinos.push({ id:w.ini, d, t:l, ini:w.ini, fim:w.fim, fc:w.fc || null, fcmax:w.fcmax || null, tirada:w.tirada, pede:w.pede, novo:true }); }
  return { corridas:corridas.sort((a, b) => a.d < b.d ? 1 : -1), treinos:treinos.sort((a, b) => a.d < b.d ? 1 : -1), fora };
}
// Na busca automática ninguém confere antes. Entra sozinho o que não troca nada escrito pela pessoa e o treino feito no dia do plano (certo diz qual é).
// O resto espera por ela, e também o que começou antes de ela ligar a Garmin (desde). Corrida que já veio do relógio só é trocada pela mesma, corrigida lá,
// ou por uma mais longa do mesmo dia.
export function separar(r, certo, desde = 0) {
  const so = f => ({ corridas:r.corridas.filter(c => f(c.ini >= desde && !c.pede && (!c.ja || !!c.ja.ini))), treinos:r.treinos.filter(t => f(t.ini >= desde && (!t.novo || (!t.pede && certo(t))))) }), entra = so(x => x), duvida = so(x => !x);
  entra.corridas = entra.corridas.filter(c => !c.ja || c.ja.ini === c.ini || c.km > c.ja.km); return { entra, duvida };
}
// Melhor 5 km e 10 km das últimas 10 semanas, para sugerir ritmos novos. Só corridas até 15% mais longas que a distância.
export function marcas(corridas, hoje) {
  const r = {}, lim = Date.parse(hoje) - 70*864e5;
  for (const [k, t] of [[5,'cinco'],[10,'dez']]) { const l = corridas.filter(c => Date.parse(c.d) >= lim && c.km >= k*.99 && c.km <= k*1.15).map(c => c.seg/c.km*k); if (l.length) r[t] = Math.round(Math.min(...l)); }
  return r;
}
