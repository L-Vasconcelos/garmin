// Dados do iPhone. Um app de tela de início não lê o app Saúde direto, então eles chegam de dois jeitos:
// 1. texto do app Atalhos, com as amostras de distância e batimentos: D|início|fim|valor|fonte e F|início|valor
// 2. arquivo "Exportar Todos os Dados de Saúde" (.zip ou .xml), que traz os treinos prontos
// Tudo é lido aqui no aparelho. Nada sai dele.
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
// "0,18", "0.18 km", "185 m", "1.234,5": o Atalhos às vezes usa ponto mesmo com o iPhone em português.
export function lerValor(s) {
  const m = /(-?\d[\d.,]*)\s*([a-zA-Zµ/]*)/.exec(String(s ?? '').replace(/[  ]/g, ' ')); if (!m) return { n:NaN, u:'' };
  let t = m[1].replace(/[.,]$/, ''); const v = t.lastIndexOf(','), p = t.lastIndexOf('.');
  if (v >= 0 && p >= 0) t = v > p ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, ''); else t = t.replace(',', '.');
  return { n:parseFloat(t), u:m[2].toLowerCase() };
}
const METRO = { km:1000, m:1, mi:1609.344, ft:.3048, yd:.9144 };
const media = l => l.length ? Math.round(l.reduce((a, b) => a+b, 0)/l.length) : null;

// Corridas saem das amostras de distância: trechos seguidos em ritmo de corrida. Caminhada do dia a dia fica de fora.
// Paradas de até 20 minutos ficam dentro da mesma corrida; o tempo e os batimentos da parada não contam.
// Um pedaço precisa ter 900 m; os vizinhos entram a partir de 200 m, para um passo apressado na rua não virar corrida.
const V_MIN = 1.75, PAUSA = 240e3, JUNTA = 1200e3; // 1,75 m/s é cerca de 9:30 por km
export function acharCorridas(am) {
  // iPhone e relógio medem o mesmo trecho: cada fonte é analisada sozinha e a mais completa vence.
  const fontes = {}; for (const a of am) (fontes[a.f] ||= []).push(a); const todas = [];
  for (const l of Object.values(fontes)) {
    l.sort((a, b) => a.i-b.i); let atual = null; const partes = []; const fecha = () => { if (atual) { const m = atual.l.reduce((s, x) => s+x.m, 0); if (m >= 200 && atual.l.length) { const i = atual.l[0].i, z = atual.l.at(-1).z, x = { i, z, m, mov:mover(atual.l), maior:m, tre:[[i, z]] }, u = partes.at(-1); if (u && x.i - u.z <= JUNTA) Object.assign(u, { z, m:u.m + m, mov:u.mov + x.mov, maior:Math.max(u.maior, m), tre:[...u.tre, [i, z]] }); else partes.push(x); } } atual = null; };
    for (const a of l) {
      const rapido = a.m/((a.z-a.i)/1000) >= V_MIN;
      if (atual && a.i - atual.l.at(-1).z > PAUSA) fecha();
      if (atual) { if (rapido) { atual.l.push(...atual.lento, a); atual.lento = []; } else { atual.lento.push(a); if (a.z - atual.l.at(-1).z > PAUSA) fecha(); } }
      else if (rapido) atual = { l:[a], lento:[] };
    }
    fecha(); todas.push(...partes.filter(x => x.maior >= 900));
  }
  todas.sort((a, b) => b.m-a.m); const boas = []; for (const c of todas) if (!boas.some(b => c.i < b.z && c.z > b.i)) boas.push(c);
  return boas.sort((a, b) => a.i-b.i);
}
// Tempo da corrida: do começo ao fim, sem contar paradas de mais de 30 segundos.
const mover = l => { let t = l.at(-1).z - l[0].i; for (let k = 1; k < l.length; k++) { const p = l[k].i - l[k-1].z; if (p > 30e3) t -= p; } return Math.round(t/1000); };

export function lerTexto(txt) {
  const dist = [], fc = [], treinos = []; let ruins = 0, linhas = 0;
  for (const bruta of String(txt).split(/\r?\n/)) {
    const l = bruta.trim(); if (!/^[DFT]\s*\|/i.test(l)) { if (l && !/^(raia|h[ií]brido|buscar)/i.test(l)) ruins++; continue; }
    linhas++; const c = l.split('|').map(x => x.trim()), k = c[0].toUpperCase(), i = lerData(c[1]);
    if (Number.isNaN(i)) { ruins++; continue; }
    if (k === 'F') { const v = lerValor(c[2]).n; if (v > 25 && v < 240) fc.push({ i, v }); else ruins++; continue; }
    const z = lerData(c[2]);
    if (k === 'D') { const v = lerValor(c[3]); if (!(v.n >= 0) || Number.isNaN(z) || z < i) { ruins++; continue; } if (v.n) dist.push({ i, z:Math.max(z, i+1000), v:v.n, u:v.u, f:c[4] || 'iPhone' }); }
    else if (k === 'T' && z > i) { const v = lerValor(c[4]); treinos.push({ i, z, tipo:c[3] || '', m:v.n ? v.n*(METRO[v.u] || 1000) : 0 }); }
  }
  // Sem unidade escrita, decide pela velocidade: ninguém passa de 12 m/s correndo, nem faz 0,02 m/s.
  const semU = dist.filter(d => !METRO[d.u]); let pad = 1000;
  if (semU.length) { const vel = semU.map(d => d.v/Math.max(1, (d.z-d.i)/1000)).sort((a, b) => a-b)[Math.floor(semU.length/2)]; if (vel > .05) pad = 1; }
  let am = dist.map(d => ({ i:d.i, z:d.z, m:d.v*(METRO[d.u] || pad), f:d.f }));
  // Data sem segundos: várias amostras caem no mesmo minuto, então elas são somadas minuto a minuto.
  if (am.length > 5 && dist.every(d => d.i%6e4 === 0)) { const g = new Map(); for (const a of am) { const k = a.f+a.i, x = g.get(k); if (x) { x.m += a.m; x.z = Math.max(x.z, a.z); } else g.set(k, { ...a, z:Math.max(a.z, a.i+6e4) }); } am = [...g.values()]; }
  const dentro = (a, b) => fc.filter(x => x.i >= a && x.i <= b).map(x => x.v);
  const corridas = treinos.filter(t => /corr|run/i.test(t.tipo) && t.m > 900).map(t => ({ i:t.i, z:t.z, m:t.m, mov:Math.round((t.z-t.i)/1000) }));
  for (const c of acharCorridas(am)) if (!corridas.some(x => c.i < x.z && c.z > x.i)) corridas.push(c);
  return { linhas, ruins, fc, forca:treinos.filter(t => /for[cç]a|strength|muscula|funcional/i.test(t.tipo)).map(t => ({ ini:t.i, fim:t.z, fc:media(dentro(t.i, t.z)) })),
    corridas:corridas.sort((a, b) => a.i-b.i).map(c => { const b = (c.tre || [[c.i, c.z]]).flatMap(([i, z]) => dentro(i, z)); return { d:isoDia(c.i), ini:c.i, km:Math.round(c.m/10)/100, seg:c.mov, fc:media(b), fcmax:b.length ? Math.round(Math.max(...b)) : null }; }) };
}
// Batimentos durante os treinos registrados no app.
export const batimentos = (fc, ini, fim) => { const l = fc.filter(x => x.i >= ini && x.i <= fim).map(x => x.v); return l.length ? { fc:media(l), fcmax:Math.round(Math.max(...l)) } : null; };

// ---------- arquivo exportado do app Saúde ----------
const atr = (s, n) => { const m = new RegExp(`\\s${n}="([^"]*)"`).exec(s); return m ? m[1] : null; };
export function lerTreinoXml(x) {
  const cab = x.slice(0, x.indexOf('>')+1), tipo = (atr(cab, 'workoutActivityType') || '').replace('HKWorkoutActivityType', ''), i = lerData(atr(cab, 'startDate')), z = lerData(atr(cab, 'endDate'));
  if (!tipo || Number.isNaN(i) || Number.isNaN(z)) return null;
  const est = n => (x.match(/<WorkoutStatistics\b[^>]*>/g) || []).find(s => atr(s, 'type') === n), d = est('HKQuantityTypeIdentifierDistanceWalkingRunning'), h = est('HKQuantityTypeIdentifierHeartRate');
  const dv = d ? [parseFloat(atr(d, 'sum')), atr(d, 'unit')] : [parseFloat(atr(cab, 'totalDistance')), atr(cab, 'totalDistanceUnit')], du = parseFloat(atr(cab, 'duration')), un = atr(cab, 'durationUnit');
  const seg = du ? Math.round(du*({ min:60, s:1, sec:1, hr:3600, h:3600 }[un] || 60)) : Math.round((z-i)/1000), n = s => { const v = parseFloat(h && atr(h, s)); return v ? Math.round(v) : null; };
  return { tipo, ini:i, fim:z, d:isoDia(i), km:dv[0] ? Math.round(dv[0]*(METRO[(dv[1] || 'km').toLowerCase()] || 1000)/10)/100 : 0, seg, fc:n('average'), fcmax:n('maximum') };
}
const FORCA = /^(TraditionalStrengthTraining|FunctionalStrengthTraining|CrossTraining|HighIntensityIntervalTraining|CoreTraining|MixedCardio)$/;
export async function lerArquivo(file, aviso = () => {}) {
  const corridas = [], forca = [], cab = new Uint8Array(await file.slice(0, 4).arrayBuffer()), zip = cab[0] === 0x50 && cab[1] === 0x4b;
  const { fluxo, total } = zip ? await abrirZip(file) : { fluxo:file.stream(), total:file.size };
  const dec = new TextDecoder(), leitor = fluxo.getReader(); let resto = '', lido = 0, viu = false, t = 0;
  const usar = x => { const w = lerTreinoXml(x); if (!w) return; if (w.tipo === 'Running' && w.km >= .9 && w.seg > 60) corridas.push(w); else if (FORCA.test(w.tipo)) forca.push(w); };
  for (;;) {
    const { done, value } = await leitor.read(); if (value) { lido += value.length; resto += dec.decode(value, { stream:true }); } if (!viu && /<HealthData\b/.test(resto)) viu = true;
    for (;;) {
      const a = resto.indexOf('<Workout '); if (a < 0) { resto = resto.slice(-12); break; }
      const f = resto.indexOf('>', a), b = f < 0 ? -1 : resto[f-1] === '/' ? f+1 : resto.indexOf('</Workout>', f); if (b < 0) { resto = resto.slice(a); break; }
      usar(resto.slice(a, b)); resto = resto.slice(b);
    }
    if (done) break; if (Date.now()-t > 300) { t = Date.now(); aviso(Math.min(1, lido/total)); await new Promise(r => setTimeout(r)); }
  }
  if (!viu) throw new Error('não é exportação do Saúde');
  return { corridas, forca };
}
// Abre só o arquivo de dados de dentro do zip, sem carregar tudo na memória.
async function abrirZip(file) {
  const ler = async (a, n) => new DataView(await file.slice(a, a+n).arrayBuffer()), fim = await ler(Math.max(0, file.size-65557), 65557); let e = fim.byteLength-22; while (e >= 0 && fim.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('zip inválido');
  let n = fim.getUint16(e+10, true), tam = fim.getUint32(e+12, true), pos = fim.getUint32(e+16, true); const g = (v, o) => Number(v.getBigUint64(o, true));
  if (pos === 0xffffffff || n === 0xffff) { const l = e-20; if (l < 0 || fim.getUint32(l, true) !== 0x07064b50) throw new Error('zip inválido'); const r = await ler(g(fim, l+8), 56); n = g(r, 32); tam = g(r, 40); pos = g(r, 48); }
  const dir = await ler(pos, tam), dec = new TextDecoder(); let o = 0, melhor = null;
  for (let k = 0; k < n && o+46 <= dir.byteLength; k++) {
    const met = dir.getUint16(o+10, true), nl = dir.getUint16(o+28, true), xl = dir.getUint16(o+30, true), cl = dir.getUint16(o+32, true); let c = dir.getUint32(o+20, true), u = dir.getUint32(o+24, true), at = dir.getUint32(o+42, true);
    const nome = dec.decode(new Uint8Array(dir.buffer, o+46, nl));
    for (let q = o+46+nl, f = q+xl; q+4 <= f;) { const id = dir.getUint16(q, true), s = dir.getUint16(q+2, true); if (id === 1) { let w = q+4; if (u === 0xffffffff) { u = g(dir, w); w += 8; } if (c === 0xffffffff) { c = g(dir, w); w += 8; } if (at === 0xffffffff) at = g(dir, w); } q += 4+s; }
    if (/\.xml$/i.test(nome) && !/_cda\.xml$/i.test(nome) && (!melhor || u > melhor.u)) melhor = { met, c, u, at }; o += 46+nl+xl+cl;
  }
  if (!melhor) throw new Error('zip sem dados do Saúde'); const l = await ler(melhor.at, 30), ini = melhor.at+30+l.getUint16(26, true)+l.getUint16(28, true), corpo = file.slice(ini, ini+melhor.c).stream();
  if (melhor.met === 0) return { fluxo:corpo, total:melhor.u }; if (melhor.met !== 8) throw new Error('zip inválido');
  return { fluxo:corpo.pipeThrough(new DecompressionStream('deflate-raw')), total:melhor.u };
}

// ---------- juntar com o que já está no app ----------
// letraDoDia recebe o dia e os treinos que já vão entrar. fora: treinos de força que não entram, com o motivo.
// Devolve o que entra de novo. Corridas do mesmo dia: fica a mais longa. Nada digitado por você é trocado sem marcar.
export function cruzar(lido, S, letraDoDia) {
  const novas = new Map(); for (const c of lido.corridas) { const x = novas.get(c.d); if (!x || c.km > x.km) novas.set(c.d, c); }
  const corridas = [...novas.values()].map(c => { const ja = S.corridas.find(x => x.d === c.d), igual = ja && Math.abs(ja.km-c.km) < .05 && Math.abs(ja.seg-c.seg) < 15 && (ja.fc || null) === (c.fc || null); return { ...c, ja, igual, marcar:!ja || !!ja.ini }; }).filter(c => !c.igual);
  const treinos = [], vistos = new Set(), fora = [];
  for (const t of S.treinos) { const b = lido.fc?.length ? batimentos(lido.fc, t.ini, t.fim) : null, w = lido.forca?.find(f => f.d === t.d || (f.ini < t.fim && f.fim > t.ini)), fc = b?.fc || w?.fc; if (w) vistos.add(w); if (fc && fc !== t.fc) treinos.push({ id:t.id, d:t.d, t:t.t, fc, fcmax:b?.fcmax || w?.fcmax || null, novo:false }); }
  for (const w of lido.forca || []) { const d = w.d || isoDia(w.ini); if (vistos.has(w) || S.treinos.some(t => t.d === d)) continue; if (w.fim-w.ini <= 10*6e4) { fora.push({ d, por:'curto' }); continue; } if (treinos.some(t => t.novo && t.d === d)) { fora.push({ d, por:'dia' }); continue; }
    const l = letraDoDia(d, treinos.filter(t => t.novo)); if (!l) fora.push({ d, por:'semana' }); else treinos.push({ id:w.ini, d, t:l, ini:w.ini, fim:w.fim, fc:w.fc || null, fcmax:w.fcmax || null, novo:true }); }
  return { corridas:corridas.sort((a, b) => a.d < b.d ? 1 : -1), treinos:treinos.sort((a, b) => a.d < b.d ? 1 : -1), fora };
}
// Melhor 5 km e 10 km das últimas 10 semanas, para sugerir ritmos novos. Só corridas até 15% mais longas que a distância.
export function marcas(corridas, hoje) {
  const r = {}, lim = Date.parse(hoje) - 70*864e5;
  for (const [k, t] of [[5,'cinco'],[10,'dez']]) { const l = corridas.filter(c => Date.parse(c.d) >= lim && c.km >= k*.99 && c.km <= k*1.15).map(c => c.seg/c.km*k); if (l.length) r[t] = Math.round(Math.min(...l)); }
  return r;
}
